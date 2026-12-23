// src/features/catalog/components/BotonCarritoFlotante.tsx
// =====================================================================
// BOTÓN CARRITO FLOTANTE — FAB del frame Figma 12:2.
// Muestra el total de items del store Zustand y navega al carrito.
// =====================================================================

import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colores } from "@stefany/shared";
import { useCarritoStore } from "../../cart";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";

export function BotonCarritoFlotante() {
  const totalItems = useCarritoStore((state) => state.items.reduce((n, item) => n + item.cantidad, 0));
  const { reemplazar } = useNavegacion();

  return (
    <TouchableOpacity
      style={styles.fab}
      onPress={() => reemplazar("carrito")}
      activeOpacity={0.85}
      accessibilityLabel="Ver carrito"
    >
      <Ionicons name="cart-outline" size={15} color={colores.texto.claro} />
      {totalItems > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeTexto}>{totalItems}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 12,
    bottom: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colores.verde.sabio,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 4,
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colores.acento.miel,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeTexto: { fontSize: 9, fontWeight: "700", color: colores.texto.oscuro },
});

