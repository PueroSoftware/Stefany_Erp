// src/features/catalog/components/FooterTienda.tsx
// =====================================================================
// FOOTER TIENDA — Pie del frame Figma 12:2.
// Sin enlace "Panel Fabril" (vive en su URL independiente).
// =====================================================================

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colores } from "@stefany/shared";

export function FooterTienda() {
  return (
    <View style={styles.footer}>
      <View style={styles.marca}>
        <Ionicons name="leaf-outline" size={10} color={colores.texto.claro} />
        <Text style={styles.marcaTexto}>Stefany Artesanal</Text>
      </View>
      <Text style={styles.copyright}>© 2026 Tienda Admin - Todos los derechos reservados</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colores.piePagina,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
    marginTop: "auto",
    minHeight: 140,
  },
  marca: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  marcaTexto: { fontSize: 16, fontWeight: "600", color: colores.texto.claro },
  copyright: {
    fontSize: 12,
    color: colores.iconoPiePagina,
    textAlign: "center",
  },
});
