import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useIsFabril, useNavegacion, NombrePantalla } from "@stefany/shared";
import { colores } from "@stefany/shared";
import { BarraTabs } from "./BarraTabs";

// ── Pantallas de autenticación ──────────────────────────────────────────────
import { LoginScreen } from "../features/auth/screens/LoginScreen";
import { RegisterScreen } from "../features/auth/screens/RegisterScreen";

// ── Pantallas FABRIL ────────────────────────────────────────────────────────
import { DashboardScreen } from "@stefany/shared";
import { InventoryScreen } from "@stefany/shared";
import { MateriaPrimaFormScreen, StockLotesScreen, MovimientosScreen, MermasScreen } from "@stefany/shared";
import { PurchasesScreen } from "@stefany/shared";
import { ProveedorFormScreen, RegistrarCompraScreen, DetalleCompraScreen } from "@stefany/shared";
import { ProductionScreen } from "@stefany/shared";
import { ProductoTerminadoFormScreen, FormulaScreen, RegistrarProduccionScreen, DetalleOrdenScreen, MermasProduccionScreen, SeguimientoScreen } from "@stefany/shared";
import { SalesScreen } from "@stefany/shared";
import { UsersScreen } from "@stefany/shared";
import { UsuarioFormScreen, ListaClientesScreen } from "@stefany/shared";
import { LoginPOSScreen, PedidosScreen, DetallePedidoScreen, POSScreen, POSCheckoutScreen, ReciboScreen, PagosScreen, EnviosScreen } from "@stefany/shared";
import { MaestroListWrapper, MaestroFormWrapper } from "@stefany/shared";

// ── Pantallas compartidas ───────────────────────────────────────────────────
import { ProfileScreen } from "@stefany/shared";

// ── Mapa SOLO fabril ───────────────────────────────────────────────────────
const PANTALLAS_FABRIL: Partial<Record<NombrePantalla, React.ComponentType>> = {
  dashboard: DashboardScreen,
  inventario: InventoryScreen,
  'inventario-form': MateriaPrimaFormScreen,
  'stock-lotes': StockLotesScreen,
  movimientos: MovimientosScreen,
  mermas: MermasScreen,
  compras: PurchasesScreen,
  'proveedor-form': ProveedorFormScreen,
  'registrar-compra': RegistrarCompraScreen,
  'detalle-compra': DetalleCompraScreen,
  produccion: ProductionScreen,
  'producto-form': ProductoTerminadoFormScreen,
  formula: FormulaScreen,
  'registrar-produccion': RegistrarProduccionScreen,
  'detalle-orden': DetalleOrdenScreen,
  'mermas-produccion': MermasProduccionScreen,
  seguimiento: SeguimientoScreen,
  ventas: SalesScreen,
  usuarios: UsersScreen,
  'usuario-form': UsuarioFormScreen,
  'lista-clientes': ListaClientesScreen,
  // Ventas / POS
  'login-pos': LoginPOSScreen,
  pos: POSScreen,
  'pos-checkout': POSCheckoutScreen,
  pedidos: PedidosScreen,
  'detalle-pedido': DetallePedidoScreen,
  recibo: ReciboScreen,
  pagos: PagosScreen,
  envios: EnviosScreen,
  perfil: ProfileScreen,
  // Maestros (Catálogos base) - Lista (wrappers resuelven config por ruta)
  categorias: MaestroListWrapper,
  aromas: MaestroListWrapper,
  presentaciones: MaestroListWrapper,
  colores: MaestroListWrapper,
  // Maestros - Formulario (crear/editar)
  'categorias-form': MaestroFormWrapper,
  'aromas-form': MaestroFormWrapper,
  'presentaciones-form': MaestroFormWrapper,
  'colores-form': MaestroFormWrapper,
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
  const raices = [
    "dashboard",
    "inventario",
    "compras",
    "produccion",
    "ventas",
    "usuarios",
    "perfil",
    "categorias",
    "aromas",
    "presentaciones",
    "colores",
    "movimientos",
    "mermas",
    "registrar-compra",
    "registrar-produccion",
    "producto-form",
    "formula",
    "login-pos",
    "pos",
    "pedidos",
    "pagos",
    "envios",
    "lista-clientes",
  ];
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
