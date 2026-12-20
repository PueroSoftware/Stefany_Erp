// packages/shared/features/fabril/inventory/screens/MovimientosScreen.tsx
// Pantalla MOVIMIENTOS DE STOCK (historial).
// Filtros: insumo, producto, tipo, fecha. Tabla con badge tipo movimiento.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "../components/styles";
import { InventarioTable } from "../components/InventarioTable";
import { listarMovimientos } from "../api/inventory.api";
import { TIPO_MOVIMIENTO_CONFIG } from "../types";

export const MovimientosScreen: React.FC = () => {
  const { navegar, reemplazar, volver } = useNavegacion();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [filtros, setFiltros] = useState({
    id_insumo: '',
    id_producto: '',
    tipo_movimiento: '',
    fecha_desde: '',
    fecha_hasta: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchData = useCallback(async (pageNum = 1, isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const params: any = { ...filtros, page: pageNum, page_size: 50 };
      Object.keys(params).forEach(k => params[k] === '' && delete params[k]);
      const response = await listarMovimientos(params);
      setData(response.results);
      setTotalPages(Math.ceil(response.count / 50));
      setPage(pageNum);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar movimientos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filtros]);

  useEffect(() => { fetchData(1); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(1, true); };

  const handleFilterChange = (key: string, value: string) => {
    setFiltros(prev => ({ ...prev, [key]: value }));
    setTimeout(() => fetchData(1), 300);
  };

  const columns = [
    { key: 'fecha_movimiento', header: 'Fecha', flexBasis: 0.18, render: (item: any) => item.fecha_movimiento ? item.fecha_movimiento.split('T')[0] : '—' },
    { key: 'insumo_nombre', header: 'Insumo', flexBasis: 0.2 },
    { key: 'producto_nombre', header: 'Producto', flexBasis: 0.18 },
    { key: 'tipo_movimiento', header: 'Tipo', flexBasis: 0.12 },
    { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
    { key: 'stock_anterior', header: 'Stock Ant.', flexBasis: 0.1 },
    { key: 'stock_nuevo', header: 'Stock Nuevo', flexBasis: 0.12 },
  ];

  const tiposMovimiento = Object.entries(TIPO_MOVIMIENTO_CONFIG).map(([key, cfg]) => ({ key, ...cfg }));

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={BASE_STYLES.title}>Movimientos de Stock</Text>
              <Text style={BASE_STYLES.subtitle}>Historial de entradas, salidas y ajustes</Text>
            </View>
          </View>
        </View>

        <View style={styles.filtersCard}>
          <View style={styles.filterRow}>
            <TextInput
              style={styles.filterInput}
              placeholder="Insumo ID"
              value={filtros.id_insumo}
              onChangeText={v => handleFilterChange('id_insumo', v)}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.filterInput}
              placeholder="Producto ID"
              value={filtros.id_producto}
              onChangeText={v => handleFilterChange('id_producto', v)}
              keyboardType="numeric"
            />
            <View style={styles.filterSelect}>
              <TextInput
                style={styles.filterInput}
                placeholder="Tipo"
                value={filtros.tipo_movimiento}
                onChangeText={v => handleFilterChange('tipo_movimiento', v)}
              />
            </View>
          </View>
          <View style={styles.filterRow}>
            <TextInput
              style={styles.filterInput}
              placeholder="Desde (YYYY-MM-DD)"
              value={filtros.fecha_desde}
              onChangeText={v => handleFilterChange('fecha_desde', v)}
            />
            <TextInput
              style={styles.filterInput}
              placeholder="Hasta (YYYY-MM-DD)"
              value={filtros.fecha_hasta}
              onChangeText={v => handleFilterChange('fecha_hasta', v)}
            />
            <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => { setFiltros({ id_insumo: '', id_producto: '', tipo_movimiento: '', fecha_desde: '', fecha_hasta: '' }); fetchData(1); }} activeOpacity={0.8}>
              <Text style={BASE_STYLES.btnSecondaryText}>Limpiar</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.legend}>
            {tiposMovimiento.map(t => (
              <View key={t.key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: PALETA[t.badge] }]} />
                <Text style={[styles.legendText, { color: PALETA[t.badgeText] }]}>{t.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError('')} style={styles.errorClose}>
              <Ionicons name="close" size={18} color={PALETA.roseText} />
            </TouchableOpacity>
          </View>
        )}

        <InventarioTable
          data={data}
          columns={columns}
          emptyMessage="No hay movimientos registrados"
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />

        {totalPages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]} onPress={() => fetchData(page - 1)} disabled={page === 1} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={20} color={page === 1 ? PALETA.muted : PALETA.slate} />
            </TouchableOpacity>
            <Text style={styles.pageInfo}>Página {page} de {totalPages}</Text>
            <TouchableOpacity style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]} onPress={() => fetchData(page + 1)} disabled={page === totalPages} activeOpacity={0.7}>
              <Ionicons name="chevron-forward" size={20} color={page === totalPages ? PALETA.muted : PALETA.slate} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  filtersCard: { ...BASE_STYLES.card, gap: 12 },
  filterRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  filterInput: { flex: 1, minWidth: 120, height: 40, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, paddingHorizontal: 12, fontSize: 13 },
  filterSelect: { flex: 1, minWidth: 120 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '500' },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
  errorClose: { padding: 4 },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 8, paddingVertical: 8 },
  pageBtn: { padding: 8, borderRadius: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder },
  pageBtnDisabled: { opacity: 0.5 },
  pageInfo: { fontSize: 13, color: PALETA.muted, fontWeight: '500' },
});
