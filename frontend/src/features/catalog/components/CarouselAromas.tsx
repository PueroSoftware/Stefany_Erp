// src/features/catalog/components/CarouselAromas.tsx
// =====================================================================
// CARRUSEL DE AROMAS — Componente de presentación con efecto flip (naipe).
// Consume API `/produccion/aromas/` y renderiza tarjetas con imagen (require)
// + descripción en el reverso.
// Principio Single Responsibility: SOLO UI del carrusel + fetch de aromas.
// Delega HTTP a api.catalog.ts (por crear), assets a assets.ts.
// =====================================================================

import React, { useState, useEffect, useCallback } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, Dimensions, Platform, ActivityIndicator } from "react-native";
import { useTema } from "../../../tema/ThemeProvider";
import { estiloTituloTarjeta } from "../../../tema/tipografia";
import { api } from "../../../shared/api/client";
import { imagenSliderAroma } from "../assets";
import type { Aroma } from "../../../models/producto";

interface CarouselAromasProps {
  autoPlay?: boolean;
  intervalMs?: number;
  showTitle?: boolean;
}

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = Math.min(280, SCREEN_W * 0.85);
const CARD_H = CARD_W * 1.3; // 4:3 aspect ratio
const CARD_GAP = 16;

// Textos descriptivos por aroma (fallback si no hay descripción en BD)
const DESCRIPCIONES: Record<string, string> = {
  aloe_vera: "Calmante y regenerador, ideal para pieles sensibles.",
  arroz: "Exfoliante suave, unifica el tono y aporta luminosidad.",
  avena: "Hidrata y alivia irritaciones, perfecto para piel atópica.",
  canela: "Estimula la circulación, efecto warming natural.",
  carbon_activo: "Detox profundo, absorbe impurezas y exceso de grasa.",
  cereza: "Antioxidante rico en vitamina C, previene envejecimiento.",
  coco: "Nutrición intensa, deja la piel suave y perfumada.",
  dolce_gabanna: "Fragancia envolvente, nota dulce y amaderada.",
  floral: "Ramo de flores blancas, fresco y elegante.",
  invictus: "Frescura marina con toque amaderado, energía pura.",
  jockey_club: "Clásico fougère, bergamota, lavanda y musgo.",
  kaiakaero: "Aire oceánico, notas ozónicas y cítricas.",
  kaiakcitrus: "Explosión cítrica, lima, mandarina y pomelo.",
  lavanda: "Relajante, equilibra y calma la piel.",
  limon: "Astringente natural, ilumina y tonifica.",
  lumbre: "Notas ahumadas, ámbar y especias, calor envolvente.",
  manzana: "Frescura crujiente, jugosa y revitalizante.",
  manzanilla: "Antiinflamatoria, suaviza rojeces y calma.",
  maracuya: "Exótico y dulce, vitamina A y C para la piel.",
  matico: "Cicatrizante natural, hierba medicinal andina.",
  naranja: "Vitamina C pura, antioxidante y energizante.",
  pino_silvestre: "Balsámico, respiración profunda, bosque puro.",
  romero: "Estimulante, mejora circulación y tonifica.",
  rosa: "Regenerador, hidratación profunda, aroma romántico.",
  vainilla: "Dulce y envolvente, relaja los sentidos.",
};

