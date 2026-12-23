// src/tema/colores.ts
// =====================================================================
// TOKENS DE COLOR — Fuente única de verdad para toda la app.
// Alineados al modelo docs/tienda_online_cat_logo.html (tema light).
// Cada componente importa `colores` en vez de escribir hex sueltos.
// `as const` congela los valores y da tipado literal (autocompletado).
// =====================================================================

export const colores = {
  // ---- Fondos (modelo: background / surface) ----
  fondo: {
    blanco: '#FFFFFF', // light-background — sin cambio
    crema: '#FBF9F6',  // light-surface — era #FAF8F5
  },

  // ---- Verdes de marca (modelo: primaryContainer / secondaryContainer) ----
  verde: {
    sabio: '#2F3E3B', // light-primary-container — era #6B8E5A (acentos, spinner, menú)
    menta: '#DEE4E1', // light-secondary-container — era #C9E4D4 (chips, avatares)
  },

  // ---- Acentos (modelo: primary / secondary / tertiary) ----
  acento: {
    miel: '#2F3E3B',    // era #FDD750 — carrito flotante = primaryContainer del modelo
    citrico: '#192825', // era #FA9909 — texto oscuro legible sobre tinte claro
    floral: '#5A605E',  // era #E8A0BF — light-secondary (badges, chips)
    // cafe ELIMINADA: sin usos en todo el repo
  },

  // insigniaDorada y cristal ELIMINADAS: sin usos en todo el repo

  // ---- Textos (modelo: onSurface / onSurfaceVariant / inverseOnSurface) ----
  texto: {
    oscuro: '#1B1C1A',   // light-on-surface — era #1A1A1A
    atenuado: '#424846', // light-on-surface-variant — era #555555
    claro: '#F2F0ED',    // light-inverse-on-surface — era #FAF8F5
  },

  // ---- Footer (modelo: inverseSurface / inversePrimary) ----
  piePagina: '#263331',      // light-inverse-surface — era #1A1A1A
  iconoPiePagina: '#B9CAC6', // light-inverse-primary — era #6B8E5A

  // ---- Utilidades ----
  borde: '#C2C8C5', // light-outline-variant — era #E0E0E0
  superficieBaja: '#F5F3F0', // surface-container-low — placeholder de imágenes del modelo
  error: '#BA1A1A',          // light-error — texto de error del modelo
} as const;

// Tipo derivado para tipar un color si hiciera falta en props.
export type TipoColor = typeof colores[keyof typeof colores];
