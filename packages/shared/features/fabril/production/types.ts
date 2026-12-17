// packages/shared/features/fabril/production/types.ts
// Tipos UI + configs declarativas para Producción.
// Single Responsibility: Solo definiciones de tipos y configuración.

import type { ProductoTerminado } from "@/types/producto";
import type { OrdenProduccion, MateriaPrima } from "@/types/inventario";

export interface ProductoTerminadoUI extends ProductoTerminado {
  presentacion_nombre?: string;
  aroma_nombre?: string;
  color_nombre?: string;
  imagen_url?: string;
}

export interface FormulaUI {
  id_formula: number;
  id_producto: number;
  id_insumo: number;
  cantidad: string;
  insumo_nombre?: string;
  insumo_unidad?: string;
  costo_insumo?: string;
  subtotal?: string;
}

export interface OrdenProduccionUI extends OrdenProduccion {
  producto_nombre?: string;
  producto_imagen?: string;
  responsable_nombre?: string;
  fases?: FaseProduccionUI[];
  insumos_consumidos?: InsumoConsumidoUI[];
  mermas?: MermaProduccionUI[];
}

export interface FaseProduccionUI {
  id_fase: number;
  id_orden: number;
  nombre_fase: string;
  orden: number;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  estado: string;
  observaciones: string;
}

export interface InsumoConsumidoUI {
  id_detalle_fase: number;
  id_fase: number;
  id_insumo: number;
  cantidad_requerida: string;
  cantidad_utilizada: string;
  insumo_nombre?: string;
  insumo_unidad?: string;
}

export interface MermaProduccionUI {
  id_merma_produccion: number;
  id_orden: number;
  id_insumo: number;
  cantidad: string;
  motivo: string;
  responsable: string;
  observaciones: string;
  fecha_deteccion: string;
  procesado: boolean;
  fecha_procesamiento?: string | null;
  insumo_nombre?: string;
  orden_numero?: string;
}

export interface SeguimientoProduccionUI {
  id_seguimiento: number;
  id_orden: number;
  fecha: string;
  evento: string;
  descripcion: string;
  responsable: string;
  observaciones: string;
}

// Configuración formulario Producto Terminado
export const PRODUCTO_CAMPOS = [
  { key: 'nombre', label: 'Nombre', type: 'text' as const, required: true },
  { key: 'id_presentacion', label: 'Presentación', type: 'select' as const, required: true },
  { key: 'id_aroma', label: 'Aroma', type: 'select' as const, required: false },
  { key: 'id_color', label: 'Color', type: 'select' as const, required: false },
  { key: 'precio_venta', label: 'Precio Venta', type: 'number' as const, required: true, min: 0 },
  { key: 'stock_minimo', label: 'Stock Mínimo', type: 'number' as const, required: true, min: 0 },
  { key: 'imagen', label: 'Imagen (URL R2)', type: 'text' as const, required: false },
  { key: 'activo', label: 'Activo', type: 'boolean' as const, required: false },
] as const;

// Configuración formulario Fórmula
export const FORMULA_CAMPOS = [
  { key: 'id_insumo', label: 'Materia Prima', type: 'select' as const, required: true },
  { key: 'cantidad', label: 'Cantidad', type: 'number' as const, required: true, min: 0.01 },
] as const;

// Configuración cabecera Orden de Producción
export const ORDEN_CABECERA_CAMPOS = [
  { key: 'id_producto', label: 'Producto Terminado', type: 'select' as const, required: true },
  { key: 'cantidad_producir', label: 'Cantidad a Producir', type: 'number' as const, required: true, min: 1 },
  { key: 'fecha_programada', label: 'Fecha Programada', type: 'date' as const, required: true },
  { key: 'prioridad', label: 'Prioridad', type: 'select' as const, required: true, options: ['baja', 'normal', 'alta', 'urgente'] },
  { key: 'responsable', label: 'Responsable', type: 'text' as const, required: true },
] as const;

// Configuración formulario Merma Producción
export const MERMA_PRODUCCION_CAMPOS = [
  { key: 'id_insumo', label: 'Materia Prima', type: 'select' as const, required: true },
  { key: 'cantidad', label: 'Cantidad', type: 'number' as const, required: true, min: 0.01 },
  { key: 'motivo', label: 'Motivo', type: 'text' as const, required: true },
  { key: 'responsable', label: 'Responsable', type: 'text' as const, required: true },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea' as const, required: false },
] as const;

// Configuración formulario Seguimiento
export const SEGUIMIENTO_CAMPOS = [
  { key: 'evento', label: 'Evento', type: 'text' as const, required: true },
  { key: 'descripcion', label: 'Descripción', type: 'textarea' as const, required: true },
  { key: 'responsable', label: 'Responsable', type: 'text' as const, required: true },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea' as const, required: false },
] as const;

// Estados orden para badges
export const ESTADO_ORDEN_CONFIG = {
  pendiente: { label: 'Pendiente', badge: 'amberBg', badgeText: 'amberText' },
  en_proceso: { label: 'En Proceso', badge: 'blueBg', badgeText: 'blueText' },
  completada: { label: 'Completada', badge: 'greenBg', badgeText: 'greenText' },
  cancelada: { label: 'Cancelada', badge: 'roseBg', badgeText: 'roseText' },
} as const;

export type EstadoOrden = keyof typeof ESTADO_ORDEN_CONFIG;

// Fases de producción estándar
export const FASES_PRODUCCION = [
  { id: 1, nombre: 'Preparación', orden: 1 },
  { id: 2, nombre: 'Mezclado', orden: 2 },
  { id: 6, nombre: 'Empaque', orden: 3 },
] as const;

export type FaseProduccion = typeof FASES_PRODUCCION[number];