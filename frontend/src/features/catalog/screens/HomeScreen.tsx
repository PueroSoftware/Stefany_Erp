// src/features/catalog/screens/HomeScreen.tsx
// =====================================================================
// PANTALLA INICIO (Home) - Punto de entrada del flujo cliente.
// Composición: Screen (layout base) + ScrollView + Hero + CarouselAromas + CTA navegable.
// Principio Single Responsibility: solo orquesta la UI de bienvenida, sin lógica de negocio.
// =====================================================================

import React from "react";
import { ScrollView, Text, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTema } from "../../../tema/ThemeProvider";
import { CarouselAromas } from "../components/CarouselAromas";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";

export function HomeScreen() {
  const { colores } = useTema();
  const { navegar } = useNavegacion();

  const irACatalogo = () => navegar("catalogo");

  return (
    <ScreenVariants.content backgroundColor="crema" statusBarStyle="dark-content">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero / Brand - Sección de bienvenida */}
        <View style={styles.hero}>
          <Text style={[styles.tituloMarca, { color: colores.texto.oscuro }]}>
            Jabones Artesanales
          </Text>
          <Text style={[styles.subtituloMarca, { color: colores.texto.atenuado }]}>
            Hechos a mano con esencias puras — Calidad natural para tu piel
          </Text>
        </View>

        {/* Slider de aromas con efecto flip (componente de dominio) */}
        <CarouselAromas autoPlay={true} intervalMs={5000} showTitle={true} />

        {/* CTA hacia catálogo completo - Ahora navegable (TouchableOpacity) */}
        <TouchableOpacity style={styles.cta} onPress={irACatalogo} activeOpacity={0.8}>
          <Text style={[styles.ctaTexto, { color: colores.texto.oscuro }]}>Ver catálogo completo</Text>
          <Text style={[styles.ctaFlecha, { color: colores.verde.sabio }]}>→</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  scrollContent: { 
    paddingBottom: 40, 
    alignItems: "center",
  },
  hero: { 
    alignItems: "center", 
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 16, 
    width: "100%",
  },
  tituloMarca: { 
    fontSize: 32,
    fontWeight: "700", 
    letterSpacing: 0.5,
    textAlign: "center",
    lineHeight: 40,
  },
  subtituloMarca: { 
    fontSize: 15,
    marginTop: 8, 
    textAlign: "center", 
    lineHeight: 22, 
    maxWidth: "100%",
  },
  cta: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 8, 
    marginTop: 24, 
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  ctaTexto: { fontSize: 16, fontWeight: "600" },
  ctaFlecha: { fontSize: 20, fontWeight: "700" },
});