// packages/shared/features/fabril/api/fabril.api.ts
// =====================================================================
// API FABRIL — Endpoints de módulos internos (inventario, compras, producción, ventas, usuarios).
// Patrón: Facade (oculta axios/endpoints) + funciones puras tipadas.
// Todos requieren token JWT y en backend están protegidos con IsFabril/IsAuthenticated.
// DRF pagina las listas: { count, next, previous, results } → devolvemos array `results`.
// Principio Single Responsibility: SOLO HTTP fabril.
// Principio Dependency Inversion: depende de abstracción `api` (shared/api/client).
// =====================================================================

import { api } from "@/api";
import {
  extraerResultados,
  type Compra,
  type MateriaPrima,
  type OrdenProduccion,
  type Pedido,
  type ProductoTerminado,
  type Proveedor,
  type StockMateriaPrima,
  type Usuario,
  type Venta,
} from "@/types";

// ---- INVENTARIO ----------------------------------------------------------

export async function listarMateriasPrimas(): Promise<MateriaPrima[]> {
  const { data } = await api.get("/inventario/materias-primas/");
  return extraerResultados(data);
}

export async function listarStock(): Promise<StockMateriaPrima[]> {
  const { data } = await api.get("/inventario/stock-materias-primas/");
  return extraerResultados(data);
}

// ---- COMPRAS -------------------------------------------------------------

export async function listarCompras(): Promise<Compra[]> {
  const { data } = await api.get("/compras/compras/");
  return extraerResultados(data);
}

export async function listarProveedores(): Promise<Proveedor[]> {
  const { data } = await api.get("/compras/proveedores/");
  return extraerResultados(data);
}

// ---- PRODUCCIÓN ----------------------------------------------------------

export async function listarProductosTerminados(): Promise<ProductoTerminado[]> {
  const { data } = await api.get("/produccion/productos-terminados/");
  return extraerResultados(data);
}

export async function listarOrdenesProduccion(): Promise<OrdenProduccion[]> {
  const { data } = await api.get("/produccion/ordenes-produccion/");
  return extraerResultados(data);
}

export async function actualizarPrecioProducto(id_producto: number, precio_venta: number): Promise<ProductoTerminado> {
  const { data } = await api.patch(`/produccion/productos-terminados/${id_producto}/`, { precio_venta });
  return data;
}

// ---- VENTAS --------------------------------------------------------------

export async function listarVentas(): Promise<Venta[]> {
  const { data } = await api.get("/ventas/ventas/");
  return extraerResultados(data);
}

export async function listarPedidos(): Promise<Pedido[]> {
  const { data } = await api.get("/ventas/pedidos/");
  return extraerResultados(data);
}

// ---- USUARIOS (solo fabril) ----------------------------------------------

export async function listarUsuarios(): Promise<Usuario[]> {
  const { data } = await api.get("/usuarios/");
  return extraerResultados(data);
}