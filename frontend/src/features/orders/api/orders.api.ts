// src/features/orders/api/orders.api.ts
// =====================================================================
// API DE ÓRDENES — Comunicación HTTP para pagos, envíos e historial.
// Patrón: Facade (oculta axios/endpoints) + funciones puras tipadas.
// Responsabilidades:
//   - Declarar pago (POST /ventas/pagos/)
//   - Obtener envío por pedido (GET /ventas/envios/?id_pedido=)
//   - Obtener historial paginado (GET /ventas/pedidos/)
// No responsabilidades: estado local, navegación, UI.
// Principio Single Responsibility: SOLO HTTP órdenes.
// Principio Dependency Inversion: depende de abstracción `api` (shared/api/client).
// =====================================================================

import { api } from "../../../shared/api/client";
import type { PagoPayload, PagoCreado, Envio, PedidoHistorial, PedidosResponse, PagoParams, EntregaParams } from "../types";

// Re-export types para consumidores (screens)
export type { PagoPayload, PagoCreado, Envio, PedidoHistorial, PedidosResponse, PagoParams, EntregaParams };

/**
 * Declara un pago por parte del cliente.
 * Backend crea Pago con estado='pendiente'; fabril confirma → estado_pago='pagado'.
 * 
 * @param payload Datos del pago (id_pedido, metodo_pago, referencia, monto, comprobante_url, observaciones)
 * @returns PagoCreado con id_pago, estado='pendiente', fecha_pago
 * @throws Error si falla (validación backend, auth, pedido inexistente, etc.)
 */
export async function declararPago(payload: PagoPayload): Promise<PagoCreado> {
  const { data } = await api.post<PagoCreado>("/ventas/pagos/", payload);
  return data;
}

/**
 * Obtiene el envío asociado a un pedido.
 * Requiere que EnvioViewSet tenga filterset_fields = ["id_pedido"].
 * 
 * @param id_pedido ID numérico del pedido (no numero_pedido)
 * @returns Envio o null si no existe
 * @throws Error si falla la petición
 */
export async function obtenerEnvioPorPedido(id_pedido: number): Promise<Envio | null> {
  try {
    const { data } = await api.get<{ count: number; results: Envio[] }>(`/ventas/envios/?id_pedido=${id_pedido}`);
    return data.results?.[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * Obtiene historial de pedidos del usuario autenticado (paginado).
 * Backend filtra por owner (IsOwnerOrFabril).
 * 
 * @param page Número de página (default 1)
 * @returns Respuesta paginada con array de PedidoHistorial
 */
export async function obtenerHistorial(page: number = 1): Promise<PedidosResponse> {
  const { data } = await api.get<PedidosResponse>(`/ventas/pedidos/?page=${page}`);
  return data;
}

/**
 * Convierte numero_pedido (ej: "PED-20261211-001") a id_pedido numérico.
 * Extrae el último segmento numérico. Fallback: intenta parsear todo.
 */
export function extraerIdPedido(numero_pedido: string): number {
  const match = numero_pedido.match(/(\d+)$/);
  return match ? Number(match[1]) : Number(numero_pedido.replace(/\D/g, "")) || 0;
}