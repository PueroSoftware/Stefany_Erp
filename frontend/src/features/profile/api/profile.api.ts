// src/features/profile/api/profile.api.ts
// =====================================================================
// API DE PERFIL — Re-exporta funciones de auth.api.ts para evitar duplicación.
// Patrón: Facade / Re-export.
// El backend usa el mismo endpoint: GET/PUT /auth/me/
// Principio DRY: no duplicar lógica HTTP; auth.api.ts ya la tiene.
// =====================================================================

import { fetchMe, updateProfile } from "../../../features/auth/api/auth.api";
import type { Usuario } from "../../../models/usuario";

// Tipos re-exportados para consumidores de profile
export type { Usuario };
export type { PerfilEditable, PerfilResponse } from "../types";

// Funciones re-exportadas (misma implementación, API semántica de perfil)
export { fetchMe as obtenerPerfil, updateProfile as actualizarPerfil };

/**
 * Nota: El backend en /auth/me/ PUT acepta solo:
 *   - nombre, apellido, telefono, direccion, ciudad
 * Campos tipo, estado, activo, etc. son read-only (serializer read_only_fields).
 */