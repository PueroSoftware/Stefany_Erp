// src/features/catalog/index.ts
// Barrel export para el feature de catálogo.
// API pública del dominio catalog: assets, componentes, screens.

export * from "./assets";
export { CarouselAromas } from "./components/CarouselAromas";
export { ProductDetailScreen } from "./screens/ProductDetailScreen";
export { HomeScreen } from "./screens/HomeScreen";
export { CatalogScreen } from "./screens/CatalogScreen";
// Futuras exportaciones:
// export { ProductCard } from "./components/ProductCard";
// export { CategoryRow } from "./components/CategoryRow";
// export { useCatalog } from "./hooks/useCatalog";
// export * from "./api/catalog.api";