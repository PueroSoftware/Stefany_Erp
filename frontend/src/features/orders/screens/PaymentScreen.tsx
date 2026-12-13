// src/features/orders/screens/PaymentScreen.tsx
// =====================================================================
// PANTALLA PAGO — Declaración de pago (transferencia/efectivo/tarjeta).
// Usa ScreenVariants.content + declararPago API.
// Principio Single Responsibility: SOLO UI pago + validación + llamada API.
// Delega HTTP a orders.api.ts, navegación a useNavegacion.
// =====================================================================

import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView, ActivityIndicator } from "react-native";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { declararPago, extraerIdPedido, type PagoPayload } from "../api/orders.api";

export function PaymentScreen() {
  const { parametros, reemplazar } = useNavegacion();
  const numero = parametros.numero_pedido as string;
  const total = parametros.total as string;
  const id_pedido = extraerIdPedido(numero);

  const [metodo, setMetodo] = useState<"efectivo" | "transferencia" | "tarjeta">("transferencia");
  const [referencia, setReferencia] = useState("");
  const [comprobante, setComprobante] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePagar = async () => {
    if (metodo === "transferencia" && !referencia) {
      Alert.alert("Falta referencia", "Ingresa la referencia de la transferencia");
      return;
    }
    if (metodo === "tarjeta" && !comprobante) {
      Alert.alert("Falta comprobante", "Ingresa los últimos 4 dígitos o ID de transacción");
      return;
    }
    setLoading(true);
    try {
      const payload: PagoPayload = {
        id_pedido,
        metodo_pago: metodo,
        referencia,
        monto: total,
        comprobante_url: comprobante,
        observaciones: "",
      };
      await declararPago(payload);
      Alert.alert("Pago declarado", "Tu pago quedó en estado 'pendiente'. El equipo lo verificará y confirmará.");
      reemplazar("confirmacion", { numero_pedido: numero });
    } catch (e: any) {
      Alert.alert("Error", e.response?.data?.detail || e.message || "No se pudo registrar el pago");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenVariants.content backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Pago</Text>
        <Text style={styles.subtitulo}>Pedido <Text style={{ fontWeight: "700", color: colores.verde.sabio }}>{numero}</Text></Text>
        <Text style={styles.subtotal}>Total: <Text style={{ fontWeight: "700", color: colores.verde.sabio }}>${Number(total).toFixed(2)}</Text></Text>

        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Método de pago</Text>
          {(["transferencia", "efectivo", "tarjeta"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.metodo, metodo === m && styles.metodoActivo]}
              onPress={() => setMetodo(m)}
            >
              <Text style={[styles.metodoTexto, metodo === m && styles.metodoTextoActivo]}>{m.charAt(0).toUpperCase() + m.slice(1)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {metodo === "transferencia" && (
          <View style={styles.seccion}>
            <Text style={styles.label}>Referencia de transferencia</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: TRX123456789"
              value={referencia}
              onChangeText={setReferencia}
              autoCapitalize="none"
              autoComplete="off"
            />
          </View>
        )}

        {metodo === "tarjeta" && (
          <View style={styles.seccion}>
            <Text style={styles.label}>Comprobante / Últimos 4 dígitos</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 1234 o ID transacción"
              value={comprobante}
              onChangeText={setComprobante}
              autoComplete="off"
            />
          </View>
        )}

        {metodo === "efectivo" && (
          <View style={styles.seccion}>
            <Text style={styles.efectivoNota}>Pagarás al recibir el pedido (contraentrega).</Text>
          </View>
        )}

        <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handlePagar} disabled={loading}>
          {loading ? <ActivityIndicator size="large" color={colores.texto.claro} /> : (
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Confirmar pago de ${Number(total).toFixed(2)}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  titulo: { fontSize: 24, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 4 },
  subtitulo: { fontSize: 15, color: colores.texto.atenuado, marginBottom: 4 },
  subtotal: { fontSize: 18, fontWeight: "600", color: colores.texto.oscuro, marginBottom: 20 },
  seccion: { marginBottom: 20, backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16 },
  seccionTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 12 },
  metodo: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colores.borde, marginBottom: 8 },
  metodoActivo: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  metodoTexto: { fontSize: 15, color: colores.texto.oscuro },
  metodoTextoActivo: { color: colores.verde.sabio, fontWeight: "700" },
  label: { fontSize: 14, color: colores.texto.oscuro, marginBottom: 6 },
  input: { backgroundColor: colores.fondo.crema, borderColor: colores.borde, borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14 },
  efectivoNota: { fontSize: 14, color: colores.texto.atenuado, fontStyle: "italic" },
  boton: { padding: 16, borderRadius: 10, alignItems: "center", marginTop: 8 },
});