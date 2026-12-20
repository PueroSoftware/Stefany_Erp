// packages/shared/features/fabril/users/types.ts
// Tipos UI + configs declarativas para Usuarios.
// Single Responsibility: Solo definiciones de tipos y configuración.

import type { Usuario } from "@/types/usuario";

export interface UsuarioUI extends Usuario {
  pedidos_count?: number;
}

// Configuración formulario Usuario
export const USUARIO_CAMPOS = [
  { key: 'nombre', label: 'Nombre', type: 'text' as const, required: true },
  { key: 'apellido', label: 'Apellido', type: 'text' as const, required: false },
  { key: 'correo', label: 'Correo electrónico', type: 'email' as const, required: true },
  { key: 'telefono', label: 'Teléfono', type: 'tel' as const, required: false },
  { key: 'direccion', label: 'Dirección', type: 'text' as const, required: false },
  { key: 'ciudad', label: 'Ciudad', type: 'text' as const, required: false },
  { key: 'tipo', label: 'Tipo', type: 'select' as const, required: true, options: ['cliente', 'fabril'] },
  { key: 'estado', label: 'Estado', type: 'select' as const, required: true, options: ['activo', 'inactivo', 'bloqueado'] },
  { key: 'activo', label: 'Activo', type: 'boolean' as const, required: false },
] as const;

// Estados usuario para badges
export const ESTADO_USUARIO_CONFIG = {
  activo: { label: 'Activo', badge: 'greenBg', badgeText: 'greenText' },
  inactivo: { label: 'Inactivo', badge: 'amberBg', badgeText: 'amberText' },
  bloqueado: { label: 'Bloqueado', badge: 'roseBg', badgeText: 'roseText' },
} as const;

export type EstadoUsuario = keyof typeof ESTADO_USUARIO_CONFIG;

// Tipos usuario para badges
export const TIPO_USUARIO_CONFIG = {
  cliente: { label: 'Cliente', badge: 'blueBg', badgeText: 'blueText' },
  fabril: { label: 'Fabril', badge: 'amberBg', badgeText: 'amberText' },
} as const;

export type TipoUsuario = keyof typeof TIPO_USUARIO_CONFIG;