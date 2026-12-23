from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from .models import ObjectStorage, Usuario


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Login que valida cuenta activa + devuelve usuario + claim 'tipo' en access token."""

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        # Validar que la cuenta esté activa
        if not user.activo or user.estado != "activo":
            raise serializers.ValidationError("Cuenta deshabilitada")

        # Añadir usuario completo a la respuesta
        data["usuario"] = UsuarioSerializer(user).data

        # Claim 'tipo' en el access token (para que el frontend no necesite /me/)
        refresh = self.get_token(user)
        data["access"] = str(refresh.access_token)
        data["refresh"] = str(refresh)

        return data

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["tipo"] = user.tipo
        return token


class UsuarioSerializer(serializers.ModelSerializer):
    """Serializer completo para retrieve/me (incluye PII)."""
    class Meta:
        model = Usuario
        fields = [
            "id_usuario",
            "nombre",
            "apellido",
            "correo",
            "telefono",
            "direccion",
            "ciudad",
            "tipo",
            "estado",
            "activo",
            "fecha_registro",
        ]


class UsuarioListSerializer(serializers.ModelSerializer):
    """Serializer para listado (S-14: sin PII sensible)."""
    class Meta:
        model = Usuario
        fields = [
            "id_usuario",
            "nombre",
            "apellido",
            "correo",
            "tipo",
            "estado",
            "activo",
            "fecha_registro",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    # write_only = se recibe para crear, pero nunca se devuelve en la respuesta
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = Usuario
        fields = ["nombre", "apellido", "correo", "password", "telefono", "tipo"]
        # 'tipo' se devuelve en la respuesta, pero DRF lo ignora si llega en el POST.
        # El servidor fija siempre tipo="cliente" en create().
        read_only_fields = ("tipo",)
        # Registro público: el teléfono es obligatorio también por API.
        extra_kwargs = {"telefono": {"required": True}}

    def create(self, validated_data):
        # Validar password contra AUTH_PASSWORD_VALIDATORS de Django
        password = validated_data["password"]
        validate_password(password)  # Lanza ValidationError si no cumple

        # create_user hashea la contraseña (set_password internamente)
        usuario = Usuario.objects.create_user(
            correo=validated_data["correo"],
            password=password,
            nombre=validated_data["nombre"],
            apellido=validated_data.get("apellido", ""),
            telefono=validated_data.get("telefono", ""),
            # Rol FIJO: todo auto-registro nace como cliente.
            # Aunque el body traiga {"tipo": "fabril"}, aqu� no llega:
            # `read_only_fields` lo elimin� de validated_data.
            tipo="cliente",
        )
        return usuario


class PerfilSerializer(serializers.ModelSerializer):
    """Campos que el usuario PUEDE editar en PUT /auth/me/.
    tipo/estado/activo/is_staff quedan fuera: los controla el servidor."""

    class Meta:
        model = Usuario
        fields = ["nombre", "apellido", "telefono", "direccion", "ciudad"]


class ObjectStorageSerializer(serializers.ModelSerializer):
    """Serializador de imágenes R2 — SOLO lectura para el catálogo público.
    read_only_fields garantiza que nadie pueda crear/editar registros vía API."""

    class Meta:
        model = ObjectStorage
        fields = [
            "id_archivo",
            "clave_r2",
            "url_publica",
            "grupo",
            "orden",
            "tipo_contenido",
            "tamano_bytes",
        ]
        # Nadie debe escribir aquí vía API: las imágenes las siembra sync_r2.
        read_only_fields = fields
