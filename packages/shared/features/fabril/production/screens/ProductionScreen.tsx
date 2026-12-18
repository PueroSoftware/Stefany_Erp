// src/features/fabril/production/screens/ProductionScreen.tsx
// =====================================================================
// PANTALLA PRODUCCION — Ordenes de produccion + productos terminados.
// Permite navegar a editar producto (precio) y a fórmula/registro.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Pressable, TextInput } from "react-native";
import { colores } from "@/theme/colors";
import { ScreenVariants } from "@/layout/Screen";
import { listarOrdenesProduccion, listarProductosTerminados, actualizarPrecioProducto } from "@/features/fabril/api/fabril.api";
import type { OrdenProduccion } from "@/types";
import type { ProductoTerminado } from "@/types";
import { useNavegacion } from "@/navigation/ContextoNavegacion";
import { formatPEN, precioConIGV } from "@/utils/currency";

export function ProductionScreen() {
  const { navegar } = useNavegacion();
  const [ordenes, setOrdenes] = useState<OrdenProduccion[]>([]);
  const [productos, setProductos] = useState<ProductoTerminado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [precioEditando, setPrecioEditando] = useState<{ id: number; valor: string } | null>(null);

  useEffect(() => {
    Promise.all([listarOrdenesProduccion(), listarProductosTerminados()])
      .then(([o, p]) => { setOrdenes(o); setProductos(p); })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const actualizarPrecio = async (id_producto: number, nuevoPrecio: number) => {
    try {
      await actualizarPrecioProducto(id_producto, nuevoPrecio);
      setProductos(prev => prev.map(p =>
        p.id_producto === id_producto ? { ...p, precio_venta: String(nuevoPrecio) } : p
      ));
    } catch (e) {
      console.error("Error actualizando precio:", e);
    }
  };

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
            {productos.map((p) => {
              const editando = precioEditando?.id === p.id_producto;
              return (
                <Pressable key={p.id_producto} style={styles.fila} onPress={() => navegar("producto-form", { item: p, modo: "editar" })}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nombre}>{p.nombre}</Text>
                    <Text style={styles.detalle}>Código: {p.codigo_producto || "—"} · Stock: {p.stock_disponible} · Min: {p.stock_minimo}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 8 }}>
                    {editando ? (
                      <TextInput
                        style={styles.precioInput}
                        value={precioEditando?.valor || ""}
                        onChangeText={v => setPrecioEditando({ id: p.id_producto, valor: v })}
                        onBlur={() => {
                          const nuevo = parseFloat(precioEditando?.valor || "0");
                          if (!isNaN(nuevo) && nuevo >= 0) {
                            actualizarPrecio(p.id_producto, nuevo);
                          }
                          setPrecioEditando(null);
                        }}
                        keyboardType="numeric"
                        autoFocus
                      />
                    ) : (
                      <Text style={styles.total}>{formatPEN(precioConIGV(Number(p.precio_venta)))}</Text>
                    )}
                    <Pressable onPress={() => setPrecioEditando({ id: p.id_producto, valor: String(p.precio_venta) })} activeOpacity={0.7}>
                      <Text style={styles.editar}>Editar precio</Text>
                    </Pressable>
                    <Pressable onPress={(e) => { e.stopPropagation(); navegar("formula", { productoId: p.id_producto, productoNombre: p.nombre }); }} style={styles.formulaBtn} activeOpacity={0.7}>
                      <Text style={styles.formulaBtnText}>Fórmula</Text>
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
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
  precioInput: { borderWidth: 1, borderColor: colores.borde, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, color: colores.texto.oscuro, width: 90, textAlign: "right" },
  editar: { fontSize: 11, color: "#43524E", marginTop: 2, fontWeight: "600" },
  formulaBtn: { backgroundColor: "#E8F5E9", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: "#43A047" },
  formulaBtnText: { fontSize: 11, fontWeight: "700", color: "#2E7D32" },
  vacio: { textAlign: "center", color: colores.texto.atenuado, marginTop: 20 },
  noteBox: { marginTop: 14, padding: 12, backgroundColor: "#F3F2EF", borderRadius: 10, borderWidth: 1, borderColor: "#E8E4DC" },
  noteTitle: { fontSize: 13, fontWeight: "700", color: "#181A18", marginBottom: 4 },
  noteText: { fontSize: 12, color: "#6B6E6B", lineHeight: 18 },
});