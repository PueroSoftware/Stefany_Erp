// packages/shared/features/fabril/pos/screens/PagosScreen.tsx
// Gestión de pagos — Lista de pagos con filtros y acción confirmar.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarPagos, confirmarPago } from "../api/pos.api";
import { ESTADO_PAGO_CONFIG, type PagoUI } from "../types";

export const PagosScreen: React.FC = () => {
  const { volver } = useNavegacion();
  const [data, setData] = useState<PagoUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const result = await listarPagos();
      setData(result);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar pagos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

  const handleConfirmar = async (pago: PagoUI) => {
    try {
      await confirmarPago(pago.id_pago);
      fetchData();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al confirmar pago');
    }
  };

  const pagosFiltrados = data.filter(p =>
    String(p.id_pedido).includes(search) || p.metodo_pago.toLowerCase().includes(search.toLowerCase())
  );

  const columns = [
    { key: 'id_pago', header: 'Pago', flexBasis: 0.1 },
    { key: 'id_pedido', header: 'Pedido', flexBasis: 0.12 },
    { key: 'fecha_pago', header: 'Fecha', flexBasis: 0.16, render: (p: PagoUI) => p.fecha_pago?.split('T')[0] },
    { key: 'metodo_pago', header: 'Método', flexBasis: 0.16 },
    { key: 'monto', header: 'Monto', flexBasis: 0.14, render: (p: PagoUI) => `S/${Number(p.monto).toFixed(2)}` },
    { key: 'estado', header: 'Estado', flexBasis: 0.16, render: (p: PagoUI) => {
      const c = ESTADO_PAGO_CONFIG[p.estado as keyof typeof ESTADO_PAGO_CONFIG] || ESTADO_PAGO_CONFIG.pendiente;
      return <View style={[styles.badge, { backgroundColor: PALETA[c.badge] }]}><Text style={[styles.badgeText, { color: PALETA[c.badgeText] }]}>{c.label}</Text></View>;
    }},
    { key: 'acciones', header: 'Acción', flexBasis: 0.16, render: (p: PagoUI) => (
      p.estado === 'pendiente' ? (
        <TouchableOpacity onPress={() => handleConfirmar(p)} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Confirmar pago">
          <Ionicons name="checkmark-circle-outline" size={20} color={PALETA.greenText} />
        </TouchableOpacity>
      ) : null
    )},
  ];

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={BASE_STYLES.title}>Pagos</Text>
              <Text style={BASE_STYLES.subtitle}>Gestión y confirmación de pagos</Text>
            </View>
          </View>
          <View style={BASE_STYLES.badgeCount}>
            <Text style={BASE_STYLES.badgeCountText}>{data.length} pagos</Text>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <TextInput style={styles.searchInput} placeholder="Buscar por pedido o método..." value={search} onChangeText={setSearch} placeholderTextColor={PALETA.muted} />
          <Ionicons name="search" size={20} color={PALETA.muted} style={styles.searchIcon} />
        </View>

        {error && <View style={styles.errorBanner}><Text style={styles.errorText}>{error}</Text></View>}

        <InventarioTable data={pagosFiltrados} columns={columns} emptyMessage="No hay pagos registrados" loading={loading} refreshing={refreshing} onRefresh={handleRefresh} />
      </View>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  searchWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 12, paddingHorizontal: 12, height: 44, ...PALETA.shadowCard },
  searchInput: { flex: 1, fontSize: 14, color: PALETA.charcoal, paddingVertical: 0 },
  searchIcon: { marginLeft: 8 },
  errorBanner: { backgroundColor: PALETA.roseBg, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  actionBtn: { padding: 6, borderRadius: 8 },
});