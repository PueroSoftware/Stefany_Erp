// Tipos alineados con backend: ProductoCatalogoSerializer (público) + ProductoTerminadoSerializer (admin)

/** Aroma del catálogo público (GET /produccion/aromas/) — incluye descripción y estado */
export interface Aroma {
  id_aroma: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
}

/** Aroma anidado en ProductoCatalogo (solo id + nombre) */
export interface AromaSimple {
  id: number;
  nombre: string;
}

export interface ProductoCatalogo {
  id_producto: number;
  codigo_producto: string;
  nombre: string;
  descripcion: string;
  tipo: "jabon" | "kit" | "promocion" | "muestra";
  peso: string | null;
  color: string | null;
  precio_venta: string;
  stock_disponible: number;
  aromas_por_unidad: number;
  aromas: AromaSimple[];
}

export interface ItemCarrito {
  id_producto: number;
  codigo_producto: string;
  nombre: string;
  precio_venta: string;
  cantidad: number;
  aromas_seleccionados: number[];
  peso: string | null;
}

export interface CatalogoResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ProductoCatalogo[];
}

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