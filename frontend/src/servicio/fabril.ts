// src/servicio/fabril.ts
// =====================================================================
// SERVICIO FABRIL — endpoints de los módulos internos (inventario,
// compras, producción, ventas, usuarios). Todos requieren token JWT y
// en backend están protegidos con IsFabril/IsAuthenticated.
//
// DRF pagina las listas: { count, next, previous, results }
// Aquí siempre devolvemos el array `results` para simplificar las pantallas.
// =====================================================================

import { api } from "./api";
import type { MateriaPrima, StockMateriaPrima, Compra, Proveedor, OrdenProduccion } from "../models/inventario";
import type { ProductoTerminado } from "../models/producto";
import type { Pedido, Venta } from "../models/pedido";
import { extraerResultados } from "../models/paginacion";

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

export async function listarUsuarios() {
  const { data } = await api.get("/usuarios/");
  return extraerResultados(data);
}