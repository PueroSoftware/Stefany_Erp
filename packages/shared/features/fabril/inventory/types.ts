// packages/shared/features/fabril/inventory/types.ts
// Tipos específicos del módulo Inventario (extiende tipos base).
// Single Responsibility: Solo definiciones de tipos para inventario.

import type { MateriaPrima, StockMateriaPrima } from "@/types/inventario";

// Extensiones para UI
export interface MateriaPrimaUI extends MateriaPrima {
  lotes_disponibles?: number;
  stock_total?: number;
}

export interface StockLoteUI extends StockMateriaPrima {
  insumo_nombre?: string;
}

export interface MovimientoStockUI {
  id_movimiento: number;
  id_insumo?: number;
  id_producto?: number;
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste' | 'transferencia';
  cantidad: string;
  stock_anterior: string;
  stock_nuevo: string;
  fecha_movimiento: string;
  insumo_nombre?: string;
  producto_nombre?: string;
}

export interface MermaStockUI {
  id_merma_stock: number;
  id_insumo: number;
  cantidad: string;
  fecha_vencimiento?: string | null;
  fecha_deteccion: string;
  motivo: string;
  responsable: string;
  observaciones: string;
  procesado: boolean;
  fecha_procesamiento?: string | null;
  insumo_nombre?: string;
}

// Configuración para formularios de MateriaPrima
export const MATERIA_PRIMA_CAMPOS = [
  { key: 'nombre', label: 'Nombre', type: 'text' as const, required: true },
  { key: 'id_categoria', label: 'Categoría', type: 'select' as const, required: true },
  { key: 'unidad_medida', label: 'Unidad de medida', type: 'select' as const, required: true, options: [
    { value: 'kg', label: 'kg (kilogramos)' },
    { value: 'gr', label: 'gr (gramos)' },
    { value: 'lt', label: 'lt (litros)' },
    { value: 'ml', label: 'ml (mililitros)' },
    { value: 'unidad', label: 'unidad' },
  ] },
  { key: 'stock_minimo', label: 'Stock mínimo', type: 'number' as const, required: true },
  { key: 'stock_maximo', label: 'Stock máximo', type: 'number' as const, required: true },
  { key: 'precio_promedio', label: 'Precio promedio', type: 'number' as const, required: false },
  { key: 'activo', label: 'Activo', type: 'boolean' as const, required: false },
] as const;

export const MERMA_CAMPOS = [
  { key: 'id_insumo', label: 'Materia prima', type: 'select' as const, required: true },
  { key: 'cantidad', label: 'Cantidad', type: 'number' as const, required: true },
  { key: 'motivo', label: 'Motivo', type: 'text' as const, required: true },
  { key: 'responsable', label: 'Responsable', type: 'text' as const, required: true },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea' as const, required: false },
  { key: 'fecha_vencimiento', label: 'Fecha vencimiento (opcional)', type: 'date' as const, required: false },
] as const;

// Tipos de movimiento para badges
export const TIPO_MOVIMIENTO_CONFIG = {
  entrada: { label: 'Entrada', badge: 'greenBg', badgeText: 'greenText', icon: 'arrow-down-outline' },
  salida: { label: 'Salida', badge: 'roseBg', badgeText: 'roseText', icon: 'arrow-up-outline' },
  ajuste: { label: 'Ajuste', badge: 'amberBg', badgeText: 'amberText', icon: 'construct-outline' },
  transferencia: { label: 'Transferencia', badge: 'blueBg', badgeText: 'blueText', icon: 'swap-horizontal-outline' },
} as const;

export type TipoMovimiento = keyof typeof TIPO_MOVIMIENTO_CONFIG;