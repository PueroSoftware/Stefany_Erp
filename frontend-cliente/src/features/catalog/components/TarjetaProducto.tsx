// src/features/catalog/components/TarjetaProducto.tsx
// =====================================================================
// TARJETA PRODUCTO — Presentación reutilizable de un producto del catálogo.
// No navega: usa useModalProducto() para abrir el modal único de la app.
// Se usa en HomeScreen (portada) y CatalogScreen (grid).
// =====================================================================

import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { colores } from "@stefany/shared";
import type { ProductoCatalogo } from "@stefany/shared";
import { imagenProducto } from "../assets";
import { useModalProducto } from "../context/ContextoModalProducto";

type Props = {
  producto: ProductoCatalogo;
  ancho?: number; // fijo en listas horizontales; omitido en el grid 2 columnas
};

export function TarjetaProducto({ producto, ancho }: Props) {
  const { abrirProducto } = useModalProducto();

  return (
    <TouchableOpacity
      style={[styles.card, ancho ? { width: ancho, flex: 0 } : null]}
      onPress={() => abrirProducto(producto)}
      activeOpacity={0.9}
    >
      <View style={styles.fotoWrapper}>
        <Image
          source={imagenProducto(producto)}
          style={styles.foto}
          resizeMode="contain"
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.nombre}>{producto.nombre}</Text>
        <View style={styles.chips}>
          <Text style={[styles.chip, { backgroundColor: colores.verde.menta }]}>
            {producto.tipo}
          </Text>
          {producto.peso ? (
            <Text style={[styles.chip, { backgroundColor: colores.acento.floral }]}>
              {producto.peso}
            </Text>
          ) : null}
        </View>
        <Text style={styles.precio}>${Number(producto.precio_venta).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colores.fondo.blanco,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  fotoWrapper: {
    aspectRatio: 1,
    backgroundColor: colores.fondo.crema,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  foto: { width: "100%", height: "100%" },
  info: { padding: 12 },
  nombre: {
    fontSize: 13,
    fontWeight: "600",
    color: colores.texto.oscuro,
    marginBottom: 6,
  },
  chips: { flexDirection: "row", gap: 6, marginBottom: 6 },
  chip: {
    fontSize: 9,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    color: colores.texto.claro,
  },
  precio: { fontSize: 15, fontWeight: "700", color: colores.verde.sabio },
});
