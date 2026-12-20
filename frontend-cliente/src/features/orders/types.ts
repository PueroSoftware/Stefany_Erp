// src/features/orders/types.ts
// Tipos del dominio Órdenes/Pagos/Entregas — Single Source of Truth.
// Alineado con backend: Pago (declaración cliente), Envio (fabril), Pedido (historial).

// Valores sin tilde sincronizados con choices de backend/ventas/models.py
export type MetodoPago = "efectivo" | "transferencia" | "tarjeta" | "paypal" | "datafono";

/** Payload para declarar pago (POST /ventas/pagos/) */
export interface PagoPayload {
  id_pedido: number;
  metodo_pago: MetodoPago;
  referencia: string;
  monto: string;
  comprobante_url: string;
  observaciones: string;
}

/** Respuesta de pago creado (estado siempre 'pendiente' al crear) */
export interface PagoCreado {
  id_pago: number;
  id_pedido: number;
  fecha_pago: string;
  metodo_pago: MetodoPago;
  referencia: string;
  monto: string;
  estado: "pendiente" | "confirmado" | "rechazado";
  comprobante_url: string;
  observaciones: string;
}

/** Envío/Entrega (GET /ventas/envios/?id_pedido=) */
export interface Envio {
  id_envio: number;
  id_pedido: number;
  direccion: string;
  ciudad: string;
  telefono_contacto: string;
  tipo_envio: string;
  costo_envio: string;
  fecha_envio: string | null;
  fecha_entrega_estimada: string | null;
  fecha_entrega_real: string | null;
  estado: "pendiente" | "enviado" | "entregado" | "cancelado" | "devuelto";
  tracking_number: string;
  observaciones: string;
}

/** Pedido en historial (GET /ventas/pedidos/) */
export interface PedidoHistorial {
  id_pedido: number;
  numero_pedido: string;
  fecha_pedido: string;
  estado: string;
  metodo_pago: string;
  estado_pago: string;
  total: string;
  activo: boolean;
}

export interface PedidosResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PedidoHistorial[];
}

/** Parámetros de navegación para pantallas de órdenes */
export interface PagoParams {
  numero_pedido: string;
  total: string;
}

export interface EntregaParams {
  numero_pedido: string;
}

export interface HistoryParams {
  // sin parámetros extra
}