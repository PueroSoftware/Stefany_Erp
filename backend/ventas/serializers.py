from rest_framework import serializers
from .models import (
    Pedido,
    Carrito,
    Venta,
    DetalleVenta,
    Pago,
    Envio,
    HistorialNavegacion,
)


class PedidoSerializer(serializers.ModelSerializer):
    """
    Serializer de Pedido.
    - El cliente SOLO escribe: metodo_pago, direccion_envio, contacto_envio, observaciones.
    - numero_pedido, id_usuario, fecha_pedido, subtotal, descuento, iva, envio, total,
      estado, estado_pago, stock_descontado, activo → read_only (los decide el servidor).
    - estado SOLO puede ser cambiado por usuario con permiso IsFabril (en otro endpoint).
    """
    class Meta:
        model = Pedido
        fields = [
            "id_pedido",
            "numero_pedido",
            "id_usuario",
            "fecha_pedido",
            "estado",
            "metodo_pago",
            "estado_pago",
            "subtotal",
            "descuento",
            "iva",
            "envio",
            "total",
            "observaciones",
            "direccion_envio",
            "contacto_envio",
            "activo",
            "stock_descontado",
        ]
        read_only_fields = [
            "id_pedido",
            "numero_pedido",
            "id_usuario",
            "fecha_pedido",
            "estado_pago",
            "subtotal",
            "descuento",
            "iva",
            "envio",
            "total",
            "activo",
            "stock_descontado",
        ]


class CarritoSerializer(serializers.ModelSerializer):
    """
    Serializer de Carrito (línea de pedido).
    - El cliente escribe: id_pedido, id_producto, cantidad.
    - precio_unitario y descuento_unitario se copian de ProductoTerminado.precio_venta
      en perform_create del viewset (ignora lo que mande el cliente).
    """
    class Meta:
        model = Carrito
        fields = [
            "id_carrito",
            "id_pedido",
            "id_producto",
            "cantidad",
            "precio_unitario",
            "descuento_unitario",
        ]
        read_only_fields = [
            "id_carrito",
            "precio_unitario",
            "descuento_unitario",
        ]


class VentaSerializer(serializers.ModelSerializer):
    """
    Serializer de Venta (Libro de Ventas). Reglas de negocio:
    El cliente NO crea ventas: al confirmar su pedido, el backend genera la
    Venta y sus DetalleVenta automáticamente dentro de una transacción.
    """
    
    class Meta:
        model = Venta
        fields = [
            "id_venta",
            "id_pedido",
            "fecha_venta",
            "total_venta",
            "tipo_venta",
            "vendedor",
            "canal_venta",
            "observaciones",
            "activo",
        ]
        read_only_fields = [
            "id_venta",
            "fecha_venta",
            "total_venta",
            "vendedor",
            "activo",
        ]


class DetalleVentaSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetalleVenta
        fields = [
            "id_detalle_venta",
            "id_venta",
            "id_producto",
            "cantidad",
            "precio_unitario",
            "descuento_unitario",
            "costo_unitario",
        ]
        read_only_fields = [
            "id_detalle_venta",
            "precio_unitario",
            "descuento_unitario",
            "costo_unitario",
        ]
        extra_kwargs = {
            "cantidad": {"min_value": 1},
        }


class PagoSerializer(serializers.ModelSerializer):
    """
    Serializer de Pago.
    - El cliente escribe: id_pedido, metodo_pago, referencia, monto, comprobante_url.
    - estado: read_only para cliente, escribible por fabril (se valida en la vista).
    - fecha_pago: read_only (auto_now_add).
    """
    class Meta:
        model = Pago
        fields = [
            "id_pago",
            "id_pedido",
            "fecha_pago",
            "metodo_pago",
            "referencia",
            "monto",
            "estado",
            "comprobante_url",
            "observaciones",
        ]
        read_only_fields = [
            "id_pago",
            "fecha_pago",
        ]


class EnvioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Envio
        fields = [
            "id_envio",
            "id_pedido",
            "direccion",
            "ciudad",
            "telefono_contacto",
            "tipo_envio",
            "costo_envio",
            "fecha_envio",
            "fecha_entrega_estimada",
            "fecha_entrega_real",
            "estado",
            "tracking_number",
            "observaciones",
        ]
        read_only_fields = [
            "id_envio",
            "fecha_envio",
            "fecha_entrega_real",
        ]


class HistorialNavegacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HistorialNavegacion
        fields = [
            "id_historial",
            "id_usuario",
            "id_producto",
            "sesion_id",
            "fecha_visita",
        ]
        read_only_fields = ["id_historial", "id_usuario", "fecha_visita"]