// @stefany/shared - Barrel export
// Paquete compartido entre frontend-cliente y frontend-fabril

// API Client
export { api, BASE_URL, setTokens, getAccessToken, clearTokens } from "./api";

// Layout
export { Container, ContainerVariants, type ContainerProps } from "./layout/Container";
export { Screen, ScreenVariants, type ScreenProps, useScreenConfig } from "./layout/Screen";

// Theme
export { colores } from "./theme/colors";
export { tipografia, estiloTituloTarjeta, estiloBoton } from "./theme/typography";
export { ProveedorTema as ThemeProvider, useTema } from "./theme/ThemeProvider";

// Components
export { HeaderScreen, Card, ButtonPrimary, Input, Chips } from "./components";

// Auth Feature
export { ProveedorAuth, useAuth, useIsFabril, useIsAuthenticated } from "./auth";
export * from "./auth/types";
export { login, register, fetchMe, logout, refreshSession, updateProfile } from "./auth/api/auth.api";

// Fabril Feature
export * from "./features/fabril";

// Profile Feature
export { ProfileScreen } from "./features/profile/screens/ProfileScreen";
export * from "./features/profile/types";
export * from "./features/profile/api/profile.api";

// Navigation Feature
export { ProveedorNavegacion, useNavegacion, type NombrePantalla, type ParametrosPantalla } from "./navigation";

// Types
export type {
  Usuario,
  ProductoCatalogo,
  ProductoTerminado,
  ItemCarrito,
  Aroma,
  AromaSimple,
  CatalogoResponse,
  Pedido,
  Venta,
  MateriaPrima,
  StockMateriaPrima,
  Compra,
  Proveedor,
  OrdenProduccion,
  RespuestaPaginada,
} from "./types";

// Pagination helper
export { extraerResultados } from "./types/paginacion";