// packages/shared/features/fabril/inventory/components/InventarioTable.tsx
// Tabla genérica para pantallas de inventario (stock, movimientos, mermas).
// Single Responsibility: Renderizar tabla con columnas configurables + scroll horizontal.

import React from "react";
import { View, Text, FlatList, StyleSheet, ScrollView } from "react-native";
import { PALETA, BASE_STYLES } from "@/features/fabril/maestros/components/styles";
import { Ionicons } from "@expo/vector-icons";
import { TIPO_MOVIMIENTO_CONFIG, type TipoMovimiento } from "../types";

interface ColumnaInventario {
  key: string;
  header: string;
  render?: (item: any) => React.ReactNode;
  flexBasis?: number;
}

interface InventarioTableProps {
  data: any[];
  columns: ColumnaInventario[];
  emptyMessage?: string;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export const InventarioTable: React.FC<InventarioTableProps> = ({
  data,
  columns,
  emptyMessage = 'No hay registros',
  loading = false,
  refreshing = false,
  onRefresh,
}) => {
  if (loading && data.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <View style={[BASE_STYLES.card, styles.emptyContainer]}>
        <Text style={[BASE_STYLES.emptyText, styles.emptyText]}>{emptyMessage}</Text>
      </View>
    );
  }

  // Badge para tipo de movimiento
  const renderTipoMovimiento = (tipo: string) => {
    const config = TIPO_MOVIMIENTO_CONFIG[tipo as TipoMovimiento] || TIPO_MOVIMIENTO_CONFIG.ajuste;
    return (
      <View style={[styles.badge, { backgroundColor: PALETA[config.badge] }]}>
        <Text style={[styles.badgeText, { color: PALETA[config.badgeText] }]}>
          {config.label}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.tableWrapper}>
      <ScrollView horizontal={true} style={styles.tableScroll} showsHorizontalScrollIndicator={false}>
        <View style={styles.tableInner}>
          {/* Header */}
          <View style={[BASE_STYLES.tableHead, styles.tableHead]}>
            {columns.map((col) => (
              <Text key={col.key} style={[BASE_STYLES.th, styles.th, { flexBasis: col.flexBasis || 1 }]}>
                {col.header}
              </Text>
            ))}
          </View>

          {/* Rows */}
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.id_movimiento ?? item.id_stock ?? item.id_merma_stock ?? item.id_insumo ?? Math.random())}
            renderItem={({ item }) => (
              <View style={[BASE_STYLES.tableRow, styles.row]}>
                {columns.map((col) => {
                  const renderCell = () => {
                    if (col.render) {
                      return <View style={styles.cell} key={col.key}>{col.render(item)}</View>;
                    }
                    if (col.key === 'tipo_movimiento') {
                      return <View style={styles.cell} key={col.key}>{renderTipoMovimiento(item.tipo_movimiento)}</View>;
                    }
                    if (col.key === 'procesado') {
                      const badge = item.procesado
                        ? { bg: PALETA.greenBg, color: PALETA.greenText, label: 'Procesado' }
                        : { bg: PALETA.amberBg, color: PALETA.amberText, label: 'Pendiente' };
                      return (
                        <View style={styles.cell} key={col.key}>
                          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        </View>
                      );
                    }
                    if (col.key === 'estado') {
                      const isActivo = item.estado === 'disponible' || item.activo === true;
                      const badge = isActivo
                        ? { bg: PALETA.greenBg, color: PALETA.greenText, label: item.estado || 'Activo' }
                        : { bg: PALETA.amberBg, color: PALETA.amberText, label: item.estado || 'Inactivo' };
                      return (
                        <View style={styles.cell} key={col.key}>
                          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
                          </View>
                        </View>
                      );
                    }
                    const value = (item as Record<string, unknown>)[col.key] as string | number | undefined;
                    return (
                      <View style={styles.cell} key={col.key}>
                        <Text style={[BASE_STYLES.td, col.key === 'nombre' && BASE_STYLES.tdBold, styles.cellText]}>
                          {value ?? '—'}
                        </Text>
                      </View>
                    );
                  };
                  return (
                    <View key={col.key} style={[styles.cellWrapper, { flexBasis: col.flexBasis || 1 }]}>
                      {renderCell()}
                    </View>
                  );
                })}
              </View>
            )}
            ListEmptyComponent={
              <View style={[BASE_STYLES.card, styles.emptyContainer]}>
                <Text style={[BASE_STYLES.emptyText, styles.emptyText]}>{emptyMessage}</Text>
              </View>
            }
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  tableWrapper: {
    backgroundColor: PALETA.white,
    borderWidth: 1,
    borderColor: PALETA.creamBorder,
    borderRadius: 16,
    overflow: 'hidden',
    ...PALETA.shadowCard,
  },
  tableScroll: {
    maxWidth: '100%',
  },
  tableInner: {
    minWidth: 600,
  },
  tableHead: {
    minWidth: 600,
  },
  th: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: 'left',
  },
  row: {
    backgroundColor: PALETA.white,
  },
  cellWrapper: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 80,
    flexShrink: 1,
  },
  cell: {
    justifyContent: 'center',
  },
  cellText: {
    flexShrink: 1,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: PALETA.muted,
    fontSize: 14,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 0,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});