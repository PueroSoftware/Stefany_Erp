// src/features/catalog/screens/CatalogScreen.tsx
// =====================================================================
// PANTALLA CATÁLOGO — Lista de productos con grid responsivo.
// Consume el catálogo vía useCatalogo(); la tarjeta abre el ModalProducto.
// =====================================================================

import React from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, useWindowDimensions } from "react-native";
import { colores } from "@stefany/shared";
import { ScreenVariants } from "@stefany/shared";
import type { ProductoCatalogo } from "@stefany/shared";
import { TarjetaProducto } from "../components/TarjetaProducto";
import { useCatalogo } from "../hooks/useCatalogo";

export function CatalogScreen() {
  const { productos, loading, error, hasMore, cargarMas } = useCatalogo();
  const { width } = useWindowDimensions();

  const anchoContenedor = Math.min(width, 1120);
  const gap = 8;
  const paddingH = 16;
  const columnas = width >= 600 ? 5 : width >= 400 ? 3 : 2;
  const anchoTarjeta = Math.floor(
    (anchoContenedor - paddingH * 2 - gap * (columnas - 1)) / columnas,
  );

  const renderItem = ({ item }: { item: ProductoCatalogo }) => (
    <TarjetaProducto producto={item} ancho={anchoTarjeta} />
  );

  if (loading && productos.length === 0) {
    return (
      <ScreenVariants.full backgroundColor="crema">
        <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />
      </ScreenVariants.full>
    );
  }

  return (
    <ScreenVariants.full backgroundColor="crema">
      <View style={[styles.contenedor, { maxWidth: 1120 }]}>
        <Text style={styles.titulo}>Catálogo</Text>
        <Text style={styles.subtitulo}>Explora nuestros jabones y kits artesanales.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <FlatList
          data={productos}
          keyExtractor={(item) => String(item.id_producto)}
          numColumns={columnas}
          key={`cols-${columnas}`}
          contentContainerStyle={[styles.grid, { paddingHorizontal: paddingH, gap }]}
          columnWrapperStyle={columnas > 1 ? { gap, justifyContent: "flex-start" } : undefined}
          renderItem={renderItem}
          onEndReached={cargarMas}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            loading && hasMore ? (
              <ActivityIndicator size="small" color={colores.verde.sabio} style={{ padding: 16 }} />
            ) : null
          }
        />
      </View>
    </ScreenVariants.full>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, width: "100%", alignSelf: "center", paddingTop: 12 },
  titulo: { fontSize: 15, fontWeight: "700", marginBottom: 4, color: colores.texto.oscuro, paddingHorizontal: 16 },
  subtitulo: { fontSize: 9, color: colores.texto.atenuado, marginBottom: 10, paddingHorizontal: 16 },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  grid: { paddingBottom: 24 },
  error: { color: "#C62828", fontSize: 13, marginBottom: 10, textAlign: "center", paddingHorizontal: 24 },
});
