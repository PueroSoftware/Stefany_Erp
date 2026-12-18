from django.db import models
from django.db.models import F, ExpressionWrapper, DecimalField
from datetime import date


class CategoriaMateria(models.Model):
    id_categoria = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=50)
    descripcion = models.TextField()
    tipo = models.CharField(
        max_length=20,
        choices=[
            ("base", "base"),
            ("aroma", "aroma"),
            ("color", "color"),
            ("aditivo", "aditivo"),
            ("molde", "molde"),
            ("empaque", "empaque"),
        ],
    )
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "categoria_materia"
        constraints = [
            models.UniqueConstraint(
                fields=["nombre", "tipo"], name="uq_categoria_nombre_tipo"
            )
        ]

    def __str__(self):
        return self.nombre


class MateriaPrima(models.Model):
    id_insumo = models.AutoField(primary_key=True)
    id_categoria = models.ForeignKey(
        CategoriaMateria,
        on_delete=models.RESTRICT,
        db_column="id_categoria",
        related_name="materias_primas",
    )
    nombre = models.CharField(max_length=100)
    unidad_medida = models.CharField(
        max_length=10,
        choices=[
            ("kg", "kg"),
            ("gr", "gr"),
            ("lt", "lt"),
            ("ml", "ml"),
            ("unidad", "unidad"),
        ],
    )
    stock_minimo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    stock_maximo = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    precio_promedio = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    observaciones = models.TextField()
    fecha_creacion = models.DateField(auto_now_add=True)
    activo = models.BooleanField(default=True)
    # Factor de conversión a gramos para descuentos consistentes:
    # kg=1000, gr=1, lt=1000 (para ml), ml=1, unidad=1
    factor_conversion_a_gramos = models.PositiveIntegerField(default=1)

    class Meta:
        db_table = "materia_prima"

    def __str__(self):
        return self.nombre

    def save(self, *args, **kwargs):
        # Auto-calcular factor de conversión según unidad_medida
        factores = {
            "kg": 1000,
            "gr": 1,
            "lt": 1000,
            "ml": 1,
            "unidad": 1,
        }
        self.factor_conversion_a_gramos = factores.get(self.unidad_medida, 1)
        super().save(*args, **kwargs)


class StockMateriaPrima(models.Model):
    id_stock = models.AutoField(primary_key=True)
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="stocks",
    )
    lote = models.CharField(max_length=50)
    cantidad_disponible = models.DecimalField(
        max_digits=10, decimal_places=2, default=0
    )
    cantidad_reservada = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    cantidad_total = models.GeneratedField(
        expression=ExpressionWrapper(F("cantidad_disponible") + F("cantidad_reservada"), output_field=DecimalField(max_digits=10, decimal_places=2)),
        output_field=DecimalField(max_digits=10, decimal_places=2),
        db_persist=True,
    )

    fecha_entrada = models.DateField(auto_now_add=True)
    fecha_vencimiento = models.DateField(null=True, blank=True)
    precio_compra = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    ubicacion = models.CharField(max_length=50, default="")
    estado = models.CharField(
        max_length=20,
        choices=[
            ("disponible", "disponible"),
            ("agotado", "agotado"),
            ("vencido", "vencido"),
            ("reservado", "reservado"),
        ],
        default="disponible",
    )
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "stock_materia_prima"  # apunta a la tabla de mi .SQL
        constraints = [
            models.UniqueConstraint(
                fields=["id_insumo", "lote"], name="uq_stock_insumo_lote"
            )
        ]
        indexes = [
            models.Index(fields=["fecha_vencimiento"], name="idx_stock_vencimiento"),
            models.Index(fields=["estado"], name="idx_stock_estado"),
        ]

    def __str__(self):
        return f"{self.id_insumo}-{self.lote}"


class MermaStock(models.Model):
    id_merma_stock = models.AutoField(primary_key=True)
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="mermas_stock",
    )
    cantidad = models.DecimalField(max_digits=10, decimal_places=2)
    fecha_vencimiento = models.DateField(null=True, blank=True)
    fecha_deteccion = models.DateField(auto_now_add=True)
    motivo = models.CharField(max_length=50, null=False)
    responsable = models.CharField(max_length=100)
    observaciones = models.TextField(default="")
    procesado = models.BooleanField(default=False)
    fecha_procesamiento = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "merma_stock"

    def __str__(self):
        return f"{self.id_insumo}-{self.fecha_deteccion}"


class MovimientoStock(models.Model):
    id_movimiento = models.AutoField(primary_key=True)
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="movimientos",
        null=True,
        blank=True,
    )
    id_producto = models.ForeignKey(
        "produccion.ProductoTerminado",
        on_delete=models.RESTRICT,
        db_column="id_producto",
        related_name="movimientos_stock",
        null=True,
        blank=True,
    )
    tipo_movimiento = models.CharField(
        max_length=20,
        choices=[
            ("entrada", "entrada"),
            ("salida", "salida"),
            ("ajuste", "ajuste"),
            ("transferencia", "transferencia"),
        ],
    )
    cantidad = models.DecimalField(max_digits=10, decimal_places=2)
    stock_anterior = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    stock_nuevo = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    fecha_movimiento = models.DateTimeField(auto_now_add=True)
    motivo = models.CharField(
        max_length=20,
        choices=[
            ("compra", "compra"),
            ("produccion", "produccion"),
            ("venta", "venta"),
            ("ajuste", "ajuste"),
            ("perdida", "perdida"),
            ("devolucion", "devolucion"),
            ("inicial", "inicial"),
            ("alerta", "alerta"),
        ],
    )
    referencia_id = models.IntegerField(default=0)
    referencia_tabla = models.CharField(max_length=50, default="")
    observaciones = models.TextField(default="")
    usuario_registro = models.CharField(max_length=100, default="")

    class Meta:
        db_table = "movimiento_stock"
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(id_insumo__isnull=False, id_producto__isnull=True) |
                    models.Q(id_insumo__isnull=True, id_producto__isnull=False)
                ),
                name="ck_movimiento_stock_uno_solo"
            )
        ]
        indexes = [
            models.Index(fields=["tipo_movimiento", "motivo"], name="idx_movimiento_tipo_motivo"),
            models.Index(fields=["referencia_tabla", "referencia_id"], name="idx_movimiento_referencia"),
            models.Index(fields=["fecha_movimiento"], name="idx_movimiento_fecha"),
        ]

    def __str__(self):
        if self.id_insumo:
            return f"{self.tipo_movimiento} {self.cantidad} - {self.id_insumo}"
        return f"{self.tipo_movimiento} {self.cantidad} - {self.id_producto}"
