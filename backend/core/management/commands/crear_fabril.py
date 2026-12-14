# backend/core/management/commands/crear_fabril.py
import os
from django.core.management.base import BaseCommand
from core.models import Usuario

CORREO = "fabril@tiendasoap.com"
NOMBRE = "operador"

class Command(BaseCommand):
    help = "Crea o corrige el ususario fabril (tipo=fabril, is_staff=True)."

    def add_arguments(self,parser):
        parser.add_argument(
            "--password",
            default=os.environ.get("FABRIL_PASSWORD"),
            help="Contrasena del usuario fabril (o define FABRIL_PASSWORD)."
        )
    def handle(self, *args, **options):
        usuario,creado =Usuario.objects.get_or_create(
            correo=CORREO,
            defaults={
                "nombre":NOMBRE,
                "tipo":"fabril",
                "is_staff":True
                }
        ) 
        usuario.tipo ='fabril'
        usuario.is_staff = True
        usuario.estado = "activo"
        usuario.activo = True  

        if options["password"]:
            usuario.set_password(options["password"])
        usuario.save()
        estado ="creado" if creado else "actualizado"
        self.stdout.write(self.style.SUCCESS(f"Usuario fabril {estado}:{CORREO}"))
        

        