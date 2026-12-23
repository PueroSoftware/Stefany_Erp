import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useAuth } from "../features/auth";
import { useNavegacion, NombrePantalla, RUTAS_PROTEGIDAS } from "./ContextoNavegacion";
import { colores } from "@stefany/shared";

// ── Pantallas de autenticación ──────────────────────────────────────────────
import { LoginScreen } from "../features/auth/screens/LoginScreen";
import { RegisterScreen } from "../features/auth/screens/RegisterScreen";

// ── Pantallas de cliente ────────────────────────────────────────────────────
import HomeScreen from "../features/catalog/screens/HomeScreen";
import { CatalogScreen } from "../features/catalog/screens/CatalogScreen";
import { CartScreen } from "../features/cart/screens/CartScreen";
import { CheckoutScreen } from "../features/cart/screens/CheckoutScreen";
import { ConfirmationScreen } from "../features/cart/screens/ConfirmationScreen";
import { PaymentScreen } from "../features/orders/screens/PaymentScreen";
import { DeliveryScreen } from "../features/orders/screens/DeliveryScreen";
import { HistoryScreen } from "../features/orders/screens/HistoryScreen";
import { ProfileScreen } from "../features/profile/screens/ProfileScreen";

// ── Mapa SOLO cliente ───────────────────────────────────────────────────────
const PANTALLAS_CLIENTE: Partial<Record<NombrePantalla, React.ComponentType>> = {
  inicio: HomeScreen,
  catalogo: CatalogScreen,
  carrito: CartScreen,
  checkout: CheckoutScreen,
  confirmacion: ConfirmationScreen,
  historial: HistoryScreen,
  perfil: ProfileScreen,
  pago: PaymentScreen,
  entrega: DeliveryScreen,
};

// Fabril vacío (no se usa en esta app)
const PANTALLAS_FABRIL: Partial<Record<NombrePantalla, React.ComponentType>> = {};

export function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();
  const { pantalla } = useNavegacion();

  if (loading) {
    return (
      <View style={[styles.centrado, { backgroundColor: colores.fondo.crema }]}>
        <ActivityIndicator size="large" color={colores.verde.sabio} />
      </View>
    );
  }

  // Pantallas de auth: se muestran sin cabecera de tienda
  if (pantalla === "login") return <LoginScreen />;
  if (pantalla === "register") return <RegisterScreen />;

  // Red de seguridad: ruta protegida sin sesión → login
  if (!isAuthenticated && RUTAS_PROTEGIDAS.includes(pantalla)) {
    return <LoginScreen />;
  }

  const PantallaActual = PANTALLAS_CLIENTE[pantalla] ?? HomeScreen;

  return (
    <View style={styles.contenedor}>
     <View style={styles.contenido}>
        <PantallaActual />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo.crema },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  contenido: { flex: 1 },
});
