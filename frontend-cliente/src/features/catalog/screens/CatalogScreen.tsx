// src/features/catalog/screens/CatalogScreen.tsx
// =====================================================================
// PANTALLA CATÁLOGO — Lista de productos con grid 2 columnas.
// Consume el catálogo vía useCatalogo(); la tarjeta abre el ModalProducto.
// =====================================================================

import React from "react";
import { Text, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import { colores } from "@stefany/shared";
import { ScreenVariants } from "@stefany/shared";
import type { ProductoCatalogo } from "@stefany/shared";
import { TarjetaProducto } from "../components/TarjetaProducto";
import { useCatalogo } from "../hooks/useCatalogo";

export function CatalogScreen() {
  const { productos, loading, error, hasMore, cargarMas } = useCatalogo();

  const renderItem = ({ item }: { item: ProductoCatalogo }) => (
    <TarjetaProducto producto={item} />
  );

  if (loading && productos.length === 0) {
    return (
      <ScreenVariants.content backgroundColor="crema">
        <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />
      </ScreenVariants.content>
    );
  }

  return (
    <ScreenVariants.content backgroundColor="crema">
      <Text style={[styles.titulo, { color: colores.texto.oscuro }]}>Catálogo</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={productos}
        keyExtractor={(item) => String(item.id_producto)}
        numColumns={2}
        contentContainerStyle={styles.grid}
        renderItem={renderItem}
        onEndReached={cargarMas}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          loading && hasMore ? (
            <ActivityIndicator size="small" color={colores.verde.sabio} style={{ padding: 16 }} />
          ) : null
        }
      />
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 22, fontWeight: "700", marginBottom: 16 },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  grid: { gap: 12, paddingBottom: 20 },
  error: { color: "#C62828", fontSize: 13, marginBottom: 10 },
});