function capitalize(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function CarouselAromas({ autoPlay = true, intervalMs = 4000, showTitle = true }: CarouselAromasProps) {
  const { colores } = useTema();
  const [aromas, setAromas] = useState<Aroma[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState<Set<number>>(new Set());

  // Cargar aromas de la API (maneja paginación)
  useEffect(() => {
    const cargar = async () => {
      try {
        let all: Aroma[] = [];
        let url: string | null = "/produccion/aromas/";
        while (url) {
          const response: { data: { count: number; next: string | null; results: Aroma[] } } = await api.get<{ count: number; next: string | null; results: Aroma[] }>(url);
          const results: Aroma[] = response.data.results;
          const next: string | null = response.data.next;
          all.push(...results);
          url = next ? next.replace(/\/api.*/, "") : null; // strip base URL if needed
        }
        setAromas(all.filter((a) => a.activo));
      } catch (e) {
        console.warn("Error cargando aromas:", e);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  // Auto-play solo en web (hover no existe en móvil)
  useEffect(() => {
    if (!autoPlay || Platform.OS !== "web") return;
    const id = setInterval(() => setCurrentIndex((i) => (i + 1) % aromas.length), intervalMs);
    return () => clearInterval(id);
  }, [autoPlay, intervalMs, aromas.length, currentIndex]);

  const toggleFlip = useCallback((idx: number) => {
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  if (loading) return <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.loader} />;

  const renderItem = ({ item, index }: { item: Aroma; index: number }) => {
    const isFlipped = flipped.has(index);
    const slug = item.nombre.toLowerCase().replace(/\s+/g, "_");
    const imageSource = imagenSliderAroma(slug);
    const descripcion = item.descripcion || DESCRIPCIONES[slug] || "Jabón artesanal natural.";

    return (
      <TouchableOpacity
        style={styles.cardWrapper}
        onPress={() => Platform.OS !== "web" && toggleFlip(index)}
        activeOpacity={0.95}
      >
        <View style={[styles.card, isFlipped && styles.cardFlipped]}>
          {/* CARA FRONTAL: Imagen del jabón */}
          <View style={styles.faceFront}>
            <Image
              source={imageSource}
              style={styles.image}
              resizeMode="cover"
            />
            {showTitle && (
              <View style={styles.overlay}>
                <Text style={styles.nombre}>{capitalize(item.nombre)}</Text>
              </View>
            )}
          </View>

          {/* CARA TRASERA: Texto descriptivo */}
          <View style={styles.faceBack}>
            <Text style={styles.nombre}>{capitalize(item.nombre)}</Text>
            <Text style={styles.descripcion}>{descripcion}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colores.fondo.crema }]}>
      {showTitle && <Text style={[estiloTituloTarjeta, { color: colores.texto.oscuro, marginBottom: 16 }]}>Nuestros Aromas</Text>}

      <FlatList
        data={aromas}
        keyExtractor={(item) => String(item.id_aroma)}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_W + CARD_GAP}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        onMomentumScrollEnd={({ nativeEvent }) => {
          const idx = Math.round(nativeEvent.contentOffset.x / (CARD_W + CARD_GAP));
          setCurrentIndex(Math.max(0, Math.min(idx, aromas.length - 1)));
        }}
        onScrollEndDrag={({ nativeEvent }) => {
          const idx = Math.round(nativeEvent.contentOffset.x / (CARD_W + CARD_GAP));
          setCurrentIndex(Math.max(0, Math.min(idx, aromas.length - 1)));
        }}
      />

      {/* Indicadores de página (dots) */}
      {aromas.length > 0 && (
        <View style={styles.dots} accessibility-hidden={true}>
          {aromas.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === currentIndex && styles.dotActive,
                { backgroundColor: i === currentIndex ? colores.verde.sabio : colores.borde },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", paddingHorizontal: 8 },
  loader: { marginVertical: 40 },
  listContent: { paddingHorizontal: 8, paddingVertical: 8, gap: CARD_GAP },
  cardWrapper: { width: CARD_W, height: CARD_H },
  card: {
    width: "100%",
    height: "100%",
    borderRadius: 16,
    overflow: "hidden",
    transform: [{ perspective: 1000 }],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  cardFlipped: {
    transform: [{ perspective: 1000 }, { rotateY: "180deg" }],
  },
  faceFront: {
    position: "absolute",
    width: "100%",
    height: "100%",
    backfaceVisibility: "hidden",
  },
  faceBack: {
    position: "absolute",
    width: "100%",
    height: "100%",
    backfaceVisibility: "hidden",
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    transform: [{ rotateY: "180deg" }],
  },
  image: { width: "100%", height: "100%", borderRadius: 16 },
  overlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: "rgba(29,29,27,0.7)",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  nombre: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFF",
    textAlign: "center",
    marginBottom: 8,
  },
  descripcion: {
    fontSize: 14,
    color: "#333",
    textAlign: "center",
    lineHeight: 20,
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 12, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
});