# seed_productos.py
# =====================================================================
# SIEMBRA DE PRODUCTOS DE PRUEBA — replica el mockup de
# RecursosTecnicos/stefany_market (Jabón 100 g, Jabón 75 g, kits).
# Idempotente: correrlo 2 veces NO duplica nada (update_or_create).
# =====================================================================

from django.core.management.base import BaseCommand

from produccion.models import Aroma, Presentacion, ProductoTerminado


# Catálogo de prueba. Los aromas usan los nombres EXACTOS de la BD
# (minúsculas con guion bajo) y los pesos los de la tabla `presentacion`.
PRODUCTOS = [
    {
        "codigo_producto": "JLV-100",
        "nombre": "Jabón 100 g",
        "descripcion": "Pieza individual para uso diario con espuma cremosa y aroma definido.",
        "tipo": "jabon",
        "peso": "100g",
        "precio_venta": "2.00",
        "stock_disponible": 50,
        "aromas_por_unidad": 1,
        "aromas": ["lavanda", "limon", "canela", "coco", "vainilla", "rosa", "maracuya", "naranja", "floral"],
    },
    {
        "codigo_producto": "JLV-75",
        "nombre": "Jabón 75 g",
        "descripcion": "Tamaño compacto, ideal para regalo o prueba de aroma.",
        "tipo": "jabon",
        "peso": "75g",
        "precio_venta": "1.50",
        "stock_disponible": 40,
        "aromas_por_unidad": 1,
        "aromas": ["canela", "coco", "vainilla", "arroz", "avena", "rosa"],
    },
    {
        "codigo_producto": "KIT-ANI",
        "nombre": "Kit Animalitos",
        "descripcion": "Set de jabones con formas de animalitos, 3 piezas.",
        "tipo": "kit",
        "peso": "kit_animalito_75g",
        "precio_venta": "1.75",
        "stock_disponible": 20,
        "aromas_por_unidad": 3,
        "aromas": ["lavanda", "manzanilla", "floral", "maracuya"],
    },
    {
        "codigo_producto": "KIT-HUE",
        "nombre": "Kit Huellitas",
        "descripcion": "Set de jabones con forma de huellitas de perro, 4 piezas.",
        "tipo": "kit",
        "peso": "kit_huellita_75g",
        "precio_venta": "1.25",
        "stock_disponible": 15,
        "aromas_por_unidad": 4,
        "aromas": ["coco", "avena", "aloe_vera", "romero"],
    },
    {
        "codigo_producto": "KIT-PIE",
        "nombre": "Kit Piecitos",
        "descripcion": "Set de jabones con forma de piecitos, 4 piezas.",
        "tipo": "kit",
        "peso": "kit_piecito_60gr",
        "precio_venta": "1.25",
        "stock_disponible": 15,
        "aromas_por_unidad": 4,
        "aromas": ["rosa", "vainilla", "floral", "cereza"],
    },
]


class Command(BaseCommand):
    help = "Siembra productos de prueba del catálogo de la tienda (idempotente)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Simula la inserción sin escribir en la BD",
        )

    def handle(self, *args, **options):
        dry = options["dry_run"]
        creados = actualizados = 0

        self.stdout.write(
            self.style.MIGRATE_HEADING(
                f"\n=== Seed Productos ({'DRY-RUN' if dry else 'REAL'}) ==="
            )
        )

        for data in PRODUCTOS:
            aroma_nombres = data["aromas"]                      # no mutamos la constante
            campos = {k: v for k, v in data.items() if k != "aromas"}

            # Resolvemos la presentación por nombre (FK obligatorio en el modelo)
            presentacion = Presentacion.objects.filter(
                nombre=campos.pop("peso")
            ).first()
            if not presentacion:
                self.stdout.write(
                    self.style.ERROR(f"  FALTA presentación para {data['nombre']}")
                )
                continue

            if dry:
                existe = ProductoTerminado.objects.filter(
                    codigo_producto=campos["codigo_producto"]
                ).exists()
                estado = "ACTUALIZARÍA" if existe else "CREARÍA"
                self.stdout.write(f"  {estado}: {data['nombre']}")
                if existe:
                    actualizados += 1
                else:
                    creados += 1
                continue

            producto, creado = ProductoTerminado.objects.update_or_create(
                codigo_producto=campos["codigo_producto"],
                defaults={**campos, "peso": presentacion},
            )

            # Re-siembra los aromas permitidos: limpio y vuelvo a crear
            producto.aromas_permitidos.all().delete()
            enlazados = 0
            for nombre in aroma_nombres:
                aroma = Aroma.objects.filter(nombre=nombre).first()
                if aroma:
                    producto.aromas_permitidos.create(id_aroma=aroma)
                    enlazados += 1
                else:
                    self.stdout.write(
                        self.style.WARNING(f"    aroma inexistente: {nombre}")
                    )

            if creado:
                creados += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f"  CREADO: {producto.nombre} (id={producto.id_producto}, {enlazados} aromas)"
                    )
                )
            else:
                actualizados += 1
                self.stdout.write(
                    self.style.WARNING(
                        f"  ACTUALIZADO: {producto.nombre} ({enlazados} aromas)"
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"\nResumen: {creados} creados, {actualizados} actualizados"
                + ("  [DRY-RUN]" if dry else "")
            )
        )