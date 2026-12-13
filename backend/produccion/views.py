from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets, filters
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from core.permissions import IsFabril, IsFabrilOrReadOnly
from inventario.models import MovimientoStock, StockMateriaPrima

from .models import (
    Aroma,
    Color,
    DetalleFaseProduccion,
    DetalleProduccion,
    FaseProduccion,
    FormulaProducto,
    MermaProduccion,
    OrdenProduccion,
    Presentacion,
    ProductoTerminado,
    SeguimientoProduccion,
)
from .serializers import (
    AromaSerializer,
    ColorSerializer,
    DetalleFaseProduccionSerializer,
    DetalleProduccionSerializer,
    FaseProduccionSerializer,
    FormulaProductoSerializer,
    MermaProduccionSerializer,
    OrdenProduccionSerializer,
    PresentacionSerializer,
    ProductoCatalogoSerializer,
    ProductoTerminadoSerializer,
    SeguimientoProduccionSerializer,
    RegistrarProduccionInputSerializer,
)


class ProductoTerminadoViewSet(viewsets.ModelViewSet):
    queryset = ProductoTerminado.objects.all()
    serializer_class = ProductoTerminadoSerializer
    permission_classes = [IsFabrilOrReadOnly]   # GET público, escritura solo fabril
    # B1: filtros para el catálogo público de clientes
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["aroma", "peso", "tipo"]
    search_fields = ["nombre", "descripcion"]
    ordering_fields = ["precio_venta", "stock_disponible", "nombre"]

    def get_queryset(self):
        """Precarga relaciones para evitar el problema N+1.
        select_related → JOIN en la misma consulta (peso, color).
        prefetch_related → consulta aparte en lote (aromas de todos).
        Sin esto: 1 consulta + 25 más (una por producto)."""
        return (
            super().get_queryset()
            .select_related("peso", "color")
            .prefetch_related("aromas_permitidos__id_aroma")
        )

    def get_serializer_class(self):
        """Un ViewSet, dos serializers según la acción:
        - 'catalogo'  → ProductoCatalogoSerializer (público, sin costo)
        - resto (list/create/update) → ProductoTerminadoSerializer (gestión)"""
        if self.action == "catalogo":
            return ProductoCatalogoSerializer
        return ProductoTerminadoSerializer

    @action(detail=False, methods=["get"])
    def catalogo(self, request):
        """GET /api/produccion/productos-terminados/catalogo/
        Catálogo de tienda: solo productos activos, paginados (20/pág)."""
        queryset = self.filter_queryset(self.get_queryset().filter(activo=True))
        page = self.paginate_queryset(queryset)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class FormulaProductoViewSet(viewsets.ModelViewSet):
    queryset = FormulaProducto.objects.all()
    serializer_class = FormulaProductoSerializer
    permission_classes = [IsFabril]


class AromaViewSet(viewsets.ModelViewSet):
    queryset = Aroma.objects.all()
    serializer_class = AromaSerializer
    permission_classes = [IsFabrilOrReadOnly]


class PresentacionViewSet(viewsets.ModelViewSet):
    queryset = Presentacion.objects.all()
    serializer_class = PresentacionSerializer
    permission_classes = [IsFabrilOrReadOnly]


class ColorViewSet(viewsets.ModelViewSet):
    queryset = Color.objects.all()
    serializer_class = ColorSerializer
    permission_classes = [IsFabrilOrReadOnly]


class FaseProduccionViewSet(viewsets.ModelViewSet):
    queryset = FaseProduccion.objects.all()
    serializer_class = FaseProduccionSerializer
    permission_classes = [IsFabril]


class OrdenProduccionViewSet(viewsets.ModelViewSet):
    queryset = OrdenProduccion.objects.all()
    serializer_class = OrdenProduccionSerializer
    permission_classes = [IsFabril]


class DetalleProduccionViewSet(viewsets.ModelViewSet):
    queryset = DetalleProduccion.objects.all()
    serializer_class = DetalleProduccionSerializer
    permission_classes = [IsFabril]


class DetalleFaseProduccionViewSet(viewsets.ModelViewSet):
    queryset = DetalleFaseProduccion.objects.all()
    serializer_class = DetalleFaseProduccionSerializer
    permission_classes = [IsFabril]


class MermaProduccionViewSet(viewsets.ModelViewSet):
    queryset = MermaProduccion.objects.all()
    serializer_class = MermaProduccionSerializer
    permission_classes = [IsFabril]


class SeguimientoProduccionViewSet(viewsets.ModelViewSet):
    queryset = SeguimientoProduccion.objects.all()
    serializer_class = SeguimientoProduccionSerializer
    permission_classes = [IsFabril]


# ============================================================
# Acciones transaccionales (endpoints "sp/...")
# ============================================================


