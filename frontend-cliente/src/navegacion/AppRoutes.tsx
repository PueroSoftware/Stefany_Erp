import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useIsFabril } from "@stefany/shared";
import { useNavegacion, NombrePantalla } from "./ContextoNavegacion";
import { BarraTabs } from "./BarraTabs";
import { colores } from "@stefany/shared";

// ── Pantallas de autenticación ──────────────────────────────────────────────
import { LoginScreen } from "../features/auth/screens/LoginScreen";
import { RegisterScreen } from "../features/auth/screens/RegisterScreen";

// ── Pantallas de cliente ────────────────────────────────────────────────────
import { HomeScreen } from "../features/catalog/screens/HomeScreen";
import { CatalogScreen } from "../features/catalog/screens/CatalogScreen";
import { ProductDetailScreen } from "../features/catalog/screens/ProductDetailScreen";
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
  detalleProducto: ProductDetailScreen,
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
  const esFabril = useIsFabril(); // Siempre false en cliente
  const { pantalla, volver } = useNavegacion();

  if (loading) {
    return (
      <View style={[styles.centrado, { backgroundColor: colores.fondo.crema }]}>
        <ActivityIndicator size="large" color={colores.verde.sabio} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return pantalla === "register" ? <RegisterScreen /> : <LoginScreen />;
  }

  // Cliente siempre usa mapa cliente
  const mapa = PANTALLAS_CLIENTE;
  const PantallaActual = mapa[pantalla] ?? CatalogScreen;
  const raices = ["inicio", "catalogo", "carrito", "historial", "perfil"];
  const esRaiz = raices.includes(pantalla);

  return (
    <View style={styles.contenedor}>
      {!esRaiz && (
        <View style={styles.cabecera}>
          <Ionicons name="arrow-back" size={20} color={colores.texto.oscuro} />
          <TouchableOpacity onPress={volver} style={styles.botonVolver}>
            <Text style={[styles.textoVolver, { color: colores.texto.oscuro }]}>Volver</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.contenido}>
        <PantallaActual />
      </View>

      <BarraTabs esFabril={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo.crema },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  cabecera: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colores.fondo.blanco,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  botonVolver: { flexDirection: "row", alignItems: "center", gap: 6 },
  textoVolver: { fontSize: 15, fontWeight: "600" },
  contenido: { flex: 1 },
});