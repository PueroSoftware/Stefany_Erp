// src/features/catalog/screens/HomeScreen.tsx
// =====================================================================
// PANTALLA INICIO (Home) — Portada del storefront (Figma frame 12:2).
// Portada compacta: fila de cinco productos, colección de aromas y opiniones.
// Los productos abren el ModalProducto vía TarjetaProducto.
// Version Deepseek chat
// =====================================================================

import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView
} from 'react-native';
import {
  ScreenVariants,
  Container,
} from '@stefany/shared';

import {
  useCatalogo,
  SeccionColeccionAromas,
  SeccionTestimonios,
  BotonCarritoFlotante,
  FooterTienda,
  GridProductos,
} from '../'
import { HeaderTienda } from '../components/HeaderTienda'


export default function HomeScreen() {
  const {
    productos,
    loading,
    error,
    cargarMas,
    hasMore,
    recargar,
  } = useCatalogo();

    return (
    <ScreenVariants.full>
      { /* 1. Cabecera global:marca + memu (ya existe) */}
      <HeaderTienda/>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll} >

      <Container maxWidth={9999} fullBleed={true}>
        <View style={styles.contenido}>
          {/* 2. Carrusel horizontal de productos */}
          {/*    Cada TarjetaProducto ya abre el ModalProducto */}
        <GridProductos
          data={productos ?? []}
          onEndReached={cargarMas}
          hasMore={hasMore}
          refreshing={loading}
          onRefresh={recargar}
        />
        {/* 3. Sección de colecciones de aromas (3 tarjetas grandes) */}
            <SeccionColeccionAromas />
        {/* 4. Opiniones de clientes (titulo +3 tarjetas horinzaontales) */}
        <SeccionTestimonios />
      </View>    
    </Container>

    {/* 5. FAB del carrito (usa useCarritoStore + useNavegacion) */}
        <BotonCarritoFlotante />

        {/* 6. Pie de página */}
        <FooterTienda />
      </ScrollView>
    </ScreenVariants.full>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  contenido: {
    flex: 1,
    gap: 24,
    paddingVertical: 16,
  },
  listaProductos: {
    gap: 16,
    paddingHorizontal: 4,
  },
});


   