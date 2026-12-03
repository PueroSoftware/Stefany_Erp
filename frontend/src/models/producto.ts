export interface ProductoTerminado {
  id_producto: number;
  codigo_producto: string;
  nombre: string;
  id_aroma: number;
  id_color: number;
  id_presentacion: number;
  tipo: string;
  stock_disponible: number;
  stock_reservado: number;
  stock_minimo: number;
  stock_maximo: number;
  precio_costo: string;
  precio_venta: string;
  calificacion_promedio: string;
  total_resenas: number;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}