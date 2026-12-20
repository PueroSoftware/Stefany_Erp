// packages/shared/features/fabril/users/api/users.api.ts
// Capa HTTP pura (Facade Pattern) para Usuarios.
// Single Responsibility: Solo llamadas a la API REST, sin lógica de UI ni estado.

import { api } from "@/api/client";
import type { Usuario } from "@/types/usuario";
import type { UsuarioUI } from "../types";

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

// Listar usuarios (fabril ve todos, con filtros)
export const listarUsuarios = async (opciones?: {
  page?: number;
  search?: string;
  tipo?: string;
  estado?: string;
  activo?: boolean;
  page_size?: number;
}): Promise<RespuestaPaginada<UsuarioUI>> => {
  const query = buildQuery({
    page: opciones?.page ?? 1,
    page_size: opciones?.page_size ?? 20,
    search: opciones?.search ?? '',
    tipo: opciones?.tipo,
    estado: opciones?.estado,
    activo: opciones?.activo,
  });
  const response = await api.get<RespuestaPaginada<UsuarioUI>>(`/usuarios/${query}`);
  return response.data;
};

// Listar solo clientes (para ListaClientes)
export const listarClientes = async (opciones?: {
  page?: number;
  search?: string;
  page_size?: number;
}): Promise<RespuestaPaginada<UsuarioUI>> => {
  return listarUsuarios({ ...opciones, tipo: 'cliente' });
};

export const obtenerUsuario = async (id: number): Promise<UsuarioUI> => {
  const response = await api.get<UsuarioUI>(`/usuarios/${id}/`);
  return response.data;
};

export interface UsuarioPayload {
  nombre: string;
  apellido: string;
  correo: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
  tipo: string;
  estado: string;
  activo: boolean;
}

export const crearUsuario = async (data: UsuarioPayload): Promise<UsuarioUI> => {
  const response = await api.post<UsuarioUI>('/usuarios/', data);
  return response.data;
};

export const actualizarUsuario = async (id: number, data: Partial<UsuarioPayload>): Promise<UsuarioUI> => {
  const response = await api.patch<UsuarioUI>(`/usuarios/${id}/`, data);
  return response.data;
};

export const eliminarUsuario = async (id: number): Promise<void> => {
  await api.delete(`/usuarios/${id}/`);
};