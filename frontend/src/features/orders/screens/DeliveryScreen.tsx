// src/features/orders/screens/DeliveryScreen.tsx
// =====================================================================
// PANTALLA ENTREGA — Tracking, fechas, estado, dirección del envío.
// Usa ScreenVariants.content + obtenerEnvioPorPedido API.
// Principio Single Responsibility: SOLO UI entrega + fetch envío.
// Delega HTTP a orders.api.ts, navegación a useNavegacion.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { obtenerEnvioPorPedido, extraerIdPedido, type Envio } from "../api/orders.api";

export function DeliveryScreen() {
  const { parametros, reemplazar } = useNavegacion();
  const numero = parametros.numero_pedido as string;
  const id_pedido = extraerIdPedido(numero);
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      const data = await obtenerEnvioPorPedido(id_pedido);
      setEnvio(data);
      setLoading(false);
    };
    cargar();
  }, [id_pedido]);

  const formatearFecha = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

  if (loading) return <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />;

  return (
    <ScreenVariants.content backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Entrega</Text>
        <Text style={styles.subtitulo}>Pedido <Text style={{ fontWeight: "700", color: colores.verde.sabio }}>{numero}</Text></Text>

        {envio ? (
          <>
            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>Estado del envío</Text>
              <View style={styles.estadoRow}>
                <Text style={[styles.estadoBadge, { backgroundColor: colorEstado(envio.estado) }]}>{envio.estado}</Text>
                {envio.tracking_number && (
                  <Text style={styles.tracking}>Tracking: {envio.tracking_number}</Text>
                )}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>Dirección de entrega</Text>
              <Text style={styles.direccion}>{envio.direccion}</Text>
              <Text style={styles.direccion}>{envio.ciudad}</Text>
              <Text style={styles.direccion}>Tel: {envio.telefono_contacto}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.seccionTitulo}>Detalles de envío</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Tipo</Text>
                <Text style={styles.valor}>{envio.tipo_envio}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Costo</Text>
                <Text style={styles.valor}>${Number(envio.costo_envio).toFixed(2)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Fecha de envío</Text>
                <Text style={styles.valor}>{formatearFecha(envio.fecha_envio)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Entrega estimada</Text>
                <Text style={styles.valor}>{formatearFecha(envio.fecha_entrega_estimada)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Entrega real</Text>
                <Text style={styles.valor}>{formatearFecha(envio.fecha_entrega_real)}</Text>
              </View>
            </View>

            {envio.observaciones && (
              <View style={styles.card}>
                <Text style={styles.seccionTitulo}>Observaciones</Text>
                <Text style={styles.obs}>{envio.observaciones}</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.sinEnvio}>
            <Text style={{ fontSize: 48 }}>📦</Text>
            <Text style={{ color: colores.texto.atenuado, marginTop: 8 }}>No hay envío registrado aún</Text>
            <Text style={{ color: colores.texto.atenuado, fontSize: 12 }}>El equipo preparará tu pedido y asignará el envío</Text>
          </View>
        )}

        <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={() => reemplazar("historial")}>
          <Text style={[estiloBoton, { color: colores.texto.claro }]}>Volver al historial</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const colorEstado = (estado: string) => {
  switch (estado) {
    case "entregado": return "#6B8E5A";
    case "enviado": return "#E8A0BF";
    case "pendiente": return "#FDD750";
    case "cancelado": return "#C62828";
    case "devuelto": return "#8A5A44";
    default: return "#555555";
  }
};

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  titulo: { fontSize: 24, fontWeight: "700", color: "#1A1A1A", marginBottom: 4 },
  subtitulo: { fontSize: 15, color: "#555555", marginBottom: 16 },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 16 },
  seccionTitulo: { fontSize: 16, fontWeight: "700", color: "#1A1A1A", marginBottom: 12 },
  estadoRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  estadoBadge: { fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, color: "#FAF8F5" },
  tracking: { fontSize: 13, color: "#555555", fontFamily: "monospace" },
  direccion: { fontSize: 14, color: "#1A1A1A", lineHeight: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  label: { fontSize: 14, color: "#555555" },
  valor: { fontSize: 14, fontWeight: "600", color: "#1A1A1A" },
  obs: { fontSize: 14, color: "#1A1A1A", fontStyle: "italic" },
  sinEnvio: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  boton: { padding: 16, borderRadius: 10, alignItems: "center", marginTop: 24, backgroundColor: "#6B8E5A" },
});