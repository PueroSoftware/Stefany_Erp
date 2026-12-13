// src/features/auth/context/AuthContext.tsx
// =====================================================================
// CONTEXTO DE AUTENTICACIÓN — Estado global de sesión (React Context).
// Patrón: Provider + Custom Hooks (Context Pattern).
// Responsabilidades:
//   - Mantener estado: usuario, tipo, isAuthenticated, loading
//   - Exponer acciones: login, register, logout, checkSession
//   - Escuchar evento 'sesion-expirada' (web) y limpiar estado
//   - Unificar mutación vía `aplicarSesion` (evita undefined.tipo)
// No responsabilidades: HTTP (delegado a auth.api.ts), navegación, UI.
// =====================================================================

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Usuario } from "../../../models/usuario";
import type { AuthState } from "../types";
import { login as apiLogin, register as apiRegister, fetchMe, logout as apiLogout } from "../api/auth.api";
import { getAccessToken, clearTokens } from "../../../shared/api/client";

const AuthContext = createContext<AuthState | null>(null);

/**
 * ProveedorAuth - Componente proveedor que encapsula el estado de autenticación.
 * 
 * Ciclo de vida:
 *   1. Monta → checkSession() (verifica token almacenado)
 *   2. Login/Register → apiLogin/apiRegister → aplicarSesion(usuario)
 *   3. Logout → apiLogout() + limpiar estado local
 *   4. Evento 'sesion-expirada' (emitido por interceptor en shared/api/client) → limpiar estado
 * 
 * Principio Single Responsibility: SOLO estado de auth + acciones.
 * Principio Open/Closed: extensible via props (children) sin modificar lógica interna.
 */
export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [tipo, setTipo] = useState<"cliente" | "fabril" | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  /**
   * Punto único de mutación del estado de sesión.
   * Garantiza consistencia: usuario + tipo + isAuthenticated siempre sincronizados.
   * Previene bugs de `undefined.tipo` al acceder antes de setear tipo.
   */
  const aplicarSesion = (u: Usuario) => {
    setUsuario(u);
    setTipo(u.tipo);
    setIsAuthenticated(true);
  };

  /**
   * Verifica sesión existente al montar la app.
   * Usa getAccessToken (AsyncStorage/SecureStore) → fetchMe si hay token.
   * Manejo de errores: token inválido/expirado → clearTokens + estado limpio.
   */
  const checkSession = async () => {
    try {
      const token = await getAccessToken();
      if (!token) { setLoading(false); return; }
      const data = await fetchMe();
      aplicarSesion(data);
    } catch {
      await clearTokens();
      setUsuario(null);
      setTipo(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Login: delega HTTP a apiLogin, muta estado vía aplicarSesion.
   * Retorna usuario para que la pantalla decida navegación según rol.
   */
  const login = async (correo: string, password: string): Promise<Usuario> => {
    const data = await apiLogin({ correo, password });
    aplicarSesion(data.usuario);
    return data.usuario;
  };

  /**
   * Register: delega HTTP a apiRegister, muta estado vía aplicarSesion.
   * Backend decide rol (S-02); pantalla navega según usuario.tipo.
   */
  const register = async (payload: { nombre: string; correo: string; password: string; telefono?: string; tipo?: "cliente" | "fabril" }): Promise<Usuario> => {
    const data = await apiRegister(payload);
    aplicarSesion(data.usuario);
    return data.usuario;
  };

  /**
   * Logout: delega a apiLogout (limpia tokens + blacklist backend),
   * luego limpia estado React local.
   */
  const logout = async () => {
    await apiLogout();
    setUsuario(null);
    setTipo(null);
    setIsAuthenticated(false);
  };

  // Escuchar expiración de sesión (web) — emitido por interceptor en shared/api/client.ts
  useEffect(() => {
    const handler = () => {
      setUsuario(null);
      setTipo(null);
      setIsAuthenticated(false);
    };
    if (typeof window !== "undefined") {
      window.addEventListener("sesion-expirada", handler);
      return () => window.removeEventListener("sesion-expirada", handler);
    }
  }, []);

  // Inicializar sesión al montar
  useEffect(() => { checkSession(); }, []);

  return (
    <AuthContext.Provider value={{ usuario, tipo, isAuthenticated, loading, login, register, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook tipado para consumir contexto de autenticación.
 * Lanza error si se usa fuera de ProveedorAuth (fail-fast).
 */
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <ProveedorAuth>");
  return ctx;
}

/**
 * Hook derivado: verifica si usuario actual es fabril.
 * Evita repetir `useAuth().tipo === "fabril"` en componentes.
 */
export function useIsFabril(): boolean {
  return useAuth().tipo === "fabril";
}

/**
 * Hook derivado: verifica si hay sesión activa.
 * Útil para guards de navegación / render condicional.
 */
export function useIsAuthenticated(): boolean {
  return useAuth().isAuthenticated;
}