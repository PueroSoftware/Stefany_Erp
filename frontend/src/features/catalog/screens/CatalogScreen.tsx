// src/features/catalog/screens/CatalogScreen.tsx
// =====================================================================
// PANTALLA CATÁLOGO — Lista de productos con grid 2 columnas.
// Consume GET /api/produccion/productos-terminados/catalogo/
// Tarjetas con: foto (require local), nombre, tipo, peso, precio, navegación a detalle.
// Principio Single Responsibility: solo presenta la lista de productos y delega navegación.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Image } from "react-native";
import { api } from "../../../shared/api/client";
import { colores } from "../../../tema/colores";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { ProductoCatalogo, CatalogoResponse } from "../../../models/producto";
import { imagenProducto } from "../assets";
import { Screen, ScreenVariants } from "../../../shared/layout";

export function CatalogScreen() {
  const [productos, setProductos] = useState<ProductoCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { navegar } = useNavegacion();

  const fetchCatalogo = async (pageNum: number = 1, append: boolean = false) => {
    try {
      const { data } = await api.get<CatalogoResponse>(
        `/produccion/productos-terminados/catalogo/?page=${pageNum}`
      );
      if (append) {
        setProductos((prev) => [...prev, ...data.results]);
      } else {
        setProductos(data.results);
      }
      setHasMore(!!data.next);
    } catch {
      Alert.alert("Error", "No se pudo cargar el catálogo");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCatalogo(1, false); }, []);

  const renderItem = ({ item }: { item: ProductoCatalogo }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => navegar("detalleProducto", { producto: item })}
      activeOpacity={0.9}
    >
      <View style={styles.fotoWrapper}>
        <Image
          source={imagenProducto(item)}
          style={styles.foto}
          resizeMode="contain"
        />
      </View>
      <View style={styles.info}>
        <Text style={styles.nombre}>{item.nombre}</Text>
        <View style={styles.chips}>
          <Text style={[styles.chip, { backgroundColor: colores.verde.menta }]}>{item.tipo}</Text>
          {item.peso && <Text style={[styles.chip, { backgroundColor: colores.acento.floral }]}>{item.peso}</Text>}
        </View>
        <Text style={styles.precio}>${Number(item.precio_venta).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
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
      <FlatList
        data={productos}
        keyExtractor={(item) => String(item.id_producto)}
        numColumns={2}
        contentContainerStyle={styles.grid}
        renderItem={renderItem}
        onEndReached={() => { if (hasMore && !loading) { setPage((p) => p + 1); fetchCatalogo(page + 1, true); } }}
        onEndReachedThreshold={0.3}
        ListFooterComponent={loading && hasMore ? <ActivityIndicator size="small" color={colores.verde.sabio} style={{ padding: 16 }} /> : null}
      />
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 22, fontWeight: "700", marginBottom: 16 },
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  grid: { gap: 12, paddingBottom: 20 },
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
  nombre: { fontSize: 13, fontWeight: "600", color: colores.texto.oscuro, marginBottom: 6 },
  chips: { flexDirection: "row", gap: 6, marginBottom: 6 },
  chip: { fontSize: 9, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, color: colores.texto.claro },
  precio: { fontSize: 15, fontWeight: "700", color: colores.verde.sabio },
});