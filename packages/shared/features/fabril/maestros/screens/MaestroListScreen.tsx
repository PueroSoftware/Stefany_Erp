// packages/shared/features/fabril/maestros/screens/MaestroListScreen.tsx
// Pantalla LISTA genérica para cualquier Maestro (Categorías, Aromas, Presentaciones, Colores).
// Single Responsibility: UI de lista + paginación + búsqueda + navegación a form.
// Recibe config por props (MaestroConfig) → Open/Closed: nuevo maestro = solo config.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, TextInput, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "../components/styles";
import { MaestroTable } from "../components/MaestroTable";
import { listarMaestro, toggleActivoMaestro, eliminarMaestro } from "../api/maestros.api";
import { MaestroConfig, CualquierMaestro, COLUMNAS_MAESTRO } from "../types";

interface MaestroListScreenProps {
  config: MaestroConfig;
}

export const MaestroListScreen: React.FC<MaestroListScreenProps> = ({ config }) => {
  const { navegar, reemplazar, volver } = useNavegacion();
  const [data, setData] = useState<CualquierMaestro[]>([]);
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
      const response = await listarMaestro<CualquierMaestro>(config.tipo, {
        page: pageNum,
        search: search || undefined,
        page_size: 20,
      });
      setData(response.results);
      setTotalCount(response.count);
      setTotalPages(Math.ceil(response.count / 20));
      setPage(pageNum);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [config.tipo, search]);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData(1, true);
  };

  const handleSearch = (text: string) => {
    setSearch(text);
    // Debounce simple: resetear página al cambiar búsqueda
    setTimeout(() => fetchData(1), 300);
  };

  const handleNuevo = () => {
    navegar(`${config.tipo}-form`);
  };

  const handleEditar = (item: CualquierMaestro) => {
    navegar(`${config.tipo}-form`, { item, modo: 'editar' });
  };

  const handleToggleActivo = async (item: CualquierMaestro) => {
    try {
      const actualizado = await toggleActivoMaestro<CualquierMaestro>(config.tipo, item.id, item.activo);
      setData((prev) => prev.map((i) => (i.id === item.id ? actualizado : i)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cambiar estado');
    }
  };

  const handleEliminar = async (item: CualquierMaestro) => {
    if (!item.activo) {
      // Solo confirmar si está inactivo (regla de negocio simple)
      try {
        await eliminarMaestro(config.tipo, item.id);
        setData((prev) => prev.filter((i) => i.id !== item.id));
        setTotalCount((prev) => prev - 1);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al eliminar');
      }
    } else {
      setError('Primero desactive el registro antes de eliminar');
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      fetchData(newPage);
    }
  };

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        {/* Header con título, contador y botón Nuevo */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={BASE_STYLES.title}>{config.titulo}</Text>
            <Text style={BASE_STYLES.subtitle}>Gestión de {config.titulo.toLowerCase()}</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={BASE_STYLES.badgeCount}>
              <Text style={BASE_STYLES.badgeCountText}>{totalCount} registros</Text>
            </View>
            <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={handleNuevo}>
              <Text style={BASE_STYLES.btnPrimaryText}>+ Nuevo</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Buscador */}
        <View style={styles.searchWrapper}>
          <TextInput
            style={styles.searchInput}
            placeholder={`Buscar ${config.titulo.toLowerCase()}...`}
            value={search}
            onChangeText={handleSearch}
            placeholderTextColor={PALETA.muted}
          />
          <Ionicons name="search" size={20} color={PALETA.muted} style={styles.searchIcon} />
        </View>

        {/* Mensaje de error */}
        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError('')} style={styles.errorClose}>
              <Ionicons name="close" size={18} color={PALETA.roseText} />
            </TouchableOpacity>
          </View>
        )}

        {/* Tabla */}
        <MaestroTable
          data={data}
          columns={COLUMNAS_MAESTRO}
          onEditar={handleEditar}
          onEliminar={handleEliminar}
          onToggleActivo={handleToggleActivo}
          emptyMessage={`No hay ${config.titulo.toLowerCase()} registradas`}
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />

        {/* Paginación */}
        {totalPages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
              onPress={() => handlePageChange(page - 1)}
              disabled={page === 1}
            >
              <Ionicons name="chevron-back" size={20} color={page === 1 ? PALETA.muted : PALETA.slate} />
            </TouchableOpacity>
            <Text style={styles.pageInfo}>
              Página {page} de {totalPages}
            </Text>
            <TouchableOpacity
              style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]}
              onPress={() => handlePageChange(page + 1)}
              disabled={page === totalPages}
            >
              <Ionicons name="chevron-forward" size={20} color={page === totalPages ? PALETA.muted : PALETA.slate} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    flexWrap: 'wrap',
  },
  headerLeft: {
    flex: 1,
    minWidth: 200,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PALETA.white,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    ...PALETA.shadowCard,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: PALETA.charcoal,
    paddingVertical: 0,
  },
  searchIcon: {
    marginLeft: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: PALETA.roseBg,
    borderWidth: 1,
    borderColor: PALETA.roseText,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: PALETA.roseText,
    fontSize: 13,
    flex: 1,
  },
  errorClose: {
    padding: 4,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
    paddingVertical: 8,
  },
  pageBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: PALETA.creamBg,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageInfo: {
    fontSize: 13,
    color: PALETA.muted,
    fontWeight: '500',
  },
});