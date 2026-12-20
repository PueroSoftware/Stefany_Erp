// packages/shared/features/fabril/production/api/production.api.ts
// Capa HTTP pura (Facade Pattern) para Producción.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.
// Dependency Inversion: Usa cliente Axios compartido (@stefany/shared/api/client).

import { api } from "@/api/client";
import type { ProductoTerminado } from "@/types/producto";
import type { OrdenProduccion, MateriaPrima } from "@/types/inventario";
import type {
  ProductoTerminadoUI,
  FormulaUI,
  OrdenProduccionUI,
  FaseProduccionUI,
  InsumoConsumidoUI,
  MermaProduccionUI,
  SeguimientoProduccionUI,
} from "../types";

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

// ── Productos Terminados ─────────────────────────────────────────────────

export const listarProductosTerminados = async (opciones?: {
  page?: number;
  search?: string;
  activo?: boolean;
  page_size?: number;
}): Promise<RespuestaPaginada<ProductoTerminadoUI>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    activo: opciones?.activo,
  });
  const response = await api.get<RespuestaPaginada<ProductoTerminadoUI>>(`/produccion/productos-terminados/${query}`);
  return response.data;
};

export const obtenerProductoTerminado = async (id: number): Promise<ProductoTerminadoUI> => {
  const response = await api.get<ProductoTerminadoUI>(`/produccion/productos-terminados/${id}/`);
  return response.data;
};

export interface ProductoTerminadoPayload {
  nombre: string;
  id_presentacion: number;
  id_aroma?: number;
  id_color?: number;
  precio_venta: string;
  stock_minimo: number;
  imagen?: string;
  activo: boolean;
}

export const crearProductoTerminado = async (data: ProductoTerminadoPayload): Promise<ProductoTerminadoUI> => {
  const response = await api.post<ProductoTerminadoUI>('/produccion/productos-terminados/', data);
  return response.data;
};

export const actualizarProductoTerminado = async (id: number, data: ProductoTerminadoPayload): Promise<ProductoTerminadoUI> => {
  const response = await api.patch<ProductoTerminadoUI>(`/produccion/productos-terminados/${id}/`, data);
  return response.data;
};

export const eliminarProductoTerminado = async (id: number): Promise<void> => {
  await api.delete(`/produccion/productos-terminados/${id}/`);
};

// ── Fórmulas ─────────────────────────────────────────────────────────────

export const listarFormulas = async (id_producto: number): Promise<FormulaUI[]> => {
  const response = await api.get<RespuestaPaginada<FormulaUI> | FormulaUI[]>(
    `/produccion/formula-producto/`,
    { params: { id_producto } }
  );
  return extraerResultados(response.data);
};

export const obtenerFormula = async (id: number): Promise<FormulaUI> => {
  const response = await api.get<FormulaUI>(`/produccion/formula-producto/${id}/`);
  return response.data;
};

export const crearFormula = async (data: { id_producto: number; id_insumo: number; cantidad: number }): Promise<FormulaUI> => {
  const response = await api.post<FormulaUI>('/produccion/formula-producto/', data);
  return response.data;
};

export const actualizarFormula = async (id: number, data: { cantidad: number }): Promise<FormulaUI> => {
  const response = await api.patch<FormulaUI>(`/produccion/formula-producto/${id}/`, data);
  return response.data;
};

export const eliminarFormula = async (id: number): Promise<void> => {
  await api.delete(`/produccion/formula-producto/${id}/`);
};

// ── Órdenes de Producción ────────────────────────────────────────────────

export const listarOrdenesProduccion = async (opciones?: {
  page?: number;
  id_producto?: number;
  estado?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  page_size?: number;
}): Promise<RespuestaPaginada<OrdenProduccionUI>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    id_producto: opciones?.id_producto,
    estado: opciones?.estado,
    fecha_desde: opciones?.fecha_desde,
    fecha_hasta: opciones?.fecha_hasta,
  });
  const response = await api.get<RespuestaPaginada<OrdenProduccionUI>>(`/produccion/ordenes-produccion/${query}`);
  return response.data;
};

export const obtenerOrdenProduccion = async (id: number): Promise<OrdenProduccionUI> => {
  const response = await api.get<OrdenProduccionUI>(`/produccion/ordenes-produccion/${id}/`);
  return response.data;
};

// ── Registrar Producción (transaccional) ─────────────────────────────────

export interface RegistrarProduccionInput {
  id_producto: number;
  cantidad_producir: number;
  fecha_programada: string;
  prioridad: string;
  responsable: string;
  detalles_fase: Array<{
    nombre_fase: string;
    orden: number;
    insumos: Array<{
      id_insumo: number;
      cantidad_requerida: number;
      cantidad_utilizada: number;
    }>;
  }>;
}

export const registrarProduccion = async (data: RegistrarProduccionInput): Promise<OrdenProduccionUI> => {
  const response = await api.post<OrdenProduccionUI>('/produccion/sp/registrar-produccion/', data);
  return response.data;
};

// ── Detalles de Fase de Producción ───────────────────────────────────────

export const listarDetallesFase = async (id_fase: number): Promise<InsumoConsumidoUI[]> => {
  const response = await api.get<RespuestaPaginada<InsumoConsumidoUI> | InsumoConsumidoUI[]>(
    `/produccion/detalles-fase-produccion/`,
    { params: { id_fase } }
  );
  return extraerResultados(response.data);
};

export const listarFasesOrden = async (id_orden: number): Promise<FaseProduccionUI[]> => {
  const response = await api.get<RespuestaPaginada<FaseProduccionUI> | FaseProduccionUI[]>(
    `/produccion/detalles-fase-produccion/`,
    { params: { id_orden } }
  );
  return extraerResultados(response.data);
};

// ── Mermas de Producción ─────────────────────────────────────────────────

export const listarMermasProduccion = async (opciones?: {
  id_orden?: number;
  page?: number;
  page_size?: number;
  procesado?: boolean;
}): Promise<RespuestaPaginada<MermaProduccionUI>> => {
  const query = buildQuery({
    id_orden: opciones?.id_orden,
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    procesado: opciones?.procesado,
  });
  const response = await api.get<RespuestaPaginada<MermaProduccionUI>>(`/produccion/mermas-produccion/${query}`);
  return response.data;
};

export const crearMermaProduccion = async (data: {
  id_orden: number;
  id_insumo: number;
  cantidad: number;
  motivo: string;
  responsable: string;
  observaciones?: string;
}): Promise<MermaProduccionUI> => {
  const response = await api.post<MermaProduccionUI>('/produccion/mermas-produccion/', data);
  return response.data;
};

export const procesarMermaProduccion = async (id: number): Promise<MermaProduccionUI> => {
  const response = await api.patch<MermaProduccionUI>(`/produccion/mermas-produccion/${id}/`, { procesado: true });
  return response.data;
};

// ── Seguimiento de Producción ────────────────────────────────────────────

export const listarSeguimientos = async (id_orden: number): Promise<SeguimientoProduccionUI[]> => {
  const response = await api.get<RespuestaPaginada<SeguimientoProduccionUI> | SeguimientoProduccionUI[]>(
    `/produccion/seguimientos-produccion/`,
    { params: { id_orden } }
  );
  return extraerResultados(response.data);
};

export const crearSeguimiento = async (data: {
  id_orden: number;
  evento: string;
  descripcion: string;
  responsable: string;
  observaciones?: string;
}): Promise<SeguimientoProduccionUI> => {
  const response = await api.post<SeguimientoProduccionUI>('/produccion/seguimientos-produccion/', data);
  return response.data;
};

// ── Acciones de Orden ────────────────────────────────────────────────────

export const cambiarEstadoOrden = async (id: number, estado: string): Promise<OrdenProduccionUI> => {
  const response = await api.patch<OrdenProduccionUI>(`/produccion/ordenes-produccion/${id}/`, { estado });
  return response.data;
};

export const cancelarOrden = async (id: number): Promise<OrdenProduccionUI> => {
  const response = await api.patch<OrdenProduccionUI>(`/produccion/ordenes-produccion/${id}/`, { estado: 'cancelada' });
  return response.data;
};

export const completarOrden = async (id: number): Promise<OrdenProduccionUI> => {
  const response = await api.patch<OrdenProduccionUI>(`/produccion/ordenes-produccion/${id}/`, { estado: 'completada' });
  return response.data;
};

export const iniciarOrden = async (id: number): Promise<OrdenProduccionUI> => {
  const response = await api.patch<OrdenProduccionUI>(`/produccion/ordenes-produccion/${id}/`, { estado: 'en_proceso' });
  return response.data;
};