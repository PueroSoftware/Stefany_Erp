// src/features/auth/types.ts
// Tipos compartidos del dominio de autenticación.
// Single Source of Truth para contratos de auth (frontend ↔ backend).

import type { Usuario } from "../../models/usuario";

/** Credenciales de login */
export interface LoginPayload {
  correo: string;
  password: string;
}

/** Datos de registro (backend decide rol según S-02) */
export interface RegisterPayload {
  nombre: string;
  correo: string;
  password: string;
  telefono?: string;
  tipo?: "cliente" | "fabril"; // opcional, backend puede ignorar
}

/** Respuesta normalizada de login/register */
export interface LoginResponse {
  access: string;
  refresh: string;
  usuario: Usuario;
}

/** Respuesta cruda del backend (normalizada en auth.api.ts) */
export interface RespuestaAuthCruda {
  access?: string;
  refresh?: string;
  token?: string;
  usuario?: Usuario;
  message?: string;
}

/** Estado de autenticación expuesto por AuthContext */
export interface AuthState {
  usuario: Usuario | null;
  tipo: "cliente" | "fabril" | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (correo: string, password: string) => Promise<Usuario>;
  register: (payload: RegisterPayload) => Promise<Usuario>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

/** Guard type para verificar rol fabril */
export type IsFabrilGuard = () => boolean;