// packages/shared/features/fabril/maestros/components/MaestroRow.tsx
// Fila individual de la tabla de maestros.
// Single Responsibility: Renderizar una fila con celdas y botones de acción.

import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PALETA, BASE_STYLES } from "./styles";
import { CualquierMaestro, ColumnaTabla } from "../types";
import { BadgeEstado } from "./BadgeEstado";

interface MaestroRowProps {
  item: CualquierMaestro;
  columns: ColumnaTabla[];
  onEditar: (item: CualquierMaestro) => void;
  onEliminar: (item: CualquierMaestro) => void;
  onToggleActivo: (item: CualquierMaestro) => void;
}

export const MaestroRow: React.FC<MaestroRowProps> = ({
  item,
  columns,
  onEditar,
  onEliminar,
  onToggleActivo,
}) => {
  return (
    <View style={[BASE_STYLES.tableRow, styles.row]}>
      {columns.map((col) => {
        const renderCell = () => {
          // Columna con render personalizado
          if (col.render) {
            return <View style={styles.cell} key={col.key}>{col.render(item)}</View>;
          }

          // Columna estado (activo/inactivo) - badge semántico
          if (col.key === 'activo') {
            return (
              <View style={styles.cell} key={col.key}>
                <BadgeEstado estado={item.activo ? 'activo' : 'inactivo'} size="sm" />
              </View>
            );
          }

          // Columna acciones - botones editar/eliminar/toggle
          if (col.key === 'acciones') {
            return (
              <View style={styles.actionsCell} key={col.key}>
                <TouchableOpacity
                  onPress={() => onToggleActivo(item)}
                  style={styles.actionBtn}
                  activeOpacity={0.7}
                  accessibilityLabel={item.activo ? 'Desactivar' : 'Activar'}
                >
                  <Ionicons
                    name="toggle"
                    size={20}
                    color={item.activo ? PALETA.greenText : PALETA.muted}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onEditar(item)}
                  style={styles.actionBtn}
                  activeOpacity={0.7}
                  accessibilityLabel="Editar"
                >
                  <Ionicons name="create-outline" size={20} color={PALETA.slate} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onEliminar(item)}
                  style={styles.actionBtn}
                  activeOpacity={0.7}
                  accessibilityLabel="Eliminar"
                >
                  <Ionicons name="trash-outline" size={20} color={PALETA.roseText} />
                </TouchableOpacity>
              </View>
            );
          }

          // Columnas normales (nombre, descripcion)
          const value = (item as unknown as Record<string, unknown>)[col.key] as string | undefined;
          return (
            <View style={styles.cell} key={col.key}>
              <Text
                style={[
                  BASE_STYLES.td,
                  col.key === 'nombre' && BASE_STYLES.tdBold,
                  styles.cellText,
                ]}
                numberOfLines={1}
              >
                {value ?? '—'}
              </Text>
            </View>
          );
        };

        // Convertir width string (ej: '35%') a flex basis number
        const getFlexBasis = (w?: string): number => {
          if (!w) return 1;
          const pct = parseInt(w.replace('%', ''), 10);
          return isNaN(pct) ? 1 : pct / 100;
        };

        return (
          <View key={col.key} style={[styles.cellWrapper, { flexBasis: getFlexBasis(col.width) }]}>
            {renderCell()}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    backgroundColor: PALETA.white,
    // hover effect via activeOpacity on TouchableOpacity not available on View
    // se usa en web con :hover via CSS-in-JS no nativo; se omite aquí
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
    // flex: 1, // evita overflow en texto largo
  },
  actionsCell: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingRight: 16,
    marginLeft: 32,
  },
  actionBtn: {
    padding: 6,
    borderRadius: 8,
    // backgroundColor: PALETA.creamBg, // opcional para feedback visual
  },
});