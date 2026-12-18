// packages/shared/features/fabril/purchases/screens/PurchasesScreen.tsx
// =====================================================================
// PANTALLA COMPRAS — Lista de compras con factura, fecha, estado, total.
// Usa ScreenVariants.dashboard + purchases API + paleta KORA POS.
// Migrado de tema legacy a PALETA (consistencia con Dashboard/Maestros/Inventario).
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { ScreenVariants } from "@/layout/Screen";
import { listarCompras } from "../api/purchases.api";
import { useNavegacion } from "@/navigation";
import type { CompraUI } from "../types";

export function PurchasesScreen() {
  const { navegar, reemplazar } = useNavegacion();
  const [compras, setCompras] = useState<CompraUI[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    listarCompras()
      .then((res) => setCompras(res.results))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <ActivityIndicator size="large" style={styles.centrado} color={PALETA.slate} />;

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.titulo}>Insumos (Compras)</Text>
            <Text style={styles.subtitulo}>Registro de compras de materias primas a proveedores</Text>
          </View>
          <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => reemplazar('registrar-compra')} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>+ Registrar Compra</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          contentContainerStyle={styles.lista}
          data={compras}
          keyExtractor={(c) => String(c.id_compra)}
          ListEmptyComponent={<Text style={styles.vacio}>No hay compras registradas</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => navegar('detalle-compra', { compraId: item.id_compra })} activeOpacity={0.7}>
              <View style={styles.fila}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>Factura #{item.numero_factura}</Text>
                  <Text style={styles.detalle}>{item.fecha_compra?.split('T')[0]} — Estado: {item.estado}</Text>
                  <Text style={styles.proveedor}>{item.proveedor_nombre || `Proveedor ID: ${item.id_proveedor}`}</Text>
                </View>
                <Text style={styles.total}>S/${Number(item.total).toFixed(2)}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
    </ScreenVariants.dashboard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  titulo: { fontSize: 22, fontWeight: "700", color: PALETA.charcoal },
  subtitulo: { fontSize: 12, color: PALETA.muted, marginTop: 4 },
  lista: { paddingBottom: 40 },
  centrado: { flex: 1, justifyContent: "center" },
  fila: { flexDirection: "row", alignItems: "center", backgroundColor: PALETA.white, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: PALETA.creamBorder },
  nombre: { fontSize: 15, fontWeight: "600", color: PALETA.charcoal },
  detalle: { fontSize: 12, color: PALETA.muted, marginTop: 4 },
  proveedor: { fontSize: 11, color: PALETA.slate, marginTop: 2, fontStyle: 'italic' },
  total: { fontSize: 16, fontWeight: "700", color: PALETA.greenText },
  vacio: { textAlign: "center", color: PALETA.muted, marginTop: 40 },
});
