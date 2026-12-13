// packages/shared/features/fabril/types.ts
// Tipos del dominio Fabril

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