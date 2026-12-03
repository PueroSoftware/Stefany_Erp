export interface MateriaPrima {
  id_insumo: number;
  id_categoria: number;
  nombre: string;
  unidad_medida: string;
  stock_minimo: string;
  stock_maximo: string;
  precio_promedio: string;
  fecha_creacion: string;
  activo: boolean;
}

export interface StockMateriaPrima {
  id_stock: number;
  id_insumo: number;
  lote: string;
  cantidad_disponible: string;
  cantidad_reservada: string;
  fecha_entrada: string;
  fecha_vencimiento: string;
  precio_compra: string;
  ubicacion: string;
  estado: string;
  activo: boolean;
}

export interface Compra {
  id_compra: number;
  id_proveedor: number;
  numero_factura: string;
  tipo_factura: string;
  fecha_compra: string;
  fecha_recepcion: string;
  subtotal: string;
  iva: string;
  descuento: string;
  total: string;
  estado: string;
  documento_url: string;
}

export interface Proveedor {
  id_proveedor: number;
  nombre: string;
  ruc_ci: string;
  contacto: string;
  telefono: string;
  estado: string;
  activo: boolean;
}

export interface OrdenProduccion {
  id_orden: number;
  numero_orden: string;
  id_producto: number;
  cantidad_producir: number;
  cantidad_producida: number;
  fecha_programada: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: string;
  prioridad: string;
  responsable: string;
  costo_total: string;
  costo_unitario: string;
  activo: boolean;
}