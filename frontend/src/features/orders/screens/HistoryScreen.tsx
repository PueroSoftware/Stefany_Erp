// src/features/orders/screens/HistoryScreen.tsx
// =====================================================================
// PANTALLA HISTORIAL — Lista paginada de pedidos del usuario autenticado.
// Usa ScreenVariants.content + obtenerHistorial API.
// Principio Single Responsibility: SOLO UI historial + fetch paginado.
// Delega HTTP a orders.api.ts, auth a useAuth, navegación a useNavegacion.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from "react-native";
import { useAuth } from "../../../features/auth";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { obtenerHistorial, type PedidoHistorial, type PedidosResponse } from "../api/orders.api";

export function HistoryScreen() {
  const { usuario } = useAuth();
  const { navegar } = useNavegacion();
  const [pedidos, setPedidos] = useState<PedidoHistorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchPedidos = async (pageNum: number = 1, append: boolean = false) => {
    try {
      const data = await obtenerHistorial(pageNum);
      if (append) setPedidos((prev) => [...prev, ...data.results]);
      else setPedidos(data.results);
      setHasMore(!!data.next);
    } catch {
      Alert.alert("Error", "No se pudo cargar el historial");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPedidos(1, false); }, []);

  const renderItem = ({ item }: { item: PedidoHistorial }) => (
    <TouchableOpacity style={styles.card} onPress={() => Alert.alert(item.numero_pedido, `Total: $${item.total}\nEstado: ${item.estado}\nPago: ${item.estado_pago}`)}>
      <View style={styles.header}>
        <Text style={styles.numero}>{item.numero_pedido}</Text>
        <Text style={[styles.estado, { backgroundColor: colorEstado(item.estado) }]}>{item.estado}</Text>
      </View>
      <Text style={styles.fecha}>{formatearFecha(item.fecha_pedido)}</Text>
      <View style={styles.footer}>
        <Text style={styles.total}>${Number(item.total).toFixed(2)}</Text>
        <Text style={styles.metodo}>{item.metodo_pago}</Text>
      </View>
    </TouchableOpacity>
  );

  const colorEstado = (estado: string) => {
    switch (estado) {
      case "entregado": return colores.verde.sabio;
      case "enviado": return colores.acento.floral;
      case "confirmado": case "en_proceso": return colores.acento.miel;
      case "cancelado": return "#C62828";
      default: return colores.texto.atenuado;
    }
  };

  const formatearFecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  if (loading && pedidos.length === 0) {
    return <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />;
  }

  return (
    <ScreenVariants.content backgroundColor="crema">
      <Text style={styles.titulo}>Historial de pedidos</Text>
      {pedidos.length === 0 && !loading ? (
        <View style={styles.vacio}>
          <Text style={{ fontSize: 48 }}>📦</Text>
          <Text style={{ color: colores.texto.atenuado, marginTop: 8 }}>No tienes pedidos aún</Text>
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio, marginTop: 16 }]} onPress={() => navegar("catalogo")}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>Ir al catálogo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={pedidos}
          keyExtractor={(item) => String(item.id_pedido)}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          onEndReached={() => { if (hasMore && !loading) { setPage((p) => p + 1); fetchPedidos(page + 1, true); } }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loading && hasMore ? <ActivityIndicator size="small" color={colores.verde.sabio} style={{ padding: 16 }} /> : null}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
        />
      )}
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 16 },
  vacio: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  lista: { paddingBottom: 40 },
  separador: { height: 8 },
  card: { backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  numero: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro },
  estado: { fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, color: colores.texto.claro },
  fecha: { fontSize: 12, color: colores.texto.atenuado, marginBottom: 8 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 8 },
  total: { fontSize: 16, fontWeight: "700", color: colores.verde.sabio },
  metodo: { fontSize: 12, color: colores.texto.atenuado, textTransform: "capitalize" },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", minWidth: 200 },
});