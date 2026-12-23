// src/features/catalog/components/SeccionColeccionAromas.tsx
// =====================================================================
// SECCIÓN COLECCIÓN DE AROMAS — 3 destacados del frame Figma 12:2.
// Desktop: 3 tarjetas en fila. Móvil: carrusel con flechas.
// Imágenes locales vía imagenSliderAroma() (src/assets/sliders/).
// =====================================================================

import React, { useState } from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, useWindowDimensions } from "react-native";
import { colores } from "@stefany/shared";
import { imagenSliderAroma } from "../assets";

const AROMAS = [
  { slug: "maracuya", nombre: "Maracuyá", descripcion: "Frutal vibrante" },
  { slug: "naranja", nombre: "Naranja", descripcion: "Cítrico limpio" },
  { slug: "floral", nombre: "Floral", descripcion: "Floral ligero" },
];

export function SeccionColeccionAromas() {
  const [indice, setIndice] = useState(0);
  const { width } = useWindowDimensions();
  const anchoContenedor = Math.min(width, 1120);
  const apilado = width < 600;
  const paddingH = 16;
  const gap = 10;
  const anchoTarjeta = apilado
    ? anchoContenedor - paddingH * 2
    : Math.floor((anchoContenedor - paddingH * 2 - gap * 2) / 3);

  const anterior = () => setIndice((i) => (i - 1 + AROMAS.length) % AROMAS.length);
  const siguiente = () => setIndice((i) => (i + 1) % AROMAS.length);

  const renderTarjeta = (aroma: (typeof AROMAS)[number], i: number) => (
    <View key={aroma.slug} style={[styles.tarjeta, { width: anchoTarjeta }]}>
      <Image source={imagenSliderAroma(aroma.slug)} style={styles.imagen} resizeMode="cover" />
      <View style={styles.velo}>
        <Text style={styles.nombre}>{aroma.nombre}</Text>
        <Text style={styles.descripcion}>{aroma.descripcion}</Text>
      </View>
      {apilado && (
        <>
          <TouchableOpacity style={[styles.flecha, styles.flechaIzq]} onPress={anterior}>
            <Text style={styles.flechaTexto}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.flecha, styles.flechaDer]} onPress={siguiente}>
            <Text style={styles.flechaTexto}>›</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );

  return (
    <View style={styles.seccion}>
      {apilado ? (
        <View style={{ paddingHorizontal: paddingH, alignItems: "center" }}>
          {renderTarjeta(AROMAS[indice], indice)}
          <View style={styles.puntos}>
            {AROMAS.map((aroma, i) => (
              <TouchableOpacity
                key={aroma.slug}
                onPress={() => setIndice(i)}
                style={[styles.punto, i === indice && styles.puntoActivo]}
              />
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.fila, { paddingHorizontal: paddingH, gap }]}>
            {AROMAS.map((_, i) => {
              const aromaIndex = (i + indice) % AROMAS.length;
              return renderTarjeta(AROMAS[aromaIndex], aromaIndex);
            })}
          </View>
          <View style={styles.controlesDesktop}>
            <TouchableOpacity
              style={styles.botonDesktop}
              onPress={anterior}
              accessibilityLabel="Aromas anteriores"
            >
              <Text style={styles.flechaDesktop}>‹</Text>
            </TouchableOpacity>
            <View style={styles.pista}>
              {AROMAS.map((aroma, i) => (
                <View
                  key={aroma.slug}
                  style={[styles.segmento, i === indice && styles.segmentoActivo]}
                />
              ))}
            </View>
            <TouchableOpacity
              style={styles.botonDesktop}
              onPress={siguiente}
              accessibilityLabel="Aromas siguientes"
            >
              <Text style={styles.flechaDesktop}>›</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { marginTop: 12, width: "100%", alignSelf: "center" },
  fila: { flexDirection: "row", justifyContent: "center" },
  controlesDesktop: {
    height: 16,
    marginTop: 8,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  botonDesktop: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#F0EFEC",
    justifyContent: "center",
    alignItems: "center",
  },
  flechaDesktop: { fontSize: 13, lineHeight: 15, color: colores.texto.atenuado },
  pista: { width: 64, height: 2, flexDirection: "row", backgroundColor: colores.borde },
  segmento: { flex: 1 },
  segmentoActivo: { backgroundColor: colores.texto.oscuro },
  tarjeta: { height: 128, borderRadius: 8, overflow: "hidden", backgroundColor: colores.fondo.crema },
  imagen: { width: "100%", height: "100%" },
  velo: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 3,
    alignItems: "flex-start",
  },
  nombre: { fontSize: 8, fontWeight: "500", color: colores.texto.oscuro },
  descripcion: { fontSize: 7, color: colores.texto.atenuado, marginTop: 2 },
  flecha: {
    position: "absolute",
    top: "45%",
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  flechaIzq: { left: 10 },
  flechaDer: { right: 10 },
  flechaTexto: { fontSize: 22, color: colores.texto.oscuro, lineHeight: 24 },
  puntos: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 12 },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: colores.borde },
  puntoActivo: { backgroundColor: colores.verde.sabio, width: 20 },
});
