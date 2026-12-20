// packages/shared/features/fabril/users/screens/ListaClientesScreen.tsx
// Pantalla LISTA DE CLIENTES - Usuarios con rol cliente.
// Incluye búsqueda, paginación, badge estado/tipo y acciones editar/ver.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, RefreshControl, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarClientes } from "../api/users.api";
import { ESTADO_USUARIO_CONFIG, TIPO_USUARIO_CONFIG } from "../types";
import type { UsuarioUI } from "../types";

export const ListaClientesScreen: React.FC = () => {
  const { navegar, reemplazar, volver } = useNavegacion();
  const [data, setData] = useState<UsuarioUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (pageNum = 1, isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const response = await listarClientes({ page: pageNum, search: search || undefined, page_size: 20 });
      setData(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / 20));
      setPage(pageNum);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar clientes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => { fetchData(1); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(1, true); };
  const handleSearch = (text: string) => { setSearch(text); setTimeout(() => fetchData(1), 300); };
  const handleNuevo = () => navegar('usuario-form', { modo: 'crear' });
  const handleEditar = (item: UsuarioUI) => navegar('usuario-form', { item, modo: 'editar' });

  const columns = [
    { key: 'nombre', header: 'Nombre', flexBasis: 0.2 },
    { key: 'apellido', header: 'Apellido', flexBasis: 0.18 },
    { key: 'correo', header: 'Correo', flexBasis: 0.28 },
    { key: 'telefono', header: 'Teléfono', flexBasis: 0.12 },
    { key: 'estado', header: 'Estado', flexBasis: 0.12, render: (u: UsuarioUI) => {
      const cfg = ESTADO_USUARIO_CONFIG[u.estado as keyof typeof ESTADO_USUARIO_CONFIG] || ESTADO_USUARIO_CONFIG.activo;
      return (
        <View style={[styles.badge, { backgroundColor: PALETA[cfg.badge] }]}>
          <Text style={[styles.badgeText, { color: PALETA[cfg.badgeText] }]}>{cfg.label}</Text>
        </View>
      );
    }},
    { key: 'acciones', header: 'Acción', flexBasis: 0.1, render: (u: UsuarioUI) => (
      <TouchableOpacity onPress={() => handleEditar(u)} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Editar">
        <Ionicons name="create-outline" size={18} color={PALETA.slate} />
      </TouchableOpacity>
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
              <Text style={BASE_STYLES.title}>Lista de Clientes</Text>
              <Text style={BASE_STYLES.subtitle}>Usuarios con rol cliente</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={BASE_STYLES.badgeCount}>
              <Text style={BASE_STYLES.badgeCountText}>{totalCount} clientes</Text>
            </View>
            <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={handleNuevo} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>+ Nuevo</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchWrapper}>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChangeText={handleSearch}
            placeholderTextColor={PALETA.muted}
          />
          <Ionicons name="search" size={20} color={PALETA.muted} style={styles.searchIcon} />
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
          emptyMessage="No hay clientes registrados"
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: { padding: 8 },
  searchWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 12, paddingHorizontal: 12, height: 44, ...PALETA.shadowCard },
  searchInput: { flex: 1, fontSize: 14, color: PALETA.charcoal, paddingVertical: 0 },
  searchIcon: { marginLeft: 8 },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
  errorClose: { padding: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  actionBtn: { padding: 6, borderRadius: 8 },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 8, paddingVertical: 8 },
  pageBtn: { padding: 8, borderRadius: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder },
  pageBtnDisabled: { opacity: 0.5 },
  pageInfo: { fontSize: 13, color: PALETA.muted, fontWeight: '500' },
});