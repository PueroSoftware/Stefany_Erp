// src/features/cart/screens/CheckoutScreen.tsx
// =====================================================================
// PANTALLA CHECKOUT — Dirección, método de pago, resumen, crear pedido.
// Usa ScreenVariants.content + checkoutCompleto API + useCarritoStore.
// Principio Single Responsibility: SOLO UI checkout + orquestación flujo.
// Delega HTTP a checkout.api.ts, estado carrito a useCarritoStore.
// =====================================================================

import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from "react-native";
import { useAuth } from "../../../features/auth";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { useCarritoItems, useCarritoTotalPrecio, useCarritoActions } from "../store/cart.store";
import { checkoutCompleto, type CheckoutPayload } from "../api/checkout.api";

export function CheckoutScreen() {
  const { usuario } = useAuth();
  const { navegar } = useNavegacion();
  const items = useCarritoItems();
  const totalPrecio = useCarritoTotalPrecio();
  const { vaciar } = useCarritoActions();
  const [loading, setLoading] = useState(false);
  const [metodoPago, setMetodoPago] = useState<"efectivo" | "transferencia" | "tarjeta">("efectivo");

  if (items.length === 0) {
    return (
      <ScreenVariants.content backgroundColor="crema">
        <View style={styles.vacioContenedor}>
          <Text style={styles.titulo}>Carrito vacío</Text>
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={() => navegar("catalogo")}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Volver al catálogo</Text>
          </TouchableOpacity>
        </View>
      </ScreenVariants.content>
    );
  }

  const handlePagar = async () => {
    setLoading(true);
    try {
      const direccion = `${usuario?.direccion ?? ""}, ${usuario?.ciudad ?? ""}`.trim() || "Sin dirección";

      const payload: CheckoutPayload = {
        metodo_pago: metodoPago,
        direccion_envio: direccion,
        contacto_envio: direccion,
        observaciones: "",
      };

      const pedido = await checkoutCompleto(payload, items);
      vaciar();
      navegar("confirmacion", { numero_pedido: pedido.numero_pedido });
    } catch (e: any) {
      const msg = e.response?.data?.detail || e.message || "No se pudo crear el pedido";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenVariants.content backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Checkout</Text>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Dirección de envío</Text>
          <Text style={styles.direccion}>{usuario?.direccion ?? "Sin dirección"}</Text>
          <Text style={styles.direccion}>{usuario?.ciudad ?? ""}</Text>
        </View>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Método de pago</Text>
          {(["efectivo", "transferencia", "tarjeta"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.metodo, metodoPago === m && styles.metodoActivo]}
              onPress={() => setMetodoPago(m)}
            >
              <Text style={[styles.metodoTexto, metodoPago === m && styles.metodoTextoActivo]}>{m.charAt(0).toUpperCase() + m.slice(1)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Resumen</Text>
          {items.map((it) => (
            <View key={`${it.id_producto}|${it.aromas_seleccionados.join(",")}`} style={styles.itemResumen}>
              <Text style={styles.itemNombre}>{it.nombre} x{it.cantidad}</Text>
              <Text style={styles.itemPrecio}>${(Number(it.precio_venta) * it.cantidad).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.total}>
          <Text style={styles.totalLabel}>Total a pagar</Text>
          <Text style={styles.totalValor}>${totalPrecio().toFixed(2)}</Text>
        </View>

        <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handlePagar} disabled={loading}>
          {loading ? <ActivityIndicator size="large" color={colores.texto.claro} /> : (
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Pagar ${totalPrecio().toFixed(2)}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  vacioContenedor: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  scroll: { padding: 16, paddingBottom: 40 },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 20 },
  seccion: { marginBottom: 20, backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16 },
  seccionTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 12 },
  direccion: { fontSize: 14, color: colores.texto.oscuro, lineHeight: 20 },
  metodo: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colores.borde, marginBottom: 8 },
  metodoActivo: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  metodoTexto: { fontSize: 15, color: colores.texto.oscuro },
  metodoTextoActivo: { color: colores.verde.sabio, fontWeight: "700" },
  itemResumen: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  itemNombre: { fontSize: 14, color: colores.texto.oscuro },
  itemPrecio: { fontSize: 14, fontWeight: "600", color: colores.texto.oscuro },
  total: { flexDirection: "row", justifyContent: "space-between", paddingTop: 12, borderTopWidth: 1, borderTopColor: colores.borde, marginTop: 8 },
  totalLabel: { fontSize: 18, fontWeight: "600", color: colores.texto.oscuro },
  totalValor: { fontSize: 22, fontWeight: "700", color: colores.verde.sabio },
  boton: { padding: 16, borderRadius: 10, alignItems: "center", marginTop: 16 },
});