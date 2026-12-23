// src/features/catalog/components/TarjetaProducto.tsx
// =====================================================================
// TARJETA PRODUCTO — Presentación reutilizable de un producto del catálogo.
// No navega: usa useModalProducto() para abrir el modal único de la app.
// Se usa en HomeScreen (portada) y CatalogScreen (grid).
// =====================================================================

import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { colores } from "@stefany/shared";
import type { ProductoCatalogo } from "@stefany/shared";
import { imagenProducto } from "../assets";
import { useModalProducto } from "../context/ContextoModalProducto";

type Props = {
  producto: ProductoCatalogo;
  ancho?: number;
};

export function TarjetaProducto({ producto, ancho }: Props) {
  const { abrirProducto } = useModalProducto();
  const nombreVisible =
    producto.tipo === "jabon" && producto.peso
      ? `Jabón ${producto.peso.replace(/\s+/g, "")}`
      : producto.nombre;

  return (
    <TouchableOpacity
      style={[styles.card, ancho ? { width: ancho, flexShrink: 0 } : { flex: 1 }]}
      onPress={() => abrirProducto(producto)}
      activeOpacity={0.9}
    >
      <View style={styles.fotoWrapper}>
        <Image
          source={imagenProducto(producto)}
          style={styles.foto}
          resizeMode="cover"
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.nombre} numberOfLines={1}>{nombreVisible}</Text>
        <Text style={styles.precio}>$ {Number(producto.precio_venta).toFixed(2)}</Text>
        <View style={styles.chips}>
          <Text style={[styles.chip, { backgroundColor: colores.verde.menta }]}>
            {producto.tipo === "kit"
              ? `${producto.aromas_por_unidad} por kit`
              : "Individual"}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 0,
    backgroundColor: colores.fondo.blanco,
    borderRadius: 9,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colores.borde,
  },
  fotoWrapper: {
    height: 86,
    backgroundColor: "#F7F3EE",
    justifyContent: "center",
    alignItems: "center",
    padding: 0,
  },
  foto: { width: "100%", height: "100%" },
  info: { paddingHorizontal: 8, paddingVertical: 6, alignItems: "flex-start" },
  nombre: {
    fontSize: 9,
    fontWeight: "500",
    color: colores.texto.oscuro,
    marginBottom: 2,
    width: "100%",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 3 },
  chip: {
    fontSize: 7,
    fontWeight: "600",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    color: colores.texto.claro,
    overflow: "hidden",
  },
  precio: { fontSize: 8, fontWeight: "500", color: colores.texto.oscuro },
});
