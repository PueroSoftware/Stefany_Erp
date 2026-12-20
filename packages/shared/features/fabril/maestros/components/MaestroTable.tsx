// packages/shared/features/fabril/maestros/components/MaestroTable.tsx
// Tabla genérica para maestros (header + FlatList de filas).
// Single Responsibility: Renderizar tabla con columnas configurables.
// Reutilizable: recibe columnas, datos, y callbacks de acción.

import React from "react";
import { View, Text, FlatList, StyleSheet, ScrollView } from "react-native";
import { PALETA, BASE_STYLES } from "./styles";
import { CualquierMaestro, ColumnaTabla } from "../types";
import { BadgeEstado } from "./BadgeEstado";
import { MaestroRow } from "./MaestroRow";

interface MaestroTableProps {
  data: CualquierMaestro[];
  columns: ColumnaTabla[];
  onEditar: (item: CualquierMaestro) => void;
  onEliminar: (item: CualquierMaestro) => void;
  onToggleActivo: (item: CualquierMaestro) => void;
  emptyMessage?: string;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export const MaestroTable: React.FC<MaestroTableProps> = ({
  data,
  columns,
  onEditar,
  onEliminar,
  onToggleActivo,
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

  return (
    <View style={styles.tableWrapper}>
      <ScrollView horizontal={true} style={styles.tableScroll} showsHorizontalScrollIndicator={false}>
        <View style={styles.tableInner}>
          {/* Header */}
          <View style={[BASE_STYLES.tableHead, styles.tableHead]}>
            {columns.map((col) => {
              const pct = col.width ? parseInt(col.width.replace('%', ''), 10) : 25;
              const flexBasis = isNaN(pct) ? 1 : pct / 100;
              return (
                <Text key={col.key} style={[BASE_STYLES.th, styles.th, { flexBasis }]}>
                  {col.header}
                </Text>
              );
            })}
          </View>

          {/* Rows */}
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <MaestroRow
                item={item}
                columns={columns}
                onEditar={onEditar}
                onEliminar={onEliminar}
                onToggleActivo={onToggleActivo}
              />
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
    minWidth: 600, // asegura scroll horizontal en móvil
  },
  tableHead: {
    minWidth: 600,
  },
  th: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlign: 'left',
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
});