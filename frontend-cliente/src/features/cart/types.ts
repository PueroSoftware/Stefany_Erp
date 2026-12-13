// src/features/cart/types.ts
// Tipos del dominio Carrito — Single Source of Truth para contratos de carrito/checkout.
// Alineado con backend: Pedido (cabecera) + Carrito (líneas) + Aromas seleccionados.

export interface ItemCarrito {
  id_producto: number;
  codigo_producto: string;
  nombre: string;
  precio_venta: string;
  cantidad: number;
  aromas_seleccionados: number[];
  peso: string | null;
}

/** Clave única para merge de líneas: mismo producto + mismos aromas = misma línea */
export const claveItem = (item: ItemCarrito): string =>
  `${item.id_producto}|${item.aromas_seleccionados.sort().join(",")}`;

export interface CarritoState {
  items: ItemCarrito[];
  agregarItem: (item: ItemCarrito) => void;
  quitarItem: (id_producto: number, aromas_seleccionados: number[]) => void;
  actualizarCantidad: (id_producto: number, aromas_seleccionados: number[], cantidad: number) => void;
  vaciar: () => void;
  totalItems: () => number;
  totalPrecio: () => number;
}

export interface CheckoutPayload {
  metodo_pago: "efectivo" | "transferencia" | "tarjeta";
  direccion_envio: string;
  contacto_envio: string;
  observaciones?: string;
  // Nota: líneas se envían por separado a /ventas/carritos/ (precio server-side)
}

export interface PedidoCreado {
  id_pedido: number;
  numero_pedido: string;
  fecha_pedido: string;
  estado: string;
  metodo_pago: string;
  estado_pago: string;
  subtotal: string;
  descuento: string;
  iva: string;
  envio: string;
  total: string;
  direccion_envio: string;
  contacto_envio: string;
  observaciones: string;
  activo: boolean;
  stock_descontado: boolean;
  id_usuario: number;
}