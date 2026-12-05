from core.permissions import IsFabril
from django.db import transaction
from decimal import Decimal
from inventario.models import MovimientoStock, StockMateriaPrima
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CompraMateriaPrima, DetalleCompra, Proveedor
from .serializers import (
    CompraMateriaPrimaSerializer,
    DetalleCompraSerializer,
    ProveedorSerializer,
    RegistrarCompraInputSerializer,
)


class ProveedorViewSet(viewsets.ModelViewSet):
    queryset = Proveedor.objects.all()
    serializer_class = ProveedorSerializer
    permission_classes = [IsFabril]


class CompraMateriaPrimaViewSet(viewsets.ModelViewSet):
    queryset = CompraMateriaPrima.objects.all()
    serializer_class = CompraMateriaPrimaSerializer
    permission_classes = [IsFabril]


class DetalleCompraViewSet(viewsets.ModelViewSet):
    queryset = DetalleCompra.objects.all()
    serializer_class = DetalleCompraSerializer
    permission_classes = [IsFabril]


class RegistrarCompraView(APIView):
    permission_classes = [IsFabril]

    @transaction.atomic
    def post(self, request):
        # Validar entrada con serializer (BUG-05: evita KeyError -> 500)
        serializer = RegistrarCompraInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        compra = CompraMateriaPrima.objects.create(
            id_proveedor_id=data["id_proveedor"],
            numero_factura=data["numero_factura"],
            tipo_factura=data.get("tipo_factura", "factura"),
        )

        total = Decimal("0")
        for item in data["detalles"]:
            detalle = DetalleCompra.objects.create(
                id_compra=compra,
                id_insumo_id=item["id_insumo"],
                cantidad=item["cantidad"],
                precio_unitario=item["precio_unitario"],
                lote=item.get("lote", ""),
                observaciones=item.get("observaciones", ""),
            )
            # BUG-06: usar Decimal, no float
            total += detalle.subtotal

            # BUG-07: get_or_create en vez de get (evita DoesNotExist -> 500)
            # StockMateriaPrima tiene unique_together (id_insumo, lote), así que usamos ambos
            lote = item.get("lote", "")
            stock, _ = StockMateriaPrima.objects.get_or_create(
                id_insumo_id=item["id_insumo"],
                lote=lote,
                defaults={
                    "cantidad_disponible": Decimal("0"),
                    "fecha_vencimiento": item["fecha_vencimiento"],
                    "precio_compra": item["precio_unitario"],
                },
            )
            anterior = stock.cantidad_disponible
            stock.cantidad_disponible += item["cantidad"]
            stock.save(update_fields=["cantidad_disponible"])

            MovimientoStock.objects.create(
                id_insumo_id=item["id_insumo"],
                tipo_movimiento="entrada",
                motivo="compra",
                cantidad=item["cantidad"],
                stock_anterior=anterior,
                stock_nuevo=stock.cantidad_disponible,
                referencia_id=compra.id_compra,
                referencia_tabla="compra_materia_prima",
            )

        compra.total = total
        compra.estado = "recibida"
        compra.save()

        return Response(
            {
                "message": "Compra registrada",
                "data": {"id_compra": compra.id_compra, "total": str(total)},
            },
            status=status.HTTP_201_CREATED,
        )
