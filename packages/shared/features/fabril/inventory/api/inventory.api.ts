// packages/shared/features/fabril/inventory/api/inventory.api.ts
// Capa HTTP pura (Facade Pattern) para Inventario.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.
// Dependency Inversion: Usa cliente Axios compartido (@stefany/shared/api/client).

import { api } from "@/api/client";
import type { MateriaPrima, StockMateriaPrima } from "@/types/inventario";
import type { MovimientoStockUI, MermaStockUI } from "../types";

export interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Extrae array plano de respuesta paginada DRF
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

// ── Materias Primas ────────────────────────────────────────────────────────

export const listarMateriasPrimas = async (opciones?: {
  page?: number;
  search?: string;
  activo?: boolean;
  page_size?: number;
}): Promise<RespuestaPaginada<MateriaPrima>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    activo: opciones?.activo,
  });
  const response = await api.get<RespuestaPaginada<MateriaPrima>>(`/inventario/materias-primas/${query}`);
  return response.data;
};

export const obtenerMateriaPrima = async (id: number): Promise<MateriaPrima> => {
  const response = await api.get<MateriaPrima>(`/inventario/materias-primas/${id}/`);
  return response.data;
};

export const crearMateriaPrima = async (data: Partial<MateriaPrima>): Promise<MateriaPrima> => {
  const response = await api.post<MateriaPrima>('/inventario/materias-primas/', data);
  return response.data;
};

export const actualizarMateriaPrima = async (id: number, data: Partial<MateriaPrima>): Promise<MateriaPrima> => {
  const response = await api.patch<MateriaPrima>(`/inventario/materias-primas/${id}/`, data);
  return response.data;
};

export const eliminarMateriaPrima = async (id: number): Promise<void> => {
  await api.delete(`/inventario/materias-primas/${id}/`);
};

// ── Stock / Lotes ──────────────────────────────────────────────────────────

export const listarStock = async (opciones?: {
  id_insumo?: number;
  page?: number;
  page_size?: number;
  estado?: string;
}): Promise<RespuestaPaginada<StockMateriaPrima>> => {
  const query = buildQuery({
    id_insumo: opciones?.id_insumo,
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 50,
    estado: opciones?.estado,
  });
  const response = await api.get<RespuestaPaginada<StockMateriaPrima>>(`/inventario/stock-materias-primas/${query}`);
  return response.data;
};

// ── Movimientos Stock ──────────────────────────────────────────────────────

export const listarMovimientos = async (opciones?: {
  id_insumo?: number;
  id_producto?: number;
  tipo_movimiento?: string;
  page?: number;
  page_size?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
}): Promise<RespuestaPaginada<MovimientoStockUI>> => {
  const query = buildQuery({
    id_insumo: opciones?.id_insumo,
    id_producto: opciones?.id_producto,
    tipo_movimiento: opciones?.tipo_movimiento,
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 50,
    fecha_desde: opciones?.fecha_desde,
    fecha_hasta: opciones?.fecha_hasta,
  });
  const response = await api.get<RespuestaPaginada<MovimientoStockUI>>(`/inventario/movimientos-stock/${query}`);
  return response.data;
};

// ── Mermas Stock ───────────────────────────────────────────────────────────

export const listarMermas = async (opciones?: {
  id_insumo?: number;
  page?: number;
  page_size?: number;
  procesado?: boolean;
}): Promise<RespuestaPaginada<MermaStockUI>> => {
  const query = buildQuery({
    id_insumo: opciones?.id_insumo,
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    procesado: opciones?.procesado,
  });
  const response = await api.get<RespuestaPaginada<MermaStockUI>>(`/inventario/mermas-stock/${query}`);
  return response.data;
};

export const crearMerma = async (data: Partial<MermaStockUI>): Promise<MermaStockUI> => {
  const response = await api.post<MermaStockUI>('/inventario/mermas-stock/', data);
  return response.data;
};

export const procesarMerma = async (id: number): Promise<MermaStockUI> => {
  const response = await api.patch<MermaStockUI>(`/inventario/mermas-stock/${id}/`, { procesado: true });
  return response.data;
};