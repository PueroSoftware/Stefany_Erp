import json
import os
from pathlib import Path

from django.core.management.base import BaseCommand
from produccion.models import Aroma


AROMAS_NUEVOS = [
    {
        "nombre": "ALOE-VERA",
        "descripcion": "fresco, hidratante y calmante, ideal piel sensible",
    },
    {
        "nombre": "CEREZA",
        "descripcion": "dulce y afrutada, nota a cereza madura",
    },
]


class Command(BaseCommand):
    help = "Siembra aromas nuevos en la base de datos (idempotente)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Simula la inserción sin escribir en BD",
        )
        parser.add_argument(
            "--file",
            type=str,
            default=None,
            help="Ruta a JSON con aromas (opcional). Usa AROMAS_NUEVOS por defecto.",
        )

    def handle(self, *args, **options):
        dry = options["dry_run"]
        file_path = options["file"]

        aromas = AROMAS_NUEVOS
        if file_path:
            with open(file_path, encoding="utf-8") as f:
                aromas = json.load(f)

        self.stdout.write(self.style.MIGRATE_HEADING(f"\n=== Seed Aromas ({'DRY-RUN' if dry else 'REAL'}) ==="))

        creados = 0
        existentes = 0

        for a in aromas:
            nombre = a["nombre"].strip()
            descripcion = a.get("descripcion", "").strip()

            if dry:
                existe = Aroma.objects.filter(nombre__iexact=nombre).exists()
                if existe:
                    self.stdout.write(f"  EXISTE: {nombre}")
                    existentes += 1
                else:
                    self.stdout.write(f"  CREARÍA: {nombre} — {descripcion}")
                    creados += 1
            else:
                obj, creado = Aroma.objects.get_or_create(
                    nombre=nombre,
                    defaults={"descripcion": descripcion},
                )
                if creado:
                    self.stdout.write(
                        self.style.SUCCESS(f"  CREADO: {obj.nombre} (id={obj.id_aroma})")
                    )
                    creados += 1
                else:
                    self.stdout.write(
                        self.style.WARNING(f"  YA EXISTÍA: {obj.nombre} (id={obj.id_aroma})")
                    )
                    existentes += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"\nResumen: {creados} nuevos, {existentes} preexistentes"
                + ("  [DRY-RUN]" if dry else "")
            )
        )