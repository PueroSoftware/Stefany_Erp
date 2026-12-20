// packages/shared/features/fabril/purchases/types.ts
// Tipos UI + configs declarativas para Compras.
// Single Responsibility: Solo definiciones de tipos y configuración.

import type { Compra, Proveedor } from "@/types/inventario";

export interface CompraUI extends Compra {
  proveedor_nombre?: string;
  detalles_count?: number;
}

export interface ProveedorUI extends Proveedor {}

export interface DetalleCompraUI {
  id_detalle_compra: number;
  id_compra: number;
  id_insumo: number;
  cantidad: string;
  precio_unitario: string;
  subtotal: string;
  lote: string;
  fecha_vencimiento: string;
  observaciones: string;
  insumo_nombre?: string;
  insumo_unidad?: string;
  stock_actual?: string;
}

// Configuración formulario Proveedor
export const PROVEEDOR_CAMPOS = [
  { key: 'nombre', label: 'Nombre', type: 'text' as const, required: true },
  { key: 'ruc_ci', label: 'RUC / CI', type: 'text' as const, required: false },
  { key: 'contacto', label: 'Contacto', type: 'text' as const, required: false },
  { key: 'telefono', label: 'Teléfono', type: 'tel' as const, required: false },
  { key: 'estado', label: 'Estado', type: 'select' as const, required: true, options: ['activo', 'inactivo'] },
  { key: 'activo', label: 'Activo', type: 'boolean' as const, required: false },
] as const;

// Configuración cabecera Compra (valores sincronizados con ENUM tipo_factura en PostgreSQL/Django)
export const TIPOS_FACTURA = [
  { value: 'factura', label: 'Factura' },
  { value: 'recibo', label: 'Recibo' },
  { value: 'nota_venta', label: 'Nota de Venta' },
  { value: 'boleta', label: 'Boleta' },
] as const;

export const COMPRA_CABECERA_CAMPOS = [
  { key: 'id_proveedor', label: 'Proveedor', type: 'select' as const, required: true },
  { key: 'numero_factura', label: 'N° Factura', type: 'text' as const, required: true },
  { key: 'tipo_factura', label: 'Tipo Factura', type: 'select' as const, required: true, options: ['factura', 'recibo', 'nota_venta', 'boleta'] },
] as const;

// Configuración líneas DetalleCompra
export const DETALLE_COMPRA_CAMPOS = [
  { key: 'id_insumo', label: 'Materia Prima', type: 'select' as const, required: true },
  { key: 'cantidad', label: 'Cantidad', type: 'number' as const, required: true, min: 0.01 },
  { key: 'precio_unitario', label: 'Precio Unitario', type: 'number' as const, required: true, min: 0 },
  { key: 'lote', label: 'Lote', type: 'text' as const, required: false },
  { key: 'fecha_vencimiento', label: 'Vencimiento', type: 'date' as const, required: false },
  { key: 'observaciones', label: 'Observaciones', type: 'textarea' as const, required: false },
] as const;

// Estados compra para badges (sincronizados con ENUM estado_compra)
export const ESTADO_COMPRA_CONFIG = {
  pendiente: { label: 'Pendiente', badge: 'amberBg', badgeText: 'amberText' },
  recibida: { label: 'Recibida', badge: 'greenBg', badgeText: 'greenText' },
  parcial: { label: 'Parcial', badge: 'amberBg', badgeText: 'amberText' },
  cancelada: { label: 'Cancelada', badge: 'roseBg', badgeText: 'roseText' },
} as const;

export type EstadoCompra = keyof typeof ESTADO_COMPRA_CONFIG;
