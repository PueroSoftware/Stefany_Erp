from rest_framework import serializers
from decimal import Decimal
from .models import Proveedor, CompraMateriaPrima, DetalleCompra


class ProveedorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Proveedor
        fields = "__all__"


class CompraMateriaPrimaSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompraMateriaPrima
        fields = "__all__"


class DetalleCompraSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetalleCompra
        fields = "__all__"


class DetalleCompraInputSerializer(serializers.Serializer):
    """Serializer para cada línea de detalle en RegistrarCompraView."""
    id_insumo = serializers.IntegerField()
    cantidad = serializers.IntegerField(min_value=1)
    precio_unitario = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    lote = serializers.CharField(required=False, allow_blank=True, default="")
    fecha_vencimiento = serializers.DateField()
    observaciones = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_id_insumo(self, value):
        from inventario.models import MateriaPrima
        if not MateriaPrima.objects.filter(pk=value, activo=True).exists():
            raise serializers.ValidationError("Insumo no encontrado o inactivo.")
        return value


class RegistrarCompraInputSerializer(serializers.Serializer):
    """Serializer de entrada para RegistrarCompraView - valida todo el payload."""
    id_proveedor = serializers.IntegerField()
    numero_factura = serializers.CharField(max_length=50)
    # ChoiceField valida contra el ENUM real de CompraMateriaPrima (factura, recibo, nota_venta, boleta)
    tipo_factura = serializers.ChoiceField(
        choices=CompraMateriaPrima._meta.get_field("tipo_factura").choices,
        default="factura",
    )
    detalles = DetalleCompraInputSerializer(many=True)

    def validate_id_proveedor(self, value):
        if not Proveedor.objects.filter(pk=value, activo=True).exists():
            raise serializers.ValidationError("Proveedor no encontrado o inactivo.")
        return value

    def validate_detalles(self, value):
        if not value:
            raise serializers.ValidationError("Debe incluir al menos un detalle.")
        return value
