// packages/shared/features/fabril/pos/api/pos.api.ts
// Capa HTTP pura (Facade Pattern) para Ventas/POS.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.

import { api } from "@/api/client";
import type { PedidoUI, PagoUI, EnvioUI, DetalleVentaUI, ItemCarritoPOS } from "../types";

export interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const extraerResultados = <T>(respuesta: RespuestaPaginada<T> | T[]): T[] => {
  if (Array.isArray(respuesta)) return respuesta;
  return respuesta.results ?? [];
};

const buildQuery = (params: Record<string, unknown>): string => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.append(k, String(v));
  });
  return search.toString() ? `?${search.toString()}` : '';
};

// ── Pedidos ──────────────────────────────────────────────────────────────

export const listarPedidos = async (opciones?: {
  page?: number;
  search?: string;
  estado?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  page_size?: number;
}): Promise<RespuestaPaginada<PedidoUI>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    estado: opciones?.estado,
    fecha_desde: opciones?.fecha_desde,
    fecha_hasta: opciones?.fecha_hasta,
  });
  const response = await api.get<RespuestaPaginada<PedidoUI>>(`/ventas/pedidos/${query}`);
  return response.data;
};

export const obtenerPedido = async (id: number): Promise<PedidoUI> => {
  const response = await api.get<PedidoUI>(`/ventas/pedidos/${id}/`);
  return response.data;
};

export const crearPedido = async (data: {
  id_usuario: number;
  metodo_pago: string;
  estado_pago?: string;
  contacto_envio?: string;
}): Promise<PedidoUI> => {
  const response = await api.post<PedidoUI>('/ventas/pedidos/', data);
  return response.data;
};

export const cambiarEstadoPedido = async (id: number, estado: string): Promise<PedidoUI> => {
  const response = await api.patch<PedidoUI>(`/ventas/pedidos/${id}/`, { estado });
  return response.data;
};

// ── Detalles de Venta ────────────────────────────────────────────────────

export const listarDetallesVenta = async (id_venta: number): Promise<DetalleVentaUI[]> => {
  const response = await api.get<RespuestaPaginada<DetalleVentaUI> | DetalleVentaUI[]>(
    '/ventas/detalles-venta/',
    { params: { id_venta } }
  );
  return extraerResultados(response.data);
};

// ── Carrito (líneas pedido) ──────────────────────────────────────────────

export const crearLineaCarrito = async (data: {
  id_pedido: number;
  id_producto: number;
  cantidad: number;
  precio_unitario: number;
}): Promise<DetalleVentaUI> => {
  const response = await api.post<DetalleVentaUI>('/ventas/carritos/', data);
  return response.data;
};

// ── Pagos ────────────────────────────────────────────────────────────────

export const listarPagos = async (id_pedido?: number): Promise<PagoUI[]> => {
  const response = await api.get<RespuestaPaginada<PagoUI> | PagoUI[]>(
    '/ventas/pagos/',
    { params: id_pedido ? { id_pedido } : {} }
  );
  return extraerResultados(response.data);
};

export const crearPago = async (data: {
  id_pedido: number;
  monto: number;
  metodo_pago: string;
  referencia?: string;
}): Promise<PagoUI> => {
  const response = await api.post<PagoUI>('/ventas/pagos/', data);
  return response.data;
};

export const confirmarPago = async (id: number): Promise<PagoUI> => {
  const response = await api.patch<PagoUI>(`/ventas/pagos/${id}/`, { estado: 'pagado' });
  return response.data;
};

// ── Envíos ───────────────────────────────────────────────────────────────

export const listarEnvios = async (opciones?: {
  id_pedido?: number;
  page?: number;
  page_size?: number;
  estado?: string;
}): Promise<RespuestaPaginada<EnvioUI>> => {
  const query = buildQuery({
    id_pedido: opciones?.id_pedido,
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    estado: opciones?.estado,
  });
  const response = await api.get<RespuestaPaginada<EnvioUI>>(`/ventas/envios/${query}`);
  return response.data;
};

export const crearEnvio = async (data: {
  id_pedido: number;
  direccion: string;
  ciudad: string;
  tipo_envio: string;
  responsable?: string;
}): Promise<EnvioUI> => {
  const response = await api.post<EnvioUI>('/ventas/envios/', data);
  return response.data;
};

export const actualizarEnvio = async (id: number, data: Partial<EnvioUI>): Promise<EnvioUI> => {
  const response = await api.patch<EnvioUI>(`/ventas/envios/${id}/`, data);
  return response.data;
};

// ── Ventas ───────────────────────────────────────────────────────────────

export const listarVentas = async (): Promise<RespuestaPaginada<any> | any[]> => {
  const response = await api.get('/ventas/ventas/');
  return response.data;
};
