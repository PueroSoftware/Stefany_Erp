// src/features/catalog/index.ts
// Barrel export para el feature de catálogo.
// API pública del dominio catalog: assets, componentes, screens.

export * from "./assets";
export { default as HomeScreen } from "./screens/HomeScreen";
export { CatalogScreen } from "./screens/CatalogScreen";
export { ModalProducto } from "./components/ModalProducto";
export { ProveedorModalProducto, useModalProducto } from "./context/ContextoModalProducto";
export { TarjetaProducto } from "./components/TarjetaProducto";
export { HeaderTienda } from "./components/HeaderTienda";
export { SeccionColeccionAromas } from "./components/SeccionColeccionAromas";
export { SeccionTestimonios } from "./components/SeccionTestimonios";
export { BotonCarritoFlotante } from "./components/BotonCarritoFlotante";
export { FooterTienda } from "./components/FooterTienda";
export { useCatalogo } from "./hooks/useCatalogo";
export { GridProductos } from "./components/GridProductos";
