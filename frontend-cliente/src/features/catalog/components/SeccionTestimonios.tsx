// src/features/catalog/components/SeccionTestimonios.tsx
// =====================================================================
// SECCIÓN TESTIMONIOS — 3 opiniones del frame Figma 12:2.
// Desktop: 3 tarjetas en fila. Móvil: una tarjeta con flechas.
// Datos fijos (no vienen de API).
// =====================================================================

import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from "react-native";
import { colores } from "@stefany/shared";

const TESTIMONIOS = [
  {
    nombre: "Camila Mendoza",
    compra: "Jabón 100g · Maracuyá",
    opinion: "Deja la piel suave y el aroma a maracuyá dura muchísimo. Volveré a pedir.",
    inicial: "C",
  },
  {
    nombre: "Mateo Ríos",
    compra: "Kit Animalitos",
    opinion: "La presentación es preciosa y los jabones huelen increíble.",
    inicial: "M",
  },
  {
    nombre: "Sofía Paredes",
    compra: "Jabón 75g · Floral",
    opinion: "Espuma muy cremosa y nada agresiva. El aroma floral ligero es perfecto para todos los días.",
    inicial: "S",
  },
];

export function SeccionTestimonios() {
  const [indice, setIndice] = useState(0);
  const { width } = useWindowDimensions();
  const anchoContenedor = width;
  const apilado = width < 600;
  const paddingH = 16;
  const gap = 10;
  const anchoTarjeta = apilado
    ? anchoContenedor - paddingH * 2
    : Math.floor((anchoContenedor - paddingH * 2 - gap * 2) / 3);

  const anterior = () => setIndice((i) => (i - 1 + TESTIMONIOS.length) % TESTIMONIOS.length);
  const siguiente = () => setIndice((i) => (i + 1) % TESTIMONIOS.length);

  const renderTarjeta = (t: (typeof TESTIMONIOS)[number]) => (
    <View key={t.nombre} style={[styles.tarjeta, { width: anchoTarjeta }]}>
      <View style={styles.persona}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{t.inicial}</Text>
        </View>
        <View>
          <Text style={styles.nombre}>{t.nombre}</Text>
          <Text style={styles.compra}>Compró: {t.compra}</Text>
        </View>
      </View>
      <Text style={styles.opinion}>“{t.opinion}”</Text>
    </View>
  );

  return (
    <View style={styles.seccion}>
      <View style={styles.encabezado}>
        <Text style={styles.titulo}>Opiniones de clientes</Text>
        <Text style={styles.subtitulo}>Reseñas verificadas sobre nuestros jabones y kits artesanales.</Text>
      </View>

      {apilado ? (
        <View style={{ paddingHorizontal: paddingH, alignItems: "center" }}>
          {renderTarjeta(TESTIMONIOS[indice])}
          <View style={styles.controles}>
            <TouchableOpacity style={styles.boton} onPress={anterior}>
              <Text style={styles.botonTexto}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.contador}>{indice + 1} / {TESTIMONIOS.length}</Text>
            <TouchableOpacity style={styles.boton} onPress={siguiente}>
              <Text style={styles.botonTexto}>›</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.fila, { paddingHorizontal: paddingH, gap }]}>
          {TESTIMONIOS.map((t) => renderTarjeta(t))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { marginTop: 14, marginBottom: 8, width: "100%", alignSelf: "center" },
  encabezado: { alignItems: "flex-start", marginBottom: 6, paddingHorizontal: 16 },
  titulo: { fontSize: 10, fontWeight: "700", color: colores.texto.oscuro },
  subtitulo: { fontSize: 7, color: colores.texto.atenuado, marginTop: 2 },
  fila: { flexDirection: "row", justifyContent: "center", alignItems: "stretch" },
  tarjeta: {
    backgroundColor: "#F7F5F2",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: "flex-start",
  },
  persona: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 5 },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colores.verde.menta,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarTexto: { fontSize: 9, fontWeight: "700", color: colores.texto.oscuro },
  opinion: { fontSize: 7, color: colores.texto.atenuado, lineHeight: 10 },
  nombre: { fontSize: 8, fontWeight: "600", color: colores.texto.oscuro },
  compra: { fontSize: 6, color: colores.texto.atenuado, marginTop: 1 },
  controles: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 14 },
  boton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colores.verde.menta,
    justifyContent: "center",
    alignItems: "center",
  },
  botonTexto: { fontSize: 20, fontWeight: "700", color: colores.texto.oscuro },
  contador: { fontSize: 13, color: colores.texto.atenuado },
});
