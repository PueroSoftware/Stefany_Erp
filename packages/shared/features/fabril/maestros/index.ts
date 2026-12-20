// packages/shared/features/fabril/maestros/index.ts
// Barrel export para el módulo Maestros.
// Facilita imports: import { MaestroListScreen, MAESTROS_CONFIG } from '@/features/fabril/maestros'

export * from "./types";
export * from "./api/maestros.api";
export * from "./screens/MaestroListScreen";
export * from "./screens/MaestroFormScreen";
export * from "./screens/MaestroWrappers";
export * from "./components/BadgeEstado";
export * from "./components/FormField";
export * from "./components/MaestroTable";
export * from "./components/MaestroRow";
export * from "./components/styles";