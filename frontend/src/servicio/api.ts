// src/servicio/api.ts
// =====================================================================
// CLIENTE HTTP — Axios con interceptor robusto de refresh.
// - BASE_URL por plataforma + variable de entorno
// - timeout 15s
// - Instancia separada para refresh (rompe bucle 401→refresh→401)
// - Single-flight: un solo refresh en vuelo, los demás esperan
// - Guarda refresh solo si el backend lo devuelve (ROTATE_REFRESH_TOKENS=False)
// - Emite evento 'sesion-expirada' al fallar para que ContextoAuth reaccione
// =====================================================================

import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ----- BASE_URL por plataforma + ENV ----------------------------------
const HOST_POR_DEFECTO = Platform.select({
  android: "http://10.0.2.2:8000",
  default: "http://localhost:8000",
}) ?? "http://localhost:8000";

const HOST = (process.env.EXPO_PUBLIC_API_URL ?? HOST_POR_DEFECTO).replace(/\/+$/, "");
export const BASE_URL = `${HOST}/api`;

// ----- Instancia principal --------------------------------------------
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// ----- Instancia EXCLUSIVA para refresh (SIN interceptores) -----------
const refresco = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// ----- Helpers de storage ---------------------------------------------
export async function setTokens(access: string, refresh?: string) {
  await AsyncStorage.setItem("access_token", access);
  if (refresh) await AsyncStorage.setItem("refresh_token", refresh);
}

export async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem("access_token");
}

export async function clearTokens() {
  await AsyncStorage.removeItem("access_token");
  await AsyncStorage.removeItem("refresh_token");
}

// ----- Interceptor REQUEST: inyecta Bearer ----------------------------
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ----- Single-flight para refresh -------------------------------------
let refreshPromise: Promise<string> | null = null;

async function doRefresh(): Promise<string> {
  const refreshToken = await AsyncStorage.getItem("refresh_token");
  if (!refreshToken) throw new Error("No hay refresh token guardado");

  const { data } = await refresco.post<{ access: string; refresh?: string }>(
    "/auth/token/refresh/",
    { refresh: refreshToken }
  );

  await AsyncStorage.setItem("access_token", data.access);
  if (data.refresh) await AsyncStorage.setItem("refresh_token", data.refresh);

  return data.access;
}

// ----- Interceptor RESPONSE: maneja 401 y refresh ---------------------
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const esRutaRefresh = original?.url?.includes("/auth/token/refresh/") ?? false;

    if (error.response?.status !== 401 || !original || original._retry || esRutaRefresh) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = doRefresh().finally(() => { refreshPromise = null; });
      }
      const newAccess = await refreshPromise;

      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (refreshError) {
      await clearTokens();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sesion-expirada"));
      }
      return Promise.reject(refreshError);
    }
  }
);