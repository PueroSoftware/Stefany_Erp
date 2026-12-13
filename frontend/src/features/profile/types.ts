// src/features/profile/types.ts
// Tipos del dominio Perfil — Single Source of Truth.
// Alineado con backend: GET/PUT /auth/me/ (solo campos editables por usuario).

import type { Usuario } from "../../models/usuario";

/** Perfil editable por el usuario (backend valida: solo nombre, apellido, telefono, direccion, ciudad) */
export interface PerfilEditable {
  nombre: string;
  apellido?: string;
  telefono: string;
  direccion: string;
  ciudad: string;
}

/** Respuesta de GET /auth/me/ — Usuario completo */
export interface PerfilResponse extends Usuario {}

/** Estado de la pantalla de perfil */
export interface PerfilState {
  usuario: Usuario | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}