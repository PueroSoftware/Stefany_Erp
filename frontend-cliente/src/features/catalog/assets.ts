// src/features/catalog/assets.ts
// =====================================================================
// MAPA DE ASSETS DEL CATÁLOGO — Single Source of Truth para imágenes.
// Patrón: Module Pattern (IIFE/Object) con require() estáticos.
// Todas las imágenes usan `require()` para que Metro/Expo las incluya en el bundle.
// No se usan rutas string (uri) para assets locales — eso rompe en build web.
// =====================================================================

import { ImageSourcePropType } from "react-native";
import type { ProductoCatalogo } from "@stefany/shared";

// ---- PRODUCTOS (assets/product/) ----
// Mapa por nombre exacto del producto (como viene del backend)
// Desde src/features/catalog/assets.ts -> src/assets/product/ = ../../assets/product/
const PRODUCTO_POR_NOMBRE: Record<string, ImageSourcePropType> = {
  "Jabón 100 g":   require("../../assets/product/p_100gr.png"),
  "Jabón 75 g":    require("../../assets/product/p_75gr.png"),
  "Kit Animalitos": require("../../assets/product/p_animalitos.png"),
  "Kit Huellitas": require("../../assets/product/p_huellitas.png"),
  "Kit Piecitos":  require("../../assets/product/p_piecitos.png"),
};

// Mapa por peso/código (fallback si no coincide nombre)
const PRODUCTO_POR_PESO: Record<string, ImageSourcePropType> = {
  "100g": require("../../assets/product/p_100gr.png"),
  "75g":  require("../../assets/product/p_75gr.png"),
  "50g":  require("../../assets/product/p_50gr.png"),
  "kit_animalito_75g": require("../../assets/product/p_animalitos.png"),
  "kit_huellita_75g":  require("../../assets/product/p_huellitas.png"),
  "kit_piecito_60gr":  require("../../assets/product/p_piecitos.png"),
};

const PRODUCTO_PLACEHOLDER = require("../../assets/product/p_100gr.png");

// ---- AROMAS / SLIDER (assets/sliders/) ----
// Mapa require() por slug de aroma (clave = nombre en minúsculas con _)
// Estructura esperada: assets/sliders/${slug}/${slug}-1.jpg
// Todas las subcarpetas existen con 4+ imágenes cada una.

const SLIDER_IMAGES: Record<string, ImageSourcePropType> = {
  // Aromas con subcarpeta (estructura correcta)
  // Desde src/features/catalog/assets.ts -> src/assets/sliders/ = ../../assets/sliders/
  aloe_vera:        require("../../assets/sliders/aloe_vera/aloe_vera-1.jpg"),
  arroz:            require("../../assets/sliders/arroz/arroz-1.jpg"),
  avena:            require("../../assets/sliders/avena/avena-1.jpg"),
  canela:           require("../../assets/sliders/canela/canela-1.jpg"),
  carbon_activo:    require("../../assets/sliders/carbon_activo/carbon_activo-1.jpg"),
  cereza:           require("../../assets/sliders/cereza/cereza-1.jpg"),
  coco:             require("../../assets/sliders/coco/coco-1.jpg"),
  dolce_gabanna:    require("../../assets/sliders/dolce_gabanna/dolce_gabanna-1.jpg"),
  floral:           require("../../assets/sliders/floral/floral-1.jpg"),
  invictus:         require("../../assets/sliders/invictus/invictus-1.jpg"),
  jockey_club:      require("../../assets/sliders/jockey_club/jockey_club-1.jpg"),
  kaiakaero:        require("../../assets/sliders/kaiakaero/kaiakaero-1.jpg"),
  kaiakcitrus:      require("../../assets/sliders/kaiakcitrus/kaiakcitrus-1.jpg"),
  lavanda:          require("../../assets/sliders/lavanda/lavanda-1.jpg"),
  limon:            require("../../assets/sliders/limon/limon-1.jpg"),
  lumbre:           require("../../assets/sliders/lumbre/lumbre-1.jpg"),
  manzana:          require("../../assets/sliders/manzana/manzana-1.jpg"),
  manzanilla:       require("../../assets/sliders/manzanilla/manzanilla-1.jpg"),
  maracuya:         require("../../assets/sliders/maracuya/maracuya-1.jpg"),
  matico:           require("../../assets/sliders/matico/matico-1.jpg"),
  naranja:          require("../../assets/sliders/naranja/naranja-1.jpg"),
  pino_silvestre:   require("../../assets/sliders/pino_silvestre/pino_silvestre-1.jpg"),
  romero:           require("../../assets/sliders/romero/romero-1.jpg"),
  rosa:             require("../../assets/sliders/rosa/rosa-1.jpg"),
  vainilla:         require("../../assets/sliders/vainilla/vainilla-1.jpg"),
};

/**
 * Prioriza la imagen propia del producto; si el nombre incluye un aroma,
 * usa su fotografía antes de recurrir al fallback por presentación.
 */
export function imagenProducto(p: { nombre?: string; peso?: string | null }): ImageSourcePropType {
  if (p.nombre && PRODUCTO_POR_NOMBRE[p.nombre]) return PRODUCTO_POR_NOMBRE[p.nombre];

  const nombreNormalizado = (p.nombre ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const aroma = Object.keys(SLIDER_IMAGES).find((slug) =>
    ` ${nombreNormalizado} `.includes(` ${slug.replace(/_/g, " ")} `),
  );
  if (aroma) return SLIDER_IMAGES[aroma];
  if (p.peso && PRODUCTO_POR_PESO[p.peso]) return PRODUCTO_POR_PESO[p.peso];
  return PRODUCTO_PLACEHOLDER;
}

/** Placeholder genérico para aromas sin imagen mapeada */
const SLIDER_PLACEHOLDER = require("../../assets/sliders/lavanda/lavanda-1.jpg");

/**
 * Obtiene la imagen del slider para un aroma por slug.
 * 
 * @param slug Nombre del aroma en minúsculas (ej: "lavanda", "carbon_activo")
 * @returns ImageSourcePropType (require() result)
 */
export function imagenSliderAroma(slug: string): ImageSourcePropType {
  const key = slug.toLowerCase().replace(/\s+/g, "_");
  return SLIDER_IMAGES[key] ?? SLIDER_PLACEHOLDER;
}

/**
 * Obtiene múltiples imágenes para un aroma (para futuras galerías).
 * Actualmente retorna solo la primera; extensible a array.
 */
export function imagenesSliderAroma(slug: string): ImageSourcePropType[] {
  const key = slug.toLowerCase().replace(/\s+/g, "_");
  const img = SLIDER_IMAGES[key] ?? SLIDER_PLACEHOLDER;
  return [img];
}

// ---- EXPORTS ADICIONALES PARA COMPATIBILIDAD ----
// Re-export types para consumidores
export type { ProductoCatalogo } from "@stefany/shared";