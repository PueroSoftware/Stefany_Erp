// packages/shared/features/fabril/pos/screens/EnviosScreen.tsx
// Gestión de envíos — Lista con filtros y acción marcar entregado.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarEnvios, actualizarEnvio } from "../api/pos.api";
import { ESTADO_ENVIO_CONFIG, type EnvioUI } from "../types";

export const EnviosScreen: React.FC = () => {
  const { volver } = useNavegacion();
  const [data, setData] = useState<EnvioUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [error, setError] = useState('');

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const response = await listarEnvios({ estado: estadoFiltro || undefined, page_size: 50 });
      setData(response.results);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar envíos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [estadoFiltro]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

  const handleEntregado = async (envio: EnvioUI) => {
    try {
      await actualizarEnvio(envio.id_envio, { estado: 'entregado' });
      fetchData();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al actualizar envío');
    }
  };

  const enviosFiltrados = data.filter(e =>
    String(e.numero_pedido ?? e.id_pedido).includes(search) ||
    e.direccion.toLowerCase().includes(search.toLowerCase())
  );

  const columns = [
    { key: 'numero_pedido', header: 'Pedido', flexBasis: 0.14 },
    { key: 'direccion', header: 'Dirección', flexBasis: 0.24 },
    { key: 'ciudad', header: 'Ciudad', flexBasis: 0.12 },
    { key: 'tipo_envio', header: 'Tipo', flexBasis: 0.12 },
    { key: 'responsable', header: 'Responsable', flexBasis: 0.14 },
    { key: 'estado', header: 'Estado', flexBasis: 0.14, render: (e: EnvioUI) => {
      const c = ESTADO_ENVIO_CONFIG[e.estado as keyof typeof ESTADO_ENVIO_CONFIG] || ESTADO_ENVIO_CONFIG.pendiente;
      return <View style={[styles.badge, { backgroundColor: PALETA[c.badge] }]}><Text style={[styles.badgeText, { color: PALETA[c.badgeText] }]}>{c.label}</Text></View>;
    }},
    { key: 'acciones', header: 'Acción', flexBasis: 0.1, render: (e: EnvioUI) => (
      e.estado !== 'entregado' ? (
        <TouchableOpacity onPress={() => handleEntregado(e)} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Marcar entregado">
          <Ionicons name="checkmark-circle-outline" size={20} color={PALETA.greenText} />
        </TouchableOpacity>
      ) : null
    )},
  ];

  const estados = [
    { value: '', label: 'Todos' },
    { value: 'pendiente', label: 'Pendientes' },
    { value: 'en_transito', label: 'En Tránsito' },
    { value: 'entregado', label: 'Entregados' },
    { value: 'cancelado', label: 'Cancelados' },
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
              <Text style={BASE_STYLES.title}>Envíos</Text>
              <Text style={BASE_STYLES.subtitle}>Seguimiento de entregas a domicilio</Text>
            </View>
          </View>
          <View style={BASE_STYLES.badgeCount}>
            <Text style={BASE_STYLES.badgeCountText}>{data.length} envíos</Text>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <TextInput style={styles.searchInput} placeholder="Buscar por pedido o dirección..." value={search} onChangeText={setSearch} placeholderTextColor={PALETA.muted} />
          <Ionicons name="search" size={20} color={PALETA.muted} style={styles.searchIcon} />
        </View>

        <View style={styles.filtros}>
          {estados.map(e => (
            <TouchableOpacity key={e.value} style={[styles.filtro, estadoFiltro === e.value && styles.filtroActivo]} onPress={() => { setEstadoFiltro(e.value); setTimeout(() => fetchData(), 100); }} activeOpacity={0.8}>
              <Text style={[styles.filtroTexto, estadoFiltro === e.value && styles.filtroTextoActivo]}>{e.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {error && <View style={styles.errorBanner}><Text style={styles.errorText}>{error}</Text></View>}

        <InventarioTable data={enviosFiltrados} columns={columns} emptyMessage="No hay envíos registrados" loading={loading} refreshing={refreshing} onRefresh={handleRefresh} />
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
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filtro: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: PALETA.creamTab, borderWidth: 1, borderColor: PALETA.creamBorder },
  filtroActivo: { backgroundColor: PALETA.charcoal, borderColor: PALETA.charcoal },
  filtroTexto: { fontSize: 12, color: PALETA.slate, fontWeight: '500' },
  filtroTextoActivo: { color: PALETA.creamSand },
  errorBanner: { backgroundColor: PALETA.roseBg, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  actionBtn: { padding: 6, borderRadius: 8 },
});