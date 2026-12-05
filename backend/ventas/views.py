from decimal import Decimal

from django.db import transaction
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError

from core.permissions import IsFabril, IsOwnerOrFabril
from produccion.models import ProductoTerminado

from .models import (
    Pedido,
    Carrito,
    Venta,
    DetalleVenta,
    Pago,
    Envio,
    HistorialNavegacion,
)
from .serializers import (
    PedidoSerializer,
    CarritoSerializer,
    VentaSerializer,
    DetalleVentaSerializer,
    PagoSerializer,
    EnvioSerializer,
    HistorialNavegacionSerializer,
)


def recalcular_total_venta(venta):
    """
    Fuente ÚNICA de verdad del dinero de una venta.

    1. Suma los subtotales de sus DetalleVenta.
    2. Escribe Venta.total_venta.
    3. Sincroniza Pedido.subtotal y Pedido.total.

    Se llama después de crear/editar/borrar líneas de venta, para que el
    total nunca quede desincronizado de sus detalles.
    """
    total = sum(
        (detalle.subtotal for detalle in venta.detalles.all()),
        Decimal("0.00"),
    )
    # .update() escribe directo en BD sin disparar save() ni signals
    Venta.objects.filter(pk=venta.pk).update(total_venta=total)

    pedido = venta.id_pedido
    pedido.subtotal = total
    pedido.total = total - pedido.descuento + pedido.iva + pedido.envio
    pedido.save(update_fields=["subtotal", "total"])

    venta.total_venta = total


class PedidoViewSet(viewsets.ModelViewSet):
    # A1: cliente solo ve/modifica SUS pedidos; fabril ve todo
    queryset = Pedido.objects.all()
    serializer_class = PedidoSerializer
    permission_classes = [IsOwnerOrFabril]

    def get_queryset(self):
        qs = Pedido.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        # A1: el dueño es SIEMPRE el usuario autenticado (evita suplantación).
        # A4: el pedido nace SIEMPRE pendiente y sin stock descontado.
        #     Sin esto, un cliente podía enviar {"estado": "confirmado"} en el POST
        #     y crear un pedido ya confirmado sin que se descontara stock.
        serializer.save(
            id_usuario=self.request.user,
            estado="pendiente",
            estado_pago="pendiente",
            stock_descontado=False,
        )

    # A3: al confirmar el pedido descontamos stock_disponible (una sola vez)
    # Solo usuario fabril puede cambiar estado
    def perform_update(self, serializer):
        instance = self.get_object()
        nuevo_estado = serializer.validated_data.get("estado", instance.estado)

        # Cliente NO puede cambiar estado; solo fabril
        if nuevo_estado != instance.estado:
            if getattr(self.request.user, "tipo", None) != "fabril":
                raise PermissionDenied("Solo personal fabril puede cambiar el estado del pedido")

        # CANCELACIÓN: devolver stock si ya se descontó y anular venta
        if nuevo_estado == "cancelado" and instance.stock_descontado and not instance.stock_devuelto:
            with transaction.atomic():
                pedido = Pedido.objects.select_for_update().get(pk=instance.pk)
                if pedido.stock_devuelto:
                    return

                # 1) Devolver stock
                items = list(pedido.carrito.select_related("id_producto").all())
                for item in items:
                    prod = ProductoTerminado.objects.select_for_update().get(
                        pk=item.id_producto.pk
                    )
                    prod.stock_disponible += item.cantidad
                    prod.save(update_fields=["stock_disponible"])

                pedido.stock_devuelto = True
                pedido.save(update_fields=["stock_devuelto"])

                # 2) Anular venta si existe
                try:
                    venta = pedido.venta
                    venta.activo = False
                    venta.save(update_fields=["activo"])
                except Venta.DoesNotExist:
                    pass

                serializer.save()
        elif nuevo_estado == "confirmado" and not instance.stock_descontado:
            with transaction.atomic():
                # Bloquea el pedido: si dos peticiones confirman a la vez,
                # la segunda espera y ve stock_descontado=True -> no duplica.
                pedido = Pedido.objects.select_for_update().get(pk=instance.pk)
                if pedido.stock_descontado:
                    return

                pedido = serializer.save()

                # 1) Las líneas del carrito son la única fuente de lo que se compra
                items = list(pedido.carrito.select_related("id_producto").all())
                if not items:
                    raise ValidationError("No se puede confirmar un pedido sin líneas de carrito")

                # 2) Descontar stock con bloqueo de fila (BUG-08)
                for item in items:
                    prod = ProductoTerminado.objects.select_for_update().get(
                        pk=item.id_producto.pk
                    )
                    if prod.stock_disponible < item.cantidad:
                        raise PermissionDenied(
                            f"Stock insuficiente para {prod.nombre}: "
                            f"disponible {prod.stock_disponible}, solicitado {item.cantidad}"
                        )
                    prod.stock_disponible -= item.cantidad
                    prod.save(update_fields=["stock_disponible"])

                pedido.stock_descontado = True
                pedido.save(update_fields=["stock_descontado"])

                # 3) Generar el libro de ventas en la MISMA transacción:
                #    si algo falla, no queda ni venta ni stock movido.
                venta, creada = Venta.objects.get_or_create(
                    id_pedido=pedido,
                    defaults={
                        "tipo_venta": "online",
                        "vendedor": (self.request.user.nombre or "").strip()
                        or self.request.user.correo,
                        "canal_venta": "web",
                    },
                )
                if creada:
                    for item in items:
                        DetalleVenta.objects.create(
                            id_venta=venta,
                            id_producto=item.id_producto,
                            cantidad=item.cantidad,
                            precio_unitario=item.precio_unitario,
                            descuento_unitario=item.descuento_unitario,
                            costo_unitario=item.id_producto.precio_costo,
                        )

                # Recalcula subtotal/total del pedido y de la venta
                recalcular_total_venta(venta)
        else:
            serializer.save()


