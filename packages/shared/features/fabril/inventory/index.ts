// packages/shared/features/fabril/inventory/index.ts
// Barrel export para el módulo Inventario.

export * from "./types";
export * from "./api/inventory.api";
export { MateriaPrimaFormScreen } from "./screens/MateriaPrimaFormScreen";
export { StockLotesScreen } from "./screens/StockLotesScreen";
export { MovimientosScreen } from "./screens/MovimientosScreen";
export { MermasScreen } from "./screens/MermasScreen";
export { InventarioTable } from "./components/InventarioTable";