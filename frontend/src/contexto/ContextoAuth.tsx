// src/contexto/ContextoAuth.tsx
// =====================================================================
// CONTEXTO DE AUTENTICACIÓN — Estado global de sesión.
// - login/register devuelven Usuario para que la pantalla navegue según rol
// - aplicarSesion: único punto de mutación (evita undefined.tipo)
// - Escucha 'sesion-expirada' (web) y limpia estado
// =====================================================================

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Usuario } from "../models/usuario";
import { login as apiLogin, register as apiRegister, fetchMe, logout as apiLogout } from "../servicio/auth";
import { getAccessToken, clearTokens } from "../servicio/api";

interface AuthState {
  usuario: Usuario | null;
  tipo: "cliente" | "fabril" | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (correo: string, password: string) => Promise<Usuario>;
  register: (payload: { nombre: string; correo: string; password: string; telefono?: string; tipo?: "cliente" | "fabril" }) => Promise<Usuario>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const ContextoAuth = createContext<AuthState | null>(null);

export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [tipo, setTipo] = useState<"cliente" | "fabril" | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const aplicarSesion = (u: Usuario) => {
    setUsuario(u);
    setTipo(u.tipo);
    setIsAuthenticated(true);
  };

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

  const login = async (correo: string, password: string): Promise<Usuario> => {
    const data = await apiLogin({ correo, password });
    aplicarSesion(data.usuario);
    return data.usuario;
  };

  const register = async (payload: { nombre: string; correo: string; password: string; telefono?: string; tipo?: "cliente" | "fabril" }): Promise<Usuario> => {
    const data = await apiRegister(payload);
    aplicarSesion(data.usuario);
    return data.usuario;
  };

  const logout = async () => {
    await apiLogout();
    setUsuario(null);
    setTipo(null);
    setIsAuthenticated(false);
  };

  // Escuchar expiración de sesión (web) — emitido por api.ts al fallar refresh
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

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { checkSession(); }, []);

  return (
    <ContextoAuth.Provider value={{ usuario, tipo, isAuthenticated, loading, login, register, logout, checkSession }}>
      {children}
    </ContextoAuth.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(ContextoAuth);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <ProveedorAuth>");
  return ctx;
}

export function useIsFabril(): boolean {
  return useAuth().tipo === "fabril";
}

export function useIsAuthenticated(): boolean {
  return useAuth().isAuthenticated;
}