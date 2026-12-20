// packages/shared/features/fabril/purchases/api/purchases.api.ts
// Capa HTTP pura (Facade Pattern) para Compras.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.
// Dependency Inversion: Usa cliente Axios compartido (@stefany/shared/api/client).

import { api } from "@/api/client";
import type { Compra, Proveedor } from "@/types/inventario";
import type { DetalleCompraUI, CompraUI } from "../types";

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

// ── Proveedores ──────────────────────────────────────────────────────────

export const listarProveedores = async (opciones?: {
  page?: number;
  search?: string;
  activo?: boolean;
  page_size?: number;
}): Promise<RespuestaPaginada<Proveedor>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    activo: opciones?.activo,
  });
  const response = await api.get<RespuestaPaginada<Proveedor>>(`/compras/proveedores/${query}`);
  return response.data;
};

export const obtenerProveedor = async (id: number): Promise<Proveedor> => {
  const response = await api.get<Proveedor>(`/compras/proveedores/${id}/`);
  return response.data;
};

export const crearProveedor = async (data: Partial<Proveedor>): Promise<Proveedor> => {
  const response = await api.post<Proveedor>('/compras/proveedores/', data);
  return response.data;
};

export const actualizarProveedor = async (id: number, data: Partial<Proveedor>): Promise<Proveedor> => {
  const response = await api.patch<Proveedor>(`/compras/proveedores/${id}/`, data);
  return response.data;
};

export const eliminarProveedor = async (id: number): Promise<void> => {
  await api.delete(`/compras/proveedores/${id}/`);
};

// ── Compras (cabecera) ───────────────────────────────────────────────────

export const listarCompras = async (opciones?: {
  page?: number;
  id_proveedor?: number;
  estado?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  page_size?: number;
}): Promise<RespuestaPaginada<CompraUI>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    id_proveedor: opciones?.id_proveedor,
    estado: opciones?.estado,
    fecha_desde: opciones?.fecha_desde,
    fecha_hasta: opciones?.fecha_hasta,
  });
  const response = await api.get<RespuestaPaginada<CompraUI>>(`/compras/compras/${query}`);
  return response.data;
};

export const obtenerCompra = async (id: number): Promise<CompraUI> => {
  const response = await api.get<CompraUI>(`/compras/compras/${id}/`);
  return response.data;
};

// ── Detalles de Compra ───────────────────────────────────────────────────

export const listarDetallesCompra = async (id_compra: number): Promise<DetalleCompraUI[]> => {
  const response = await api.get<RespuestaPaginada<DetalleCompraUI> | DetalleCompraUI[]>(
    `/compras/detalles-compra/`,
    { params: { id_compra } }
  );
  return extraerResultados(response.data);
};

export const obtenerDetalleCompra = async (id: number): Promise<DetalleCompraUI> => {
  const response = await api.get<DetalleCompraUI>(`/compras/detalles-compra/${id}/`);
  return response.data;
};

// ── Registrar Compra (transaccional) ─────────────────────────────────────

export interface DetalleCompraInput {
  id_insumo: number;
  cantidad: number;
  precio_unitario: number;
  lote?: string;
  fecha_vencimiento?: string;
  observaciones?: string;
}

export interface RegistrarCompraInput {
  id_proveedor: number;
  numero_factura: string;
  tipo_factura: string;
  detalles: DetalleCompraInput[];
}

export const registrarCompra = async (data: RegistrarCompraInput): Promise<CompraUI> => {
  const response = await api.post<CompraUI>('/compras/sp/registrar-compra/', data);
  return response.data;
};

// ── Cancelar Compra ──────────────────────────────────────────────────────

export const cancelarCompra = async (id: number): Promise<CompraUI> => {
  const response = await api.patch<CompraUI>(`/compras/compras/${id}/`, { estado: 'cancelada' });
  return response.data;
};

// ── Recibir Compra (marcar como recibida) ────────────────────────────────

export const recibirCompra = async (id: number): Promise<CompraUI> => {
  const response = await api.patch<CompraUI>(`/compras/compras/${id}/`, { estado: 'recibida' });
  return response.data;
};