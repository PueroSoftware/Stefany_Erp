// src/servicio/auth.ts
// =====================================================================
// AUTENTICACIÓN — Normaliza contratos backend ↔ frontend.
// - login: backend devuelve {access, refresh} → hacemos fetchMe() para usuario
// - register: backend devuelve {message, token, usuario} → normalizamos token→access
// - Tipado estricto: fetchMe() devuelve Usuario, no any
// =====================================================================

import { api, setTokens, clearTokens } from "./api";
import type { Usuario } from "../models/usuario";

export interface LoginPayload {
  correo: string;
  password: string;
}

export interface RegisterPayload {
  nombre: string;
  correo: string;
  password: string;
  telefono?: string;
  tipo?: "cliente" | "fabril";
}

export interface LoginResponse {
  access: string;
  refresh: string;
  usuario: Usuario;
}

interface RespuestaAuthCruda {
  access?: string;
  refresh?: string;
  token?: string;
  usuario?: Usuario;
  message?: string;
}

export async function login({ correo, password }: LoginPayload): Promise<LoginResponse> {
  const { data } = await api.post<RespuestaAuthCruda>("/auth/login/", { correo, password });

  const access = data.access ?? data.token;
  if (!access) throw new Error("El servidor no devolvió un token de acceso");

  // Guardar ANTES de fetchMe: si no, /auth/me/ viaja sin Authorization
  await clearTokens();
  await setTokens(access, data.refresh);

  const usuario = data.usuario ?? (await fetchMe());
  if (!usuario) throw new Error("El servidor no devolvió los datos del usuario");

  return { access, refresh: data.refresh ?? "", usuario };
}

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

export async function refreshSession(refreshToken: string) {
  const { data } = await api.post<{ access: string; refresh?: string }>(
    "/auth/token/refresh/",
    { refresh: refreshToken }
  );
  await setTokens(data.access, data.refresh);
  return data;
}

export async function fetchMe(): Promise<Usuario> {
  const { data } = await api.get<Usuario>("/auth/me/");
  return data;
}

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

export async function logout() {
  await clearTokens();
}