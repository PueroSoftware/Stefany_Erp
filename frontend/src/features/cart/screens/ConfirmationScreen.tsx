// src/features/cart/screens/ConfirmationScreen.tsx
// =====================================================================
// PANTALLA CONFIRMACIÓN — Muestra numero_pedido y resumen desde backend.
// Usa ScreenVariants.content + GET /ventas/pedidos/?numero_pedido=.
// Principio Single Responsibility: SOLO UI confirmación + fetch pedido.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { api } from "../../../shared/api/client";
import { colores } from "../../../tema/colores";
import { estiloBoton } from "../../../tema/tipografia";
import { Screen, ScreenVariants } from "../../../shared/layout";

interface PedidoDetalle {
  id_pedido: number;
  numero_pedido: string;
  fecha_pedido: string;
  estado: string;
  metodo_pago: string;
  estado_pago: string;
  subtotal: string;
  descuento: string;
  iva: string;
  envio: string;
  total: string;
  contacto_envio: string;
  items: Array<{
    id_producto: number;
    nombre: string;
    cantidad: number;
    precio_unitario: string;
    aromas_seleccionados: number[];
  }>;
}

export function ConfirmationScreen() {
  const { parametros, reemplazar } = useNavegacion();
  const [pedido, setPedido] = useState<PedidoDetalle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const numero = parametros.numero_pedido as string | undefined;
    if (!numero) { setLoading(false); return; }
    api.get(`/ventas/pedidos/?numero_pedido=${numero}`)
      .then(({ data }) => {
        if (data.results?.length) setPedido(data.results[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [parametros.numero_pedido]);

  const formatearFecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  if (loading) return <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />;

  return (
    <ScreenVariants.content backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.titulo, { color: colores.verde.sabio }]}>✅ Pedido confirmado</Text>
          <Text style={styles.subtitulo}>Gracias por tu compra</Text>
        </View>

        {pedido && (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Número de pedido</Text>
              <Text style={styles.valor}>{pedido.numero_pedido}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Fecha</Text>
              <Text style={styles.valor}>{formatearFecha(pedido.fecha_pedido)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Estado</Text>
              <Text style={[styles.valor, { backgroundColor: colorEstado(pedido.estado) }]}>{pedido.estado}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Pago</Text>
              <Text style={styles.valor}>{pedido.metodo_pago} · {pedido.estado_pago}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Envío a</Text>
              <Text style={styles.valor}>{pedido.contacto_envio}</Text>
            </View>
          </View>
        )}

        {pedido && (
          <View style={styles.card}>
            <Text style={styles.seccionTitulo}>Productos</Text>
            {pedido.items.map((it) => (
              <View key={it.id_producto} style={styles.item}>
                <Text style={styles.itemNombre}>{it.nombre} x{it.cantidad}</Text>
                <Text style={styles.itemPrecio}>${(Number(it.precio_unitario) * it.cantidad).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}

        {pedido && (
          <View style={styles.card}>
            <View style={styles.rowTotal}>
              <Text style={styles.label}>Subtotal</Text>
              <Text style={styles.valor}>${Number(pedido.subtotal).toFixed(2)}</Text>
            </View>
            <View style={styles.rowTotal}>
              <Text style={styles.label}>Descuento</Text>
              <Text style={styles.valor}>-${Number(pedido.descuento).toFixed(2)}</Text>
            </View>
            <View style={styles.rowTotal}>
              <Text style={styles.label}>IVA</Text>
              <Text style={styles.valor}>+${Number(pedido.iva).toFixed(2)}</Text>
            </View>
            <View style={styles.rowTotal}>
              <Text style={styles.label}>Envío</Text>
              <Text style={styles.valor}>+${Number(pedido.envio).toFixed(2)}</Text>
            </View>
            <View style={styles.rowTotal}>
              <Text style={styles.label}>Total</Text>
              <Text style={[styles.valor, styles.totalGrande]}>${Number(pedido.total).toFixed(2)}</Text>
            </View>
          </View>
        )}

        <View style={styles.acciones}>
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={() => reemplazar("catalogo")}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Seguir comprando</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.fondo.blanco, borderWidth: 1, borderColor: colores.borde }]} onPress={() => reemplazar("historial")}>
            <Text style={[estiloBoton, { color: colores.texto.oscuro }]}>Ver mi historial</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const colorEstado = (estado: string) => {
  switch (estado) {
    case "entregado": return colores.verde.sabio;
    case "enviado": return colores.acento.floral;
    case "confirmado": case "en_proceso": return colores.acento.miel;
    case "cancelado": return "#C62828";
    default: return colores.texto.atenuado;
  }
};

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  scroll: { padding: 16, paddingBottom: 40 },
  header: { alignItems: "center", marginBottom: 24 },
  titulo: { fontSize: 28, fontWeight: "700", marginBottom: 8 },
  subtitulo: { fontSize: 16, color: colores.texto.atenuado },
  card: { backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16, marginBottom: 16 },
  seccionTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colores.borde },
  rowTotal: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  label: { fontSize: 14, color: colores.texto.atenuado },
  valor: { fontSize: 14, fontWeight: "600", color: colores.texto.oscuro },
  totalGrande: { fontSize: 20, fontWeight: "700", color: colores.verde.sabio },
  item: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colores.borde },
  itemNombre: { fontSize: 14, color: colores.texto.oscuro },
  itemPrecio: { fontSize: 14, fontWeight: "600", color: colores.texto.oscuro },
  acciones: { flexDirection: "row", gap: 12, marginTop: 24 },
  boton: { flex: 1, padding: 16, borderRadius: 10, alignItems: "center" },
});