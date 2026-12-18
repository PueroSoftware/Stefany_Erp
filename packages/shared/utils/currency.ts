// packages/shared/utils/currency.ts
// =====================================================================
// UTILIDADES DE MONEDA — Formato S/ PEN (Soles peruanos)
// =====================================================================

export const MONEDA_PEN = {
  simbolo: "S/",
  codigo: "PEN",
  decimales: 2,
} as const;

export const IGV_PORCENTAJE = 0.18; // 18%

/**
 * Formatea un número como moneda en soles peruanos: S/ 12.00
 */
export const formatPEN = (valor: number | null | undefined): string => {
  if (valor == null) return "S/ 0.00";
  return `S/ ${Number(valor).toFixed(2)}`;
};

/**
 * Calcula el precio con IGV aplicado: precio_base * 1.18
 */
export const precioConIGV = (precioBase: number): number => {
  return Math.round(precioBase * (1 + IGV_PORCENTAJE) * 100) / 100;
};

/**
 * Parsea un string de moneda "S/ 12.00" a número
 */
export const parsePEN = (texto: string): number => {
  return Number(texto.replace(/[^\d.,]/g, "").replace(",", "."));
};
