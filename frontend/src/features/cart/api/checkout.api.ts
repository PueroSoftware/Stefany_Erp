// src/features/cart/api/checkout.api.ts
// =====================================================================
// API DE CHECKOUT — Comunicación HTTP para flujo de pedido.
// Patrón: Facade (oculta axios/endpoints) + funciones puras.
// Responsabilidades:
//   - Crear pedido (POST /ventas/pedidos/) con metadatos
//   - Añadir líneas de carrito (POST /ventas/carritos/) — precio lo pone servidor
//   - Tipado estricto de request/response
// No responsabilidades: estado de carrito (useCarritoStore), navegación, UI.
// Principio Single Responsibility: SOLO HTTP checkout.
// Principio Dependency Inversion: depende de abstracción `api` (shared/api/client).
// =====================================================================

import { api } from "../../../shared/api/client";
import type { PedidoCreado, ItemCarrito, CheckoutPayload } from "../types";

// Re-export para consumidores (CheckoutScreen)
export type { CheckoutPayload };

/**
 * Crea pedido en backend (solo cabecera/metadatos).
 * Backend crea Pedido con estado=pendiente, estado_pago=pendiente.
 * Las líneas de producto se añaden aparte vía addLineasCarrito().
 * 
 * @param payload Metadatos del pedido (método pago, dirección, contacto, observaciones)
 * @returns PedidoCreado con id_pedido, numero_pedido, totales calculados por servidor
 * @throws Error si falla la creación (validación backend, auth, etc.)
 */
export async function crearPedido(payload: CheckoutPayload): Promise<PedidoCreado> {
  const { data } = await api.post<PedidoCreado>("/ventas/pedidos/", payload);
  return data;
}

/**
 * Añade una línea al carrito del pedido recién creado.
 * Backend calcula precio_unitario y subtotal (servidor = autoridad de precio).
 * 
 * @param id_pedido ID del pedido padre (recien creado)
 * @param item Item del carrito local (id_producto, cantidad, aromas_seleccionados)
 * @returns Línea creada con precio_unitario y subtotal del servidor
 * @throws Error si falla (stock insuficiente, producto inactivo, etc.)
 */
export async function addLineaCarrito(
  id_pedido: number,
  item: ItemCarrito
): Promise<{ id_carrito: number; id_pedido: number; id_producto: number; cantidad: number; precio_unitario: string; subtotal: string }> {
  const { data } = await api.post("/ventas/carritos/", {
    id_pedido,
    id_producto: item.id_producto,
    cantidad: item.cantidad,
    // aromas_seleccionados: item.aromas_seleccionados, // Pendiente backend: Carrito.aromas_seleccionados JSONField
  });
  return data;
}

/**
 * Flujo completo de checkout: crea pedido + añade todas las líneas.
 * Transacción lógica en frontend (backend usa atomic por request individual).
 * Si falla alguna línea, el pedido queda pendiente sin líneas (fabril revisa).
 * 
 * @param payload Metadatos pedido
 * @param items Items del carrito local
 * @returns PedidoCreado con numero_pedido para navegación a confirmación
 */
export async function checkoutCompleto(
  payload: CheckoutPayload,
  items: ItemCarrito[]
): Promise<PedidoCreado> {
  // 1. Crear pedido (cabecera)
  const pedido = await crearPedido(payload);

  // 2. Añadir líneas secuencialmente (precio server-side)
  for (const item of items) {
    await addLineaCarrito(pedido.id_pedido, item);
  }

  return pedido;
}