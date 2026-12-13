// src/features/auth/index.ts
// Barrel export para el feature de autenticación.
// API pública del dominio auth: tipos, api, contexto, pantallas.

export * from "./types";
export * from "./api/auth.api";
export { ProveedorAuth, useAuth, useIsFabril, useIsAuthenticated } from "./context/AuthContext";
export { LoginScreen } from "./screens/LoginScreen";
export { RegisterScreen } from "./screens/RegisterScreen";