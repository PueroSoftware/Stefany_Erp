from datetime import date
from django.utils import timezone
from django.db import models
from django.db.models import F, ExpressionWrapper, DecimalField, Case, When, Value
from inventario.models import MateriaPrima


class Aroma(models.Model):
    id_aroma = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=50, unique=True)
    descripcion = models.TextField(default="")
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "aroma"
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre


class Presentacion(models.Model):
    id_presentacion = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=50, unique=True)
    descripcion = models.TextField(default="")
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "presentacion"
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre


class Color(models.Model):
    id_color = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=50, unique=True)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "color"
        ordering = ["nombre"]

    def __str__(self):
        return self.nombre


class ProductoTerminado(models.Model):
    id_producto = models.AutoField(primary_key=True)
    codigo_producto = models.CharField(max_length=20, unique=True, null=True, blank=True)
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(default="")
    aroma = models.ForeignKey(
        Aroma,
        on_delete=models.RESTRICT,
        db_column="id_aroma",
        related_name="productos",
        null=True,
        blank=True,
    )
    color = models.ForeignKey(
        Color,
        on_delete=models.RESTRICT,
        db_column="id_color",
        related_name="productos",
        null=True,
        blank=True,
    )
    peso = models.ForeignKey(
        Presentacion,
        on_delete=models.RESTRICT,
        db_column="id_presentacion",
        related_name="productos",
        null=True,
        blank=True,
    )
    tipo = models.CharField(
        max_length=20,
        choices=[
            ("jabon", "jabon"),
            ("kit", "kit"),
            ("promocion", "promocion"),
            ("muestra", "muestra"),
        ],
        default="jabon",
    )
    # NUEVO: regla de la tienda -> cuantos aromas elige el cliente por unidad.
    # Ej: aromas_por_unidad=1 y cantidad=3 -> debe elegir 3 aromas en total.
    aromas_por_unidad = models.PositiveSmallIntegerField(
        default=1,
        help_text="Aromas que debe elegir el cliente por cada unidad comprada.",
    )
    stock_disponible = models.IntegerField(default=0)
    stock_reservado = models.IntegerField(default=0)
    stock_minimo = models.IntegerField(default=10)
    stock_maximo = models.IntegerField(default=100)
    precio_costo = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    precio_venta = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    calificacion_promedio = models.DecimalField(
        max_digits=3, decimal_places=2, default=0
    )
    total_resenas = models.IntegerField(default=0)
    activo = models.BooleanField(default=True)
    fecha_creacion = models.DateField(default=date.today)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    stock_total = models.GeneratedField(
        expression=F("stock_disponible") + F("stock_reservado"),
        output_field=models.IntegerField(),
        db_persist=True,
    )
    margen_ganancia = models.GeneratedField(
        expression=Case(
            When(precio_costo__gt=0, then=ExpressionWrapper(
                (F("precio_venta") - F("precio_costo")) * Value(100) / F("precio_costo"),
                output_field=DecimalField(max_digits=5, decimal_places=2)
            )),
            default=Value(0),
            output_field=DecimalField(max_digits=5, decimal_places=2),
        ),
        output_field=DecimalField(max_digits=5, decimal_places=2),
        db_persist=True,
    )

    class Meta:
        db_table = "producto_terminado"
        indexes = [
            models.Index(fields=["stock_disponible"], name="idx_producto_stock"),
            models.Index(fields=["activo"], name="idx_producto_activo"),
            models.Index(fields=["tipo"], name="idx_producto_tipo"),
        ]

    def __str__(self):
        return self.nombre


class ProductoAroma(models.Model):
    # Aromas que ADMITE un producto -> relacion N:N producto <--> aroma.
    id_producto_aroma = models.AutoField(primary_key=True)
    id_producto = models.ForeignKey(
        ProductoTerminado,
        on_delete=models.CASCADE,
        db_column="id_producto",
        related_name="aromas_permitidos", # producto.aromas_permitidos.all()
    )
    id_aroma = models.ForeignKey(
        Aroma,
        on_delete=models.RESTRICT,
        db_column="id_aroma",
        related_name="productos_permitidos",
    )
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "producto_aroma"
        constraints = [
            models.UniqueConstraint(
                fields=["id_producto", "id_aroma"],
                name="uq_producto_aroma",  # impide repetir el mismo aroma 2 veces
            )
        ]

    def __str__(self):
        return f"{self.id_producto} - {self.id_aroma}"

class FormulaProducto(models.Model):
    id_formula = models.AutoField(primary_key=True)
    id_producto = models.ForeignKey(
        ProductoTerminado,
        on_delete=models.CASCADE,
        db_column="id_producto",
        related_name="formulas",
    )
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="formulas",
    )
    cantidad = models.DecimalField(max_digits=10, decimal_places=4)
    unidad = models.CharField(max_length=20, default="")
    orden = models.IntegerField(default=1)
    observaciones = models.TextField(default="")
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "formula_producto"
        constraints = [
            models.UniqueConstraint(
                fields=["id_producto", "id_insumo"], name="uq_formula_producto_insumo"
            )
        ]

    def __str__(self):
        return f"{self.id_producto} - {self.id_insumo}"


class OrdenProduccion(models.Model):
    id_orden = models.AutoField(primary_key=True)
    numero_orden = models.CharField(max_length=20, unique=True, editable=False)
    id_producto = models.ForeignKey(
        ProductoTerminado,
        on_delete=models.CASCADE,
        db_column="id_producto",
        related_name="ordenes",
    )
    cantidad_producir = models.IntegerField()
    cantidad_producida = models.IntegerField(default=0)
    fecha_programada = models.DateField(default=date.today)
    fecha_inicio = models.DateTimeField(null=True, blank=True)
    fecha_fin = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.numero_orden:
            # Generar número: ORD-YYYYMMDD-XXXX (19 chars)
            hoy = timezone.now().strftime("%Y%m%d")
            ultimo = OrdenProduccion.objects.filter(
                numero_orden__startswith=f"ORD-{hoy}-"
            ).order_by("-id_orden").first()
            if ultimo:
                try:
                    seq = int(ultimo.numero_orden.split("-")[-1]) + 1
                except (ValueError, IndexError):
                    seq = 1
            else:
                seq = 1
            self.numero_orden = f"ORD-{hoy}-{seq:04d}"
        super().save(*args, **kwargs)
    estado = models.CharField(
        max_length=20,
        choices=[
            ("planificada", "planificada"),
            ("en_proceso", "en_proceso"),
            ("completada", "completada"),
            ("cancelada", "cancelada"),
            ("pausada", "pausada"),
        ],
        default="planificada",
    )
    prioridad = models.CharField(
        max_length=20,
        choices=[
            ("baja", "baja"),
            ("normal", "normal"),
            ("alta", "alta"),
            ("urgente", "urgente"),
        ],
        default="normal",
    )
    responsable = models.CharField(max_length=100, default="")
    observaciones = models.TextField(default="")
    costo_total = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    costo_unitario = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "orden_produccion"
        indexes = [
            models.Index(fields=["estado"], name="idx_orden_estado"),
            models.Index(fields=["fecha_programada"], name="idx_orden_fecha"),
        ]

    def __str__(self):
        return self.numero_orden


class DetalleProduccion(models.Model):
    id_detalle_produccion = models.AutoField(primary_key=True)
    id_orden = models.ForeignKey(
        OrdenProduccion,
        on_delete=models.CASCADE,
        db_column="id_orden",
        related_name="detalles",
    )
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="detalles_produccion",
    )
    cantidad_requerida = models.DecimalField(max_digits=10, decimal_places=4, default=0)
    cantidad_usada = models.DecimalField(max_digits=10, decimal_places=4, default=0)
    lote_usado = models.CharField(max_length=50, default="")
    costo_insumo = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    observaciones = models.TextField(default="")

    class Meta:
        db_table = "detalle_produccion"

    def __str__(self):
        return f"{self.id_orden} - {self.id_insumo}"


class FaseProduccion(models.Model):
    id_fase = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=50, unique=True)
    descripcion = models.TextField(default="")
    orden_secuencia = models.IntegerField(unique=True)
    tiempo_estimado_minutos = models.IntegerField(default=30)
    requiere_control_calidad = models.BooleanField(default=False)
    requiere_insumos_especificos = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)

    class Meta:
        db_table = "fase_produccion"

    def __str__(self):
        return self.nombre


class DetalleFaseProduccion(models.Model):
    id_detalle_fase = models.AutoField(primary_key=True)
    id_orden_produccion = models.ForeignKey(
        OrdenProduccion,
        on_delete=models.CASCADE,
        db_column="id_orden_produccion",
        related_name="detalles_fase",
    )
    id_fase = models.ForeignKey(
        "FaseProduccion",
        on_delete=models.RESTRICT,
        db_column="id_fase",
        related_name="detalles_fase",
    )
    fecha_inicio = models.DateTimeField(null=True, blank=True)
    fecha_fin = models.DateTimeField(null=True, blank=True)
    responsable = models.CharField(max_length=100, default="")
    estado = models.CharField(
        max_length=20,
        choices=[
            ("pendiente", "pendiente"),
            ("en_proceso", "en_proceso"),
            ("completada", "completada"),
            ("pausada", "pausada"),
            ("cancelada", "cancelada"),
        ],
        default="pendiente",
    )
    observaciones = models.TextField(default="")
    tiempo_real_minutos = models.IntegerField(default=0)
    incidencias = models.TextField(default="")

    class Meta:
        db_table = "detalle_fase_produccion"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(estado__in=["pendiente", "en_proceso", "completada", "pausada", "cancelada"]),
                name="ck_detalle_fase_estado"
            ),
        ]
        indexes = [
            models.Index(fields=["estado"], name="idx_detalle_fase_estado"),
            models.Index(fields=["fecha_inicio", "fecha_fin"], name="idx_detalle_fase_fechas"),
        ]

    def __str__(self):
        return f"{self.id_orden_produccion} - {self.id_fase}"