class RegistrarProduccionView(APIView):
    """
    POST /api/produccion/sp/registrar-produccion/

    Registra la producción de una orden en una ÚNICA transacción atómica:
    1. Bloquea filas de StockMateriaPrima (select_for_update) → evita race condition.
    2. Verifica stock suficiente para cada insumo solicitado.
    3. Descuenta insumos + crea MovimientoStock(salida, produccion).
    4. Incrementa ProductoTerminado.stock_disponible + crea MovimientoStock(entrada, produccion).
    5. Actualiza OrdenProduccion.cantidad_producida y estado (si completada).
    6. Crea/actualiza SeguimientoProduccion con lote y responsable.
    """
    permission_classes = [IsFabril]

    @transaction.atomic
    def post(self, request):
        # 1. Validar payload
        serializer = RegistrarProduccionInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        orden = data["orden_validada"]
        # Guard: evitar ZeroDivisionError en porcentaje_avance
        if orden.cantidad_producir <= 0:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("La orden debe tener cantidad_producir > 0.")
        cantidad_producida = data["cantidad_producida"]
        detalles = data["detalles"]
        responsable = data.get("responsable", "").strip() or request.user.correo
        observaciones = data.get("observaciones", "")

        # 2. Generar lote único para esta producción
        hoy = timezone.now().strftime("%Y%m%d")
        lote_produccion = f"LOTE-{orden.numero_orden}-{hoy}"

        # 3. Consumir insumos (salida de materia prima)
        for item in detalles:
            id_insumo = item["id_insumo"]
            cantidad = item["cantidad"]
            lote_usado = item.get("lote_usado", "")

            # Bloquea la fila de stock para este insumo
            stock_qs = StockMateriaPrima.objects.select_for_update().filter(
                id_insumo_id=id_insumo
            )
            # Estrategia FIFO: consumimos del lote más antiguo con stock
            stocks = list(stock_qs.order_by("fecha_entrada"))
            if not stocks:
                from rest_framework.exceptions import ValidationError
                raise ValidationError(
                    f"Insumo {id_insumo} sin stock registrado."
                )

            restante = Decimal(str(cantidad))
            for stock in stocks:
                if stock.cantidad_disponible <= 0:
                    continue
                a_consumir = min(stock.cantidad_disponible, restante)
                anterior = stock.cantidad_disponible
                stock.cantidad_disponible -= a_consumir
                stock.save(update_fields=["cantidad_disponible"])

                MovimientoStock.objects.create(
                    id_insumo_id=id_insumo,
                    tipo_movimiento="salida",
                    motivo="produccion",
                    cantidad=a_consumir,
                    stock_anterior=anterior,
                    stock_nuevo=stock.cantidad_disponible,
                    fecha_movimiento=timezone.now(),
                    referencia_id=orden.id_orden,
                    referencia_tabla="orden_produccion",
                    observaciones=f"Lote producción: {lote_produccion}",
                    usuario_registro=responsable,
                )

                restante -= a_consumir
                if restante <= 0:
                    break

            if restante > 0:
                from rest_framework.exceptions import ValidationError
                raise ValidationError(
                    f"Stock insuficiente para insumo {id_insumo}: "
                    f"faltan {restante} unidades."
                )

        # 4. Incrementar stock de producto terminado (entrada)
        producto = orden.id_producto
        anterior_prod = producto.stock_disponible
        producto.stock_disponible += cantidad_producida
        # actualizamos fecha_actualizacion con now() real, no el valor viejo
        producto.fecha_actualizacion = timezone.now()
        producto.save(update_fields=["stock_disponible", "fecha_actualizacion"])

        MovimientoStock.objects.create(
            id_producto=producto,
            tipo_movimiento="entrada",
            motivo="produccion",
            cantidad=cantidad_producida,
            stock_anterior=anterior_prod,
            stock_nuevo=producto.stock_disponible,
            fecha_movimiento=timezone.now(),
            referencia_id=orden.id_orden,
            referencia_tabla="orden_produccion",
            observaciones=f"Producción {lote_produccion} - Producto: {producto.nombre}",
            usuario_registro=responsable,
        )

        # 5. Actualizar orden de producción
        orden.cantidad_producida += cantidad_producida
        if orden.cantidad_producida >= orden.cantidad_producir:
            orden.estado = "completada"
        elif orden.cantidad_producida > 0:
            orden.estado = "en_proceso"
        orden.save(update_fields=["cantidad_producida", "estado"])

        # 6. Crear/actualizar DetalleProduccion (trazabilidad de insumos)
        for item in detalles:
            DetalleProduccion.objects.create(
                id_orden=orden,
                id_insumo_id=item["id_insumo"],
                cantidad_requerida=item["cantidad"],
                cantidad_usada=item["cantidad"],
                lote_usado=item.get("lote_usado", ""),
                observaciones=item.get("observaciones", ""),
            )

        # 7. Crear/actualizar SeguimientoProduccion
        seguimiento, _ = SeguimientoProduccion.objects.get_or_create(
            id_orden_produccion=orden,
            defaults={
                "id_producto": producto,
                "lote_produccion": lote_produccion,
                "numero_orden": orden.numero_orden,
                "fecha_inicio": timezone.now(),
                "fecha_fin_estimada": timezone.now(),
                "estado_actual": orden.estado,
                "fase_actual": "produccion",
                "porcentaje_avance": min(
                    100, int(orden.cantidad_producida / orden.cantidad_producir * 100)
                ),
                "responsable_actual": responsable,
                "observaciones_continuas": observaciones,
            },
        )
        if not _:
            seguimiento.fecha_fin_real = timezone.now()
            seguimiento.estado_actual = orden.estado
            seguimiento.porcentaje_avance = min(
                100, int(orden.cantidad_producida / orden.cantidad_producir * 100)
            )
            seguimiento.responsable_actual = responsable
            seguimiento.observaciones_continuas = observaciones
            seguimiento.save(
                update_fields=[
                    "fecha_fin_real",
                    "estado_actual",
                    "porcentaje_avance",
                    "responsable_actual",
                    "observaciones_continuas",
                ]
            )

        return Response(
            {
                "message": "Producción registrada",
                "data": {
                    "id_orden": orden.id_orden,
                    "numero_orden": orden.numero_orden,
                    "lote_produccion": lote_produccion,
                    "cantidad_producida": cantidad_producida,
                    "stock_producto_actual": producto.stock_disponible,
                    "estado_orden": orden.estado,
                },
            },
            status=status.HTTP_201_CREATED,
        )
