// src/features/auth/api/auth.api.ts
// Capa de API de autenticación — Normaliza contratos backend ↔ frontend.
// Principio Single Responsibility: SOLO comunicación HTTP + normalización de respuesta.
// No conoce estado global (AuthContext), ni navegación, ni UI.
// Principio Dependency Inversion: depende de abstracción `api` (shared/api/client), no de implementación concreta.

import { api, setTokens, clearTokens } from "../../../shared/api/client";
import type { Usuario } from "../../../models/usuario";
import type { LoginPayload, RegisterPayload, LoginResponse, RespuestaAuthCruda } from "../types";

/**
 * Autentica usuario contra backend.
 * 
 * Flujo:
 * 1. POST /auth/login/ → {access, refresh, usuario?}
 * 2. Si no viene usuario, GET /auth/me/ (requiere tokens ya guardados)
 * 3. Guarda tokens en SecureStore/AsyncStorage ANTES de fetchMe
 * 
 * @throws Error si no hay access token o usuario
 */
export async function login({ correo, password }: LoginPayload): Promise<LoginResponse> {
  const { data } = await api.post<RespuestaAuthCruda>("/auth/login/", { correo, password });

  // Backend puede devolver `access` o `token` (compatibilidad)
  const access = data.access ?? data.token;
  if (!access) throw new Error("El servidor no devolvió un token de acceso");

  // CRÍTICO: Guardar ANTES de fetchMe, si no /auth/me/ viaja sin Authorization
  await clearTokens();
  await setTokens(access, data.refresh);

  const usuario = data.usuario ?? (await fetchMe());
  if (!usuario) throw new Error("El servidor no devolvió los datos del usuario");

  return { access, refresh: data.refresh ?? "", usuario };
}

/**
 * Registra nuevo usuario.
 * Backend decide rol (S-02: no selector en UI). Devuelve tokens + usuario.
 */
export async function register(payload: RegisterPayload): Promise<LoginResponse> {
  const { data } = await api.post<RespuestaAuthCruda>("/auth/register/", payload);

  const access = data.access ?? data.token;
  if (!access) throw new Error("El servidor no devolvió un token de acceso");

  await clearTokens();
  await setTokens(access, data.refresh);

  const usuario = data.usuario ?? (await fetchMe());
  if (!usuario) throw new Error("El servidor no devolvió los datos del usuario");

  return { access, refresh: data.refresh ?? "", usuario };
}

/**
 * Refresca access token usando refresh token.
 * Llamado automáticamente por interceptor en `shared/api/client.ts`.
 */
export async function refreshSession(refreshToken: string) {
  const { data } = await api.post<{ access: string; refresh?: string }>(
    "/auth/token/refresh/",
    { refresh: refreshToken }
  );
  await setTokens(data.access, data.refresh);
  return data;
}

/**
 * Obtiene perfil del usuario autenticado.
 * Requiere Authorization: Bearer <access> (inyectado por interceptor).
 */
export async function fetchMe(): Promise<Usuario> {
  const { data } = await api.get<Usuario>("/auth/me/");
  return data;
}

/**
 * Actualiza campos editables del perfil.
 * Backend valida: solo nombre, apellido, telefono, direccion, ciudad.
 */
export async function updateProfile(payload: Partial<{
  nombre: string;
  apellido: string;
  telefono: string;
  direccion: string;
  ciudad: string;
}>) {
  const { data } = await api.put("/auth/me/", payload);
  return data;
}

/**
 * Cierra sesión: limpia tokens locales + notifica backend (blacklist refresh).
 * El interceptor limpia estado global al recibir 401/refresh fallido.
 */
export async function logout() {
  await clearTokens();
  // Nota: backend blacklist se hace en api.ts interceptor al hacer logout real
  // Aquí solo limpiamos almacenamiento local; ProveedorAuth limpia estado React
}