from rest_framework import viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from core.permissions import IsFabril, IsFabrilOrReadOnly
from .models import ObjectStorage, Usuario
from .serializers import (
    ObjectStorageSerializer,
    PerfilSerializer,
    RegisterSerializer,
    UsuarioListSerializer,
    UsuarioSerializer,
)


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all()
    serializer_class = UsuarioSerializer
    permission_classes = [IsFabril]

    def get_serializer_class(self):
        if self.action == "list":
            return UsuarioListSerializer
        return UsuarioSerializer


# A2: endpoint "Mi perfil" - el usuario logueado gestiona sus propios datos
class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Devuelve los datos del usuario autenticado (request.user)
        serializer = UsuarioSerializer(request.user)
        return Response(serializer.data)

    def put(self, request):
        # Solo campos de perfil: tipo/estado/activo NO se pueden cambiar aquí.
        serializer = PerfilSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        # Devolvemos el usuario completo (mismo contrato que GET /auth/me/).
        return Response(UsuarioSerializer(request.user).data)


class RegisterView(APIView):
    # Público: sin token para poder registrarse
    permission_classes = []
    throttle_scope = "register"  # S-05: 5/min 

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = serializer.save()
        refresh = RefreshToken.for_user(usuario)
        return Response(
            {
                "access": str(refresh.access_token),  # P-02: clave unificada
                "refresh": str(refresh),              # P-02: refresh token  
                "usuario": UsuarioSerializer(usuario).data, # P-02: usuario completo
            },
            status=status.HTTP_201_CREATED,
        )


class ObjectStorageViewSet(viewsets.ReadOnlyModelViewSet):
    """Catálogo público de imágenes R2.
    - GET (sin token): cualquier visitante lista las imágenes del frontend.
    - Escritura (POST/PUT/DELETE): no existen (ReadOnlyModelViewSet) —
      los objetos los siembra el management command sync_r2, no la API.
    - Filtro por grupo vía query param: ?grupo=esencia
    """

    queryset = ObjectStorage.objects.filter(activo=True)
    serializer_class = ObjectStorageSerializer
    permission_classes = [IsFabrilOrReadOnly]
    filterset_fields = ["grupo"]


class LogoutView(APIView):
    """S-06: Logout con blacklist del refresh token."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if refresh:
            token = RefreshToken(refresh)
            token.blacklist()
        return Response(status=status.HTTP_204_NO_CONTENT)
