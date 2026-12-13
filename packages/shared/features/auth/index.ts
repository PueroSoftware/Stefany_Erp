// packages/shared/features/auth/index.ts
// Barrel export para auth feature

export * from "./types";
export * from "./api/auth.api";
export { ProveedorAuth, useAuth, useIsFabril, useIsAuthenticated } from "../../auth";