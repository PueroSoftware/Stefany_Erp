// packages/shared/features/fabril/index.ts
// Barrel export para fabril feature

export * from "./api/fabril.api";
export * from "./types";
export { DashboardScreen } from "./dashboard/screens/DashboardScreen";
export { InventoryScreen } from "./inventory/screens/InventoryScreen";
export { MateriaPrimaFormScreen, StockLotesScreen, MovimientosScreen, MermasScreen } from "./inventory";
export { PurchasesScreen } from "./purchases/screens/PurchasesScreen";
export { ProveedorFormScreen, RegistrarCompraScreen, DetalleCompraScreen } from "./purchases";
export { ProductionScreen } from "./production/screens/ProductionScreen";
export { ProductoTerminadoFormScreen, FormulaScreen, RegistrarProduccionScreen, DetalleOrdenScreen, MermasProduccionScreen, SeguimientoScreen } from "./production";
export { SalesScreen } from "./sales/screens/SalesScreen";
export { UsersScreen } from "./users/screens/UsersScreen";
export { UsuarioFormScreen, ListaClientesScreen } from "./users";

// Ventas / POS (export explícito para evitar colisión con fabril.api: listarPedidos/listarVentas)
export { LoginPOSScreen, PedidosScreen, DetallePedidoScreen, POSScreen, POSCheckoutScreen, ReciboScreen, PagosScreen, EnviosScreen } from "./pos";
export { ESTADO_PEDIDO_CONFIG, ESTADO_PAGO_CONFIG, ESTADO_ENVIO_CONFIG, METODOS_PAGO, CANALES_POS } from "./pos";

// Maestros (Catálogos base)
export * from "./maestros";
export { MaestroListScreen, MaestroFormScreen, MaestroListWrapper, MaestroFormWrapper } from "./maestros";