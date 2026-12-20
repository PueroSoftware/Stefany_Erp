// packages/shared/features/fabril/maestros/components/BadgeEstado.tsx
// Badge semántico para estado Activo/Inactivo (y Agotado si aplica).
// Single Responsibility: Solo renderizar badge con colores correctos.
// Reutilizable en listas, tablas, tarjetas.

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { PALETA } from "./styles";

interface BadgeEstadoProps {
  estado: 'activo' | 'inactivo' | 'agotado';
  size?: 'sm' | 'md';
}

export const BadgeEstado: React.FC<BadgeEstadoProps> = ({ estado, size = 'md' }) => {
  const config = {
    activo: { bg: PALETA.greenBg, color: PALETA.greenText, label: 'Activo' },
    inactivo: { bg: PALETA.amberBg, color: PALETA.amberText, label: 'Inactivo' },
    agotado: { bg: PALETA.roseBg, color: PALETA.roseText, label: 'Agotado' },
  }[estado];

  const sizeStyles = size === 'sm' ? styles.textSm : styles.textMd;

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, styles[size]]}>
      <Text style={[styles.text, { color: config.color }, sizeStyles]}>
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
  },
  sm: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  md: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textSm: {
    fontSize: 10,
  },
  textMd: {
    fontSize: 11,
  },
});