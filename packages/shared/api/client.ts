// packages/shared/api/client.ts
// =====================================================================
// CLIENTE HTTP (Axios) — Instancia única configurada + interceptores.
// Patrón: Facade (oculta complejidad de axios) + Singleton (una instancia).
// Responsabilidades:
//   - Configuración base (baseURL, timeout, headers)
//   - Interceptor REQUEST: inyecta Bearer token desde storage
//   - Interceptor RESPONSE: maneja 401 con refresh single-flight
//   - Helpers de storage: setTokens, getAccessToken, clearTokens
// No responsabilidades: lógica de negocio, endpoints específicos (van en features/*/api)
// Principio Dependency Inversion: features dependen de esta abstracción, no de axios directo.
// =====================================================================

import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { Platform } from "react-native";

// Dynamic import for AsyncStorage to work with ESM
const getAsyncStorage = () => import("@react-native-async-storage/async-storage");

async function getStorage() {
  const mod = await getAsyncStorage();
  return mod.default;
}

// ----- BASE_URL por plataforma + ENV ----------------------------------
const HOST_POR_DEFECTO = Platform.select({
  android: "http://10.0.2.2:8000",
  default: "http://localhost:8000",
}) ?? "http://localhost:8000";

const HOST = (process.env.EXPO_PUBLIC_API_URL ?? HOST_POR_DEFECTO).replace(/\/+$/, "");
export const BASE_URL = `${HOST}/api`;

// ----- Instancia principal (Facade) -----------------------------------
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// ----- Instancia EXCLUSIVA para refresh (SIN interceptores) -----------
// Evita bucle: refresh falla → interceptor intenta refresh → ...
const refresco = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// ----- Helpers de storage (encapsulan AsyncStorage) -------------------
/** Guarda access token y opcionalmente refresh token */
export async function setTokens(access: string, refresh?: string) {
  const storage = await getStorage();
  await storage.setItem("access_token", access);
  if (refresh) await storage.setItem("refresh_token", refresh);
}

/** Obtiene access token almacenado (null si no hay) */
export async function getAccessToken(): Promise<string | null> {
  const storage = await getStorage();
  return storage.getItem("access_token");
}

/** Limpia ambos tokens del storage */
export async function clearTokens() {
  const storage = await getStorage();
  await storage.removeItem("access_token");
  await storage.removeItem("refresh_token");
}

// ----- Interceptor REQUEST: inyecta Bearer automáticamente ------------
api.interceptors.request.use(async (config) => {
  const storage = await getStorage();
  const token = await storage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ----- Single-flight para refresh (evita múltiples refresh paralelos) --
let refreshPromise: Promise<string> | null = null;

/** Ejecuta refresh real contra backend y actualiza storage */
async function doRefresh(): Promise<string> {
  const storage = await getStorage();
  const refreshToken = await storage.getItem("refresh_token");
  if (!refreshToken) throw new Error("No hay refresh token guardado");

  const { data } = await refresco.post<{ access: string; refresh?: string }>(
    "/auth/token/refresh/",
    { refresh: refreshToken }
  );

  await storage.setItem("access_token", data.access);
  if (data.refresh) await storage.setItem("refresh_token", data.refresh);

  return data.access;
}

// ----- Interceptor RESPONSE: maneja 401 y refresh automático ----------
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const esRutaRefresh = original?.url?.includes("/auth/token/refresh/") ?? false;

    // No reintentar si: no es 401, ya reintentamos, o es la propia ruta de refresh
    if (error.response?.status !== 401 || !original || original._retry || esRutaRefresh) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      // Single-flight: si ya hay refresh en curso, esperamos ese
      if (!refreshPromise) {
        refreshPromise = doRefresh().finally(() => { refreshPromise = null; });
      }
      const newAccess = await refreshPromise;

      // Reintentar request original con nuevo token
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (refreshError) {
      // Refresh falló: limpiar tokens + notificar a AuthContext vía evento
      await clearTokens();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sesion-expirada"));
      }
      return Promise.reject(refreshError);
    }
  }
);