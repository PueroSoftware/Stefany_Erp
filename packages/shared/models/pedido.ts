export interface Pedido {
  id_pedido: number;
  numero_pedido: string;
  id_usuario: number;
  fecha_pedido: string;
  estado: string;
  metodo_pago: string;
  estado_pago: string;
  subtotal: string;
  descuento: string;
  iva: string;
  envio: string;
  total: string;
  contacto_envio: string;
  activo: boolean;
  stock_descontado: boolean;
}

export interface Venta {
  id_venta: number;
  id_pedido: number;
  fecha_venta: string;
  total_venta: string;
  tipo_venta: string;
  vendedor: string;
  canal_venta: string;
  activo: boolean;
}