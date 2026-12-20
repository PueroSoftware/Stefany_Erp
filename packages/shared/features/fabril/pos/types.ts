// packages/shared/features/fabril/pos/types.ts
// Tipos UI + configs declarativas para Ventas/POS.
// Single Responsibility: Solo definiciones de tipos y configuración.

import type { Pedido, Venta } from "@/types/pedido";

export interface PedidoUI extends Pedido {
  cliente_nombre?: string;
  detalles?: DetalleVentaUI[];
  pagos?: PagoUI[];
  envios?: EnvioUI[];
}

export interface DetalleVentaUI {
  id_detalle_venta: number;
  id_venta?: number;
  id_carrito?: number;
  id_producto: number;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  producto_nombre?: string;
}

export interface PagoUI {
  id_pago: number;
  id_pedido: number;
  monto: string;
  metodo_pago: string;
  estado: string;
  fecha_pago: string;
  referencia: string;
}

export interface EnvioUI {
  id_envio: number;
  id_pedido: number;
  direccion: string;
  ciudad: string;
  tipo_envio: string;
  estado: string;
  fecha_envio?: string | null;
  fecha_entrega?: string | null;
  responsable: string;
  numero_pedido?: string;
}

export interface ItemCarritoPOS {
  id_producto: number;
  producto_nombre: string;
  precio: number;
  cantidad: number;
  subtotal: number;
}

// Estados pedido para badges
export const ESTADO_PEDIDO_CONFIG = {
  pendiente: { label: 'Pendiente', badge: 'amberBg', badgeText: 'amberText' },
  confirmado: { label: 'Confirmado', badge: 'blueBg', badgeText: 'blueText' },
  preparando: { label: 'Preparando', badge: 'amberBg', badgeText: 'amberText' },
  en_camino: { label: 'En Camino', badge: 'blueBg', badgeText: 'blueText' },
  entregado: { label: 'Entregado', badge: 'greenBg', badgeText: 'greenText' },
  cancelado: { label: 'Cancelado', badge: 'roseBg', badgeText: 'roseText' },
} as const;

export type EstadoPedido = keyof typeof ESTADO_PEDIDO_CONFIG;

// Estados pago para badges
export const ESTADO_PAGO_CONFIG = {
  pendiente: { label: 'Pendiente', badge: 'amberBg', badgeText: 'amberText' },
  pagado: { label: 'Pagado', badge: 'greenBg', badgeText: 'greenText' },
  rechazado: { label: 'Rechazado', badge: 'roseBg', badgeText: 'roseText' },
  reembolsado: { label: 'Reembolsado', badge: 'blueBg', badgeText: 'blueText' },
} as const;

export type EstadoPago = keyof typeof ESTADO_PAGO_CONFIG;

// Estados envío para badges
export const ESTADO_ENVIO_CONFIG = {
  pendiente: { label: 'Pendiente', badge: 'amberBg', badgeText: 'amberText' },
  en_transito: { label: 'En Tránsito', badge: 'blueBg', badgeText: 'blueText' },
  entregado: { label: 'Entregado', badge: 'greenBg', badgeText: 'greenText' },
  cancelado: { label: 'Cancelado', badge: 'roseBg', badgeText: 'roseText' },
} as const;

export type EstadoEnvio = keyof typeof ESTADO_ENVIO_CONFIG;

// Métodos de pago (valores sin tilde alineados con choices de ventas/models.py)
export const METODOS_PAGO = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia' },
  { value: 'tarjeta', label: 'Tarjeta' },
  { value: 'datafono', label: 'Datáfono' },
  { value: 'paypal', label: 'PayPal' },
] as const;

// Canales POS
export const CANALES_POS = [
  { value: 'mostrador', label: 'Mostrador' },
  { value: 'para_llevar', label: 'Para Llevar' },
  { value: 'domicilio', label: 'Domicilio' },
] as const;