import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useIsFabril, useNavegacion, NombrePantalla, ProveedorNavegacion } from "@stefany/shared";
import { colores } from "@stefany/shared";
import { BarraTabs, ES_RAIZ_FABRIL } from "./BarraTabs";

// ── Pantallas de autenticación ──────────────────────────────────────────────
import { LoginScreen } from "../features/auth/screens/LoginScreen";
import { RegisterScreen } from "../features/auth/screens/RegisterScreen";

// ── Pantallas FABRIL ────────────────────────────────────────────────────────
import { DashboardScreen } from "@stefany/shared";
import { InventoryScreen } from "@stefany/shared";
import { PurchasesScreen } from "@stefany/shared";
import { ProductionScreen } from "@stefany/shared";
import { SalesScreen } from "@stefany/shared";
import { UsersScreen } from "@stefany/shared";

// ── Pantallas compartidas ───────────────────────────────────────────────────
import { ProfileScreen } from "@stefany/shared";

// ── Mapa SOLO fabril ───────────────────────────────────────────────────────
const PANTALLAS_FABRIL: Partial<Record<NombrePantalla, React.ComponentType>> = {
  dashboard: DashboardScreen,
  inventario: InventoryScreen,
  compras: PurchasesScreen,
  produccion: ProductionScreen,
  ventas: SalesScreen,
  usuarios: UsersScreen,
  perfil: ProfileScreen,
};

// Cliente vacío (no se usa en esta app)
const PANTALLAS_CLIENTE: Partial<Record<NombrePantalla, React.ComponentType>> = {};

export function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();
  const esFabril = useIsFabril(); // Siempre true en fabril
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

  // Fabril siempre usa mapa fabril
  const mapa = PANTALLAS_FABRIL;
  const PantallaActual = mapa[pantalla] ?? DashboardScreen;
  const raices = ["dashboard", "inventario", "compras", "produccion", "ventas", "usuarios", "perfil"];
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

      <BarraTabs esFabril={true} />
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
  contenido:{flex:1},
});