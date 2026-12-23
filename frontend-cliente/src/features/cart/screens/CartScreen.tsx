// src/features/cart/screens/CartScreen.tsx
// =====================================================================
// PANTALLA CARRITO — Lista de items con controles +/−/🗑, resumen, checkout.
// Usa ScreenVariants.content (maxWidth 1100 centrado) + useCarritoStore.
// Principio Single Responsibility: SOLO UI de carrito + bindings a store.
// Delega estado a useCarritoStore (Zustand), navegación a useNavegacion.
// =====================================================================

import React from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { useAuth } from "../../auth";
import { estiloBoton } from "@stefany/shared";
import { colores } from "@stefany/shared";
import { Screen, ScreenVariants } from "@stefany/shared";
import { useCarritoItems, useCarritoTotalItems, useCarritoTotalPrecio, useCarritoActions } from "../store/cart.store";

export function CartScreen() {
  const { navegar } = useNavegacion();
  const { isAuthenticated } = useAuth();
  const items = useCarritoItems();
  const totalItems = useCarritoTotalItems();
  const totalPrecio = useCarritoTotalPrecio();
  const { actualizarCantidad, quitarItem, vaciar } = useCarritoActions();

  const renderItem = ({ item }: { item: ItemCarrito }) => (
    <View style={styles.fila}>
      <View style={styles.info}>
        <Text style={styles.nombre}>{item.nombre}</Text>
        <Text style={styles.detalle}>{item.cantidad} uds · ${Number(item.precio_venta).toFixed(2)} c/u</Text>
        {item.peso && <Text style={styles.peso}>{item.peso}</Text>}
        <Text style={styles.aromas}>{item.aromas_seleccionados.length} aromas seleccionados</Text>
      </View>
      <View style={styles.controles}>
        <TouchableOpacity style={styles.btnCircle} onPress={() => actualizarCantidad(item.id_producto, item.aromas_seleccionados, item.cantidad - 1)}>
          <Text style={styles.btnCircleText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.cantidad}>{item.cantidad}</Text>
        <TouchableOpacity style={styles.btnCircle} onPress={() => actualizarCantidad(item.id_producto, item.aromas_seleccionados, item.cantidad + 1)}>
          <Text style={styles.btnCircleText}>+</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnTrash} onPress={() => quitarItem(item.id_producto, item.aromas_seleccionados)}>
          <Text style={styles.trashIcon}>🗑</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (items.length === 0) {
    return (
      <ScreenVariants.content backgroundColor="crema">
        <View style={styles.vacioContenedor}>
          <Text style={styles.vacioIcon}>🛒</Text>
          <Text style={styles.vacioTexto}>Tu carrito está vacío</Text>
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={() => navegar("catalogo")}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Ir al catálogo</Text>
          </TouchableOpacity>
        </View>
      </ScreenVariants.content>
    );
  }

  return (
    <ScreenVariants.content backgroundColor="crema">
      <Text style={styles.titulo}>Carrito <Text style={{ fontWeight: "400", fontSize: 16, color: colores.texto.atenuado }}>({totalItems()})</Text></Text>
      <FlatList
        data={items}
        keyExtractor={(item) => `${item.id_producto}|${item.aromas_seleccionados.sort().join(",")}`}
        renderItem={renderItem}
        contentContainerStyle={styles.lista}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
      />
      <View style={styles.resumen}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValor}>${totalPrecio().toFixed(2)}</Text>
      </View>
      <TouchableOpacity
        style={[styles.boton, { backgroundColor: colores.verde.sabio }]}
        onPress={() => (isAuthenticated ? navegar("checkout") : navegar("login", { redirect: "checkout" }))}
      >
        <Text style={[estiloBoton, { color: colores.texto.claro }]}>Continuar al pago</Text>
      </TouchableOpacity>
    </ScreenVariants.content>
  );
}

// Tipo local para renderItem (evita import circular con types)
interface ItemCarrito {
  id_producto: number;
  codigo_producto: string;
  nombre: string;
  precio_venta: string;
  cantidad: number;
  aromas_seleccionados: number[];
  peso: string | null;
}

const styles = StyleSheet.create({
  vacioContenedor: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  vacioIcon: { fontSize: 48 },
  vacioTexto: { color: colores.texto.atenuado, marginTop: 8 },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 16 },
  lista: { paddingBottom: 100 },
  separador: { height: 1, backgroundColor: colores.borde, marginVertical: 8 },
  fila: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 },
  info: { flex: 1 },
  nombre: { fontSize: 15, fontWeight: "600", color: colores.texto.oscuro },
  detalle: { fontSize: 12, color: colores.texto.atenuado },
  peso: { fontSize: 11, color: colores.acento.floral, fontWeight: "600" },
  aromas: { fontSize: 11, color: colores.texto.atenuado, marginTop: 2 },
  controles: { flexDirection: "row", alignItems: "center", gap: 8 },
  btnCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: colores.verde.menta, justifyContent: "center", alignItems: "center" },
  btnCircleText: { fontSize: 18, fontWeight: "700", color: colores.texto.claro },
  cantidad: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, minWidth: 28, textAlign: "center" },
  btnTrash: { padding: 4 },
  trashIcon: { fontSize: 18 },
  resumen: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 16, borderTopWidth: 1, borderTopColor: colores.borde, marginTop: 8 },
  totalLabel: { fontSize: 18, fontWeight: "600", color: colores.texto.oscuro },
  totalValor: { fontSize: 22, fontWeight: "700", color: colores.verde.sabio },
  boton: { padding: 16, borderRadius: 10, alignItems: "center", marginTop: 8 },
});