class CarritoViewSet(viewsets.ModelViewSet):
    queryset = Carrito.objects.all()
    serializer_class = CarritoSerializer
    permission_classes = [IsOwnerOrFabril]

    def get_queryset(self):
        qs = Carrito.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_pedido__id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        # A1: el carrito debe pertenecer a un pedido del propio usuario
        pedido = serializer.validated_data.get("id_pedido")
        if pedido.id_usuario_id != self.request.user.id_usuario:
            raise PermissionDenied("No puedes crear sobre un pedido ajeno")
        # Solo se puede añadir a pedidos pendientes
        if pedido.estado != "pendiente":
            raise PermissionDenied("No se puede modificar el carrito de un pedido ya procesado.")
        # Precio SIEMPRE desde BD (ignora lo que mande el cliente).
        producto = serializer.validated_data.get("id_producto")
        serializer.save(
            precio_unitario=producto.precio_venta,
            descuento_unitario=0,
        )

    def perform_update(self, serializer):
        item = serializer.instance
        if item.id_pedido.estado != "pendiente":
            raise PermissionDenied("No se puede modificar el carrito de un pedido ya procesado.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.id_pedido.estado != "pendiente":
            raise PermissionDenied("No se puede modificar el carrito de un pedido ya procesado.")
        instance.delete()


class VentaViewSet(viewsets.ModelViewSet):
    queryset = Venta.objects.all()
    serializer_class = VentaSerializer

    def get_permissions(self):
        # Lectura: dueño o fabril. Escritura: SOLO fabril.
        # El cliente nunca crea ventas: se generan al confirmar su pedido.
        if getattr(self, "action", None) in ("create", "update", "partial_update", "destroy"):
            return [IsFabril()]
        return [IsOwnerOrFabril()]

    def get_queryset(self):
        qs = Venta.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_pedido__id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        pedido = serializer.validated_data.get("id_pedido")

        # Venta.id_pedido es OneToOne: si ya existe, respondemos 400 y no 500
        if Venta.objects.filter(id_pedido=pedido).exists():
            raise ValidationError("Este pedido ya tiene una venta registrada.")

        with transaction.atomic():
            venta = serializer.save(
                # El vendedor es quien ejecuta la acción, no lo que venga en el payload
                vendedor=(self.request.user.nombre or "").strip()
                or self.request.user.correo,
            )

            # Copiar las líneas del carrito con precios de BD
            for item in pedido.carrito.select_related("id_producto").all():
                DetalleVenta.objects.create(
                    id_venta=venta,
                    id_producto=item.id_producto,
                    cantidad=item.cantidad,
                    precio_unitario=item.precio_unitario,
                    descuento_unitario=item.descuento_unitario,
                    costo_unitario=item.id_producto.precio_costo,
                )

            # Descontar stock si el pedido aún no lo hizo
            if not pedido.stock_descontado:
                for item in pedido.carrito.select_related("id_producto").all():
                    prod = ProductoTerminado.objects.select_for_update().get(
                        pk=item.id_producto.pk
                    )
                    if prod.stock_disponible < item.cantidad:
                        raise PermissionDenied(
                            f"Stock insuficiente para {prod.nombre}: "
                            f"disponible {prod.stock_disponible}, solicitado {item.cantidad}"
                        )
                    prod.stock_disponible -= item.cantidad
                    prod.save(update_fields=["stock_disponible"])
                pedido.stock_descontado = True
                pedido.save(update_fields=["stock_descontado"])

            recalcular_total_venta(venta)

    def perform_update(self, serializer):
        with transaction.atomic():
            venta = serializer.save()
            recalcular_total_venta(venta)


class DetalleVentaViewSet(viewsets.ModelViewSet):
    queryset = DetalleVenta.objects.all()
    serializer_class = DetalleVentaSerializer

    def get_permissions(self):
        # Lectura: dueño o fabril. Escritura: SOLO fabril.
        if getattr(self, "action", None) in ("create", "update", "partial_update", "destroy"):
            return [IsFabril()]
        return [IsOwnerOrFabril()]

    def get_queryset(self):
        qs = DetalleVenta.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_venta__id_pedido__id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        producto = serializer.validated_data.get("id_producto")
        # Precio y costo SIEMPRE desde el catálogo, nunca desde el payload
        detalle = serializer.save(
            precio_unitario=producto.precio_venta,
            costo_unitario=producto.precio_costo,
        )
        recalcular_total_venta(detalle.id_venta)

    def perform_update(self, serializer):
        producto = serializer.validated_data.get(
            "id_producto", serializer.instance.id_producto
        )
        detalle = serializer.save(
            precio_unitario=producto.precio_venta,
            costo_unitario=producto.precio_costo,
        )
        recalcular_total_venta(detalle.id_venta)

    def perform_destroy(self, instance):
        venta = instance.id_venta
        instance.delete()
        recalcular_total_venta(venta)


class PagoViewSet(viewsets.ModelViewSet):
    queryset = Pago.objects.all()
    serializer_class = PagoSerializer

    def get_permissions(self):
        # El cliente puede DECLARAR un pago (create), pero no modificarlo ni borrarlo.
        if getattr(self, "action", None) in ("update", "partial_update", "destroy"):
            return [IsFabril()]
        return [IsOwnerOrFabril()]

    def get_queryset(self):
        qs = Pago.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_pedido__id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        pedido = serializer.validated_data.get("id_pedido")
        if pedido.id_usuario_id != self.request.user.id_usuario:
            raise PermissionDenied("No puedes crear sobre un pedido ajeno")
        # Cliente no puede setear estado en create (siempre "pendiente")
        serializer.save(estado="pendiente")

    def perform_update(self, serializer):
        # Solo fabril puede cambiar estado (get_permissions ya lo asegura)
        pago = serializer.save()
        # Sincroniza Pedido.estado_pago cuando fabril marca el pago
        nuevo_estado_pago = {
            "confirmado": "pagado",
            "reembolsado": "reembolsado",
            "fallido": "fallido",
        }.get(pago.estado)
        if nuevo_estado_pago:
            Pedido.objects.filter(pk=pago.id_pedido_id).update(
                estado_pago=nuevo_estado_pago
            )


class EnvioViewSet(viewsets.ModelViewSet):
    queryset = Envio.objects.all()
    serializer_class = EnvioSerializer

    def get_permissions(self):
        # Escritura (create/update/destroy): solo fabril.
        # Lectura: dueño o fabril.
        if getattr(self, "action", None) in ("create", "update", "partial_update", "destroy"):
            return [IsFabril()]
        return [IsOwnerOrFabril()]

    def get_queryset(self):
        qs = Envio.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_pedido__id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        pedido = serializer.validated_data.get("id_pedido")
        if pedido.id_usuario_id != self.request.user.id_usuario:
            raise PermissionDenied("No puedes crear sobre un pedido ajeno")
        # Estado inicial siempre pendiente
        serializer.save(estado="pendiente")

    def perform_update(self, serializer):
        # Solo fabril llega aquí (get_permissions)
        serializer.save()


class HistorialNavegacionViewSet(viewsets.ModelViewSet):
    queryset = HistorialNavegacion.objects.all()
    serializer_class = HistorialNavegacionSerializer
    permission_classes = [IsOwnerOrFabril]

    def get_queryset(self):
        qs = HistorialNavegacion.objects.all()
        if getattr(self.request.user, "tipo", None) != "fabril":
            qs = qs.filter(id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        serializer.save(id_usuario=self.request.user)
