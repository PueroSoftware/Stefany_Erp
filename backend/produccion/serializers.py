from decimal import Decimal

from rest_framework import serializers
from inventario.models import MateriaPrima, StockMateriaPrima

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


class ProductoTerminadoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductoTerminado
        fields = "__all__"


class FormulaProductoSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormulaProducto
        fields = "__all__"


class FaseProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FaseProduccion
        fields = "__all__"


class OrdenProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrdenProduccion
        fields = "__all__"


class DetalleProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetalleProduccion
        fields = "__all__"


class DetalleFaseProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetalleFaseProduccion
        fields = "__all__"


class MermaProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = MermaProduccion
        fields = "__all__"


class SeguimientoProduccionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeguimientoProduccion
        fields = "__all__"


class AromaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Aroma
        fields = "__all__"


class PresentacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Presentacion
        fields = "__all__"


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = "__all__"


# ============================================================
# Serializers de ENTRADA — validan payloads de acciones transaccionales
# (no son CRUD de modelo, son para endpoints "sp/...")
# ============================================================


class DetalleProduccionInputSerializer(serializers.Serializer):
    """Línea de insumo a consumir en la orden de producción."""
    id_insumo = serializers.IntegerField()
    cantidad = serializers.DecimalField(max_digits=10, decimal_places=4, min_value=1)
    lote_usado = serializers.CharField(required=False, allow_blank=True, default="")
    observaciones = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_id_insumo(self, value):
        from inventario.models import MateriaPrima
        if not MateriaPrima.objects.filter(pk=value, activo=True).exists():
            raise serializers.ValidationError("Insumo no encontrado o inactivo.")
        return value


class RegistrarProduccionInputSerializer(serializers.Serializer):
    """
    Payload para POST /api/produccion/sp/registrar-produccion/

    Flujo atómico (todo en una transacción):
    1. Valida que la orden existe y está en estado válido.
    2. Bloquea StockMateriaPrima (select_for_update).
    3. Verifica stock suficiente para cada insumo.
    4. Descuenta stock insumos + crea MovimientoStock(tipo=salida, motivo=produccion).
    5. Incrementa ProductoTerminado.stock_disponible + crea MovimientoStock(tipo=entrada, motivo=produccion).
    6. Actualiza OrdenProduccion.cantidad_producida.
    7. Crea/actualiza SeguimientoProduccion.
    """
    id_orden = serializers.IntegerField()
    cantidad_producida = serializers.IntegerField(min_value=1)
    detalles = DetalleProduccionInputSerializer(many=True)
    responsable = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    observaciones = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_detalles(self, value):
        if not value:
            raise serializers.ValidationError("Debe incluir al menos un insumo a consumir.")
        return value

    def validate(self, attrs):
        # Validación cruzada: la orden debe existir y ser producible
        from .models import OrdenProduccion
        try:
            orden = OrdenProduccion.objects.get(pk=attrs["id_orden"])
        except OrdenProduccion.DoesNotExist:
            raise serializers.ValidationError({"id_orden": "Orden de producción no encontrada."})

        if orden.estado in ("completada", "cancelada"):
            raise serializers.ValidationError(
                {"id_orden": f"La orden está {orden.estado} y no admite más producción."}
            )

        # Guardamos la orden validada para reusarla en la vista
        attrs["orden_validada"] = orden
        return attrs
