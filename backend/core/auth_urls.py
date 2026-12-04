from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from rest_framework.throttling import ScopedRateThrottle
from .serializers import CustomTokenObtainPairSerializer
from .views import RegisterView, MeView, LogoutView

# Vistas con throttle_scope para S-05
class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    throttle_scope = "auth" #10/min
    throttle_classes = [ScopedRateThrottle]
    
class TokenView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    throttle_scope = "auth" #10/min
    throttle_classes = [ScopedRateThrottle]

class RefreshView(TokenRefreshView):
    throttle_scope = "refresh"   # 20/min
    throttle_classes = [ScopedRateThrottle]

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("token/", TokenView.as_view(), name="token-obtain"),
    path("token/refresh/", RefreshView.as_view(), name="token-refresh"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("me/", MeView.as_view(), name="auth-me"),
]