class MermaProduccion(models.Model):
    id_merma = models.AutoField(primary_key=True)
    id_orden_produccion = models.ForeignKey(
        OrdenProduccion,
        on_delete=models.CASCADE,
        db_column="id_orden_produccion",
        related_name="mermas",
    )
    id_insumo = models.ForeignKey(
        MateriaPrima,
        on_delete=models.RESTRICT,
        db_column="id_insumo",
        related_name="mermas_produccion",
        null=True,
        blank=True,
    )
    id_producto = models.ForeignKey(
        ProductoTerminado,
        on_delete=models.RESTRICT,
        db_column="id_producto",
        related_name="mermas_produccion",
        null=True,
        blank=True,
    )
    tipo_merma = models.CharField(
        max_length=30,
        choices=[
            ("insumo", "insumo"),
            ("producto", "producto"),
            ("material_empaque", "material_empaque"),
        ],
    )
    cantidad_perdida = models.DecimalField(max_digits=10, decimal_places=2)
    unidad = models.CharField(max_length=20, default="")
    motivo = models.CharField(
        max_length=50,
        choices=[
            ("calidad", "calidad"),
            ("exceso", "exceso"),
            ("derrame", "derrame"),
            ("caducidad", "caducidad"),
            ("defecto", "defecto"),
            ("mal_manejo", "mal_manejo"),
        ],
    )
    valor_perdido = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    porcentaje_perdida = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    fecha_registro = models.DateTimeField(default=timezone.now)
    registrado_por = models.CharField(max_length=100, default="")
    observaciones = models.TextField(default="")

    class Meta:
        db_table = "merma_produccion"
        constraints = [
            models.CheckConstraint(
                condition=models.Q(tipo_merma__in=["insumo", "producto", "material_empaque"]),
                name="ck_merma_tipo"
            ),
            models.CheckConstraint(
                condition=models.Q(motivo__in=["calidad", "exceso", "derrame", "caducidad", "defecto", "mal_manejo"]),
                name="ck_merma_motivo"
            ),
        ]
        indexes = [
            models.Index(fields=["fecha_registro"], name="idx_merma_fecha"),
            models.Index(fields=["tipo_merma", "motivo"], name="idx_merma_tipo_motivo"),
        ]

    def __str__(self):
        return f"Merma {self.id_merma}"


class SeguimientoProduccion(models.Model):
    id_seguimiento = models.AutoField(primary_key=True)
    id_orden_produccion = models.OneToOneField(
        OrdenProduccion,
        on_delete=models.CASCADE,
        db_column="id_orden_produccion",
        related_name="seguimiento",
    )
    id_producto = models.ForeignKey(
        ProductoTerminado,
        on_delete=models.CASCADE,
        db_column="id_producto",
        related_name="seguimientos",
    )
    lote_produccion = models.CharField(max_length=50, default="")
    numero_orden = models.CharField(max_length=20, default="")
    fecha_inicio = models.DateTimeField(default=timezone.now)
    fecha_fin_estimada = models.DateTimeField(default=timezone.now)
    fecha_fin_real = models.DateTimeField(null=True, blank=True)
    estado_actual = models.CharField(
        max_length=20,
        choices=[
            ("planificada", "planificada"),
            ("en_proceso", "en_proceso"),
            ("completada", "completada"),
            ("cancelada", "cancelada"),
            ("pausada", "pausada"),
        ],
        default="planificada",
    )
    fase_actual = models.CharField(max_length=50, default="")
    porcentaje_avance = models.IntegerField(default=0)
    responsable_actual = models.CharField(max_length=100, default="")
    observaciones_continuas = models.TextField(default="")
    tiempo_total_estimado_minutos = models.IntegerField(default=0)
    tiempo_total_real_minutos = models.IntegerField(default=0)
    eficiencia_porcentaje = models.DecimalField(
        max_digits=5, decimal_places=2, default=0
    )
    cumplimiento_plazo = models.BooleanField(default=False)
    calidad_aprobada = models.BooleanField(default=False)
    fecha_control_calidad = models.DateTimeField(null=True, blank=True)
    inspector_calidad = models.CharField(max_length=100, default="")
    observaciones_calidad = models.TextField(default="")

    class Meta:
        db_table = "seguimiento_produccion"

    def __str__(self):
        return f"Seguimiento {self.id_seguimiento}"
