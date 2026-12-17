// src/features/fabril/production/screens/ProductionScreen.tsx
// =====================================================================
// PANTALLA PRODUCCION — Ordenes de produccion + productos terminados.
// Permite navegar a editar producto (precio) y a fórmula/registro.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { colores } from "@/theme/colors";
import { ScreenVariants } from "@/layout/Screen";
import { listarOrdenesProduccion, listarProductosTerminados } from "@/features/fabril";
import type { OrdenProduccion } from "@/types";
import type { ProductoTerminado } from "@/types";
import { useNavegacion } from "@/navigation/ContextoNavegacion";

export function ProductionScreen() {
  const { navegar } = useNavegacion();
  const [ordenes, setOrdenes] = useState<OrdenProduccion[]>([]);
  const [productos, setProductos] = useState<ProductoTerminado[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([listarOrdenesProduccion(), listarProductosTerminados()])
      .then(([o, p]) => { setOrdenes(o); setProductos(p); })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <ActivityIndicator size="large" style={styles.centrado} color={colores.verde.sabio} />;

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={styles.lista}
        data={ordenes}
        keyExtractor={(o) => String(o.id_orden)}
        ListHeaderComponent={
          <>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.titulo}>Producción</Text>
                <Text style={styles.subtitulo}>Órdenes y productos terminados (toca un producto para editar precio)</Text>
              </View>
              <Pressable style={styles.btn} onPress={() => navegar("registrar-produccion")}><Text style={styles.btnText}>+ Registrar</Text></Pressable>
            </View>
            <Text style={styles.seccion}>Órdenes de producción</Text>
          </>
        }
        ListEmptyComponent={<Text style={styles.vacio}>No hay órdenes registradas</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.fila} onPress={() => navegar("detalle-orden", { ordenId: item.id_orden })}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nombre}>Orden #{item.numero_orden}</Text>
              <Text style={styles.detalle}>Inicio: {item.fecha_inicio || "—"} — Cantidad: {item.cantidad_producir}</Text>
            </View>
            <View style={styles.badge}><Text style={styles.badgeTexto}>{item.estado}</Text></View>
          </Pressable>
        )}
        ListFooterComponent={
          <>
            <View style={styles.footerHeader}>
              <Text style={styles.seccion}>Productos terminados ({productos.length})</Text>
              <Pressable onPress={() => navegar("producto-form")}><Text style={styles.link}>+ Nuevo</Text></Pressable>
            </View>
            {productos.map((p) => (
              <Pressable key={p.id_producto} style={styles.fila} onPress={() => navegar("producto-form", { item: p, modo: "editar" })}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{p.nombre}</Text>
                  <Text style={styles.detalle}>Código: {p.codigo_producto || "—"} · Stock: {p.stock_disponible} · Min: {p.stock_minimo}</Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 8 }}>
                  <Text style={styles.total}>${Number(p.precio_venta).toFixed(2)}</Text>
                  <Text style={styles.editar}>Editar precio</Text>
                  <Pressable onPress={(e) => { e.stopPropagation(); navegar("formula", { productoId: p.id_producto, productoNombre: p.nombre }); }} style={styles.formulaBtn} activeOpacity={0.7}>
                    <Text style={styles.formulaBtnText}>Fórmula</Text>
                  </Pressable>
                </View>
              </Pressable>
            ))}
            <View style={styles.noteBox}>
              <Text style={styles.noteTitle}>Fórmula (qué es)</Text>
              <Text style={styles.noteText}>La fórmula define los insumos y cantidades por unidad de producto. Se usa al registrar producción para descontar stock automáticamente. Entra a “Fórmulas” desde el submenú Producción.</Text>
            </View>
          </>
        }
      />
    </ScreenVariants.dashboard>
  );
}

const styles = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 28 }, centrado: { flex: 1, justifyContent: "center" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8 },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro }, subtitulo: { fontSize: 12, color: colores.texto.atenuado, marginTop: 2 },
  btn: { backgroundColor: "#43524E", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  seccion: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginTop: 14, marginBottom: 10 },
  footerHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  link: { color: "#43524E", fontWeight: "700", fontSize: 12 },
  fila: { flexDirection: "row", alignItems: "center", backgroundColor: colores.fondo.blanco, padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: colores.borde },
  nombre: { fontSize: 15, fontWeight: "600", color: colores.texto.oscuro },
  detalle: { fontSize: 12, color: colores.texto.atenuado, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colores.verde.menta },
  badgeTexto: { fontSize: 11, fontWeight: "700", color: colores.verde.sabio },
  total: { fontSize: 15, fontWeight: "700", color: colores.verde.sabio },
  editar: { fontSize: 11, color: "#43524E", marginTop: 2, fontWeight: "600" },
  formulaBtn: { backgroundColor: "#E8F5E9", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: "#43A047" },
  formulaBtnText: { fontSize: 11, fontWeight: "700", color: "#2E7D32" },
  vacio: { textAlign: "center", color: colores.texto.atenuado, marginTop: 20 },
  noteBox: { marginTop: 14, padding: 12, backgroundColor: "#F3F2EF", borderRadius: 10, borderWidth: 1, borderColor: "#E8E4DC" },
  noteTitle: { fontSize: 13, fontWeight: "700", color: "#181A18", marginBottom: 4 },
  noteText: { fontSize: 12, color: "#6B6E6B", lineHeight: 18 },
});