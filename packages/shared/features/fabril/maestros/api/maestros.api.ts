// packages/shared/features/fabril/maestros/api/maestros.api.ts
// Capa HTTP pura (Facade Pattern) para Maestros.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.
// Dependency Inversion: Usa cliente Axios compartido (@stefany/shared/api/client).

import { api } from "@/api/client";
import { MAESTROS_CONFIG, MaestroTipo, CualquierMaestro } from "../types";

export interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Extrae array plano de respuesta paginada DRF (Facade: oculta estructura de paginación)
export const extraerResultados = <T>(respuesta: RespuestaPaginada<T> | T[]): T[] => {
  if (Array.isArray(respuesta)) return respuesta;
  return respuesta.results ?? [];
};

// Construye query string para filtros comunes
const buildQuery = (params: Record<string, unknown>): string => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.append(k, String(v));
  });
  return search.toString() ? `?${search.toString()}` : '';
};

// Listar con paginación, búsqueda y filtro activo
export const listarMaestro = async <T extends CualquierMaestro>(
  tipo: MaestroTipo,
  opciones?: { page?: number; search?: string; activo?: boolean; page_size?: number }
): Promise<RespuestaPaginada<T>> => {
  const { endpoint } = MAESTROS_CONFIG[tipo];
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    activo: opciones?.activo,
  });
  const response = await api.get<RespuestaPaginada<T>>(`/${endpoint}/${query}`);
  return response.data;
};

// Obtener uno por ID
export const obtenerMaestro = async <T extends CualquierMaestro>(
  tipo: MaestroTipo,
  id: number
): Promise<T> => {
  const { endpoint } = MAESTROS_CONFIG[tipo];
  const response = await api.get<T>(`/${endpoint}/${id}/`);
  return response.data;
};

// Crear nuevo
export const crearMaestro = async <T extends CualquierMaestro>(
  tipo: MaestroTipo,
  data: Partial<T>
): Promise<T> => {
  const { endpoint } = MAESTROS_CONFIG[tipo];
  const response = await api.post<T>(`/${endpoint}/`, data);
  return response.data;
};

// Actualizar (PATCH parcial)
export const actualizarMaestro = async <T extends CualquierMaestro>(
  tipo: MaestroTipo,
  id: number,
  data: Partial<T>
): Promise<T> => {
  const { endpoint } = MAESTROS_CONFIG[tipo];
  const response = await api.patch<T>(`/${endpoint}/${id}/`, data);
  return response.data;
};

// Eliminar
export const eliminarMaestro = async (
  tipo: MaestroTipo,
  id: number
): Promise<void> => {
  const { endpoint } = MAESTROS_CONFIG[tipo];
  await api.delete(`/${endpoint}/${id}/`);
};

// Toggle activo/inactivo (conveniente para listas)
export const toggleActivoMaestro = async <T extends CualquierMaestro>(
  tipo: MaestroTipo,
  id: number,
  activoActual: boolean
): Promise<T> => {
  return actualizarMaestro<T>(tipo, id, { activo: !activoActual } as Partial<T>);
};