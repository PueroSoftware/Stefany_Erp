// src/features/catalog/components/GridProductos.tsx
// =====================================================================
// GRID PRODUCTOS — Carrusel horizontal de 5 productos (portada Home).
// Encapsula FlatList + estilos + keyExtractor + renderItem + paginación.
// =====================================================================

import React from "react";
import { FlatList, StyleSheet } from "react-native";
import type { ProductoCatalogo } from "@stefany/shared";
import { TarjetaProducto } from "../";

interface GridProductosProps {
  data: ProductoCatalogo[];
  onEndReached?: () => void;
  hasMore?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}
export function GridProductos({
    data,
    onEndReached,
    hasMore = false,
    refreshing = false, 
    onRefresh,
}: GridProductosProps) {
    return (
     <FlatList<ProductoCatalogo>
        data={data}
        keyExtractor={(item) => String(item.nombre)}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.contenedor}
        renderItem={({ item }) => <TarjetaProducto producto={item} /> }
        onEndReached={hasMore ? onEndReached : undefined}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={onRefresh}
     />
    );   
}
const styles =StyleSheet.create({
    contenedor:{
        gap:16,
        paddingHorizontal:4,
    },
});