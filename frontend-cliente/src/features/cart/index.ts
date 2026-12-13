// src/features/cart/index.ts
// Barrel export para el feature de carrito/checkout.
// API pública del dominio cart: tipos, store, api, pantallas.

export * from "./types";
export * from "./store/cart.store";
export { checkoutCompleto, crearPedido, addLineaCarrito } from "./api/checkout.api";
export { CartScreen } from "./screens/CartScreen";
export { CheckoutScreen } from "./screens/CheckoutScreen";
export { ConfirmationScreen } from "./screens/ConfirmationScreen";