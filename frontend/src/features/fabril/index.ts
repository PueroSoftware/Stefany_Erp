// src/features/fabril/index.ts
// Barrel export para el feature Fabril (área administrativa).
// API pública: subdominios + api + types.

export * from "./types";
export * from "./api/fabril.api";
export { DashboardScreen } from "./dashboard";
export { InventoryScreen } from "./inventory";
export { PurchasesScreen } from "./purchases";
export { ProductionScreen } from "./production";
export { SalesScreen } from "./sales";
export { UsersScreen } from "./users";