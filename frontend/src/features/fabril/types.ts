// src/features/fabril/types.ts
// Tipos del dominio Fabril — Single Source of Truth.
// Re-exporta tipos de modelos existentes para uso interno.

export type { MateriaPrima, StockMateriaPrima, Compra, Proveedor, OrdenProduccion } from "../../models/inventario";
export type { ProductoTerminado } from "../../models/producto";
export type { Pedido, Venta } from "../../models/pedido";
export type { Usuario } from "../../models/usuario";

// Tipos específicos del Dashboard
export interface DashboardResumen {
  materias: number;
  compras: number;
  ordenes: number;
  ventas: number;
}

export interface TarjetaDashboard {
  nombre: "inventario" | "compras" | "produccion" | "ventas" | "usuarios";
  titulo: string;
  descripcion: string;
}

export const TARJETAS_DASHBOARD: TarjetaDashboard[] = [
  { nombre: "inventario", titulo: "Inventario", descripcion: "Materias primas y stock" },
  { nombre: "compras", titulo: "Compras", descripcion: "Proveedores y adquisiciones" },
  { nombre: "produccion", titulo: "Produccion", descripcion: "Ordenes y productos" },
  { nombre: "ventas", titulo: "Ventas", descripcion: "Pedidos y facturacion" },
  { nombre: "usuarios", titulo: "Usuarios", descripcion: "Clientes y administradores" },
];