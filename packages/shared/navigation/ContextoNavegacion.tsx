// packages/shared/navigation/ContextoNavegacion.tsx
// =====================================================================
// CONTEXTO DE NAVEGACIÓN — Stack-based routing sin React Navigation.
// Patrón: Provider + Custom Hooks (Context Pattern).
// Responsabilidades:
//   - Mantener pila de navegación (stack array)
//   - Exponer: navegar (push), reemplazar (reset), volver (pop)
//   - Tipar nombres de pantallas por rol
// No responsabilidades: UI, lógica de negocio, HTTP.
// =====================================================================

import React, { createContext, useContext, useState, ReactNode } from "react";

export type NombrePantalla =
  | "login" | "register"
  | "inicio"
  | "catalogo" | "detalleProducto" | "carrito" | "checkout" | "confirmacion" | "historial" | "perfil"
  | "pago" | "entrega"
  | "dashboard"
  | "inventario" | "compras" | "produccion" | "ventas" | "usuarios"
  // Maestros (Catálogos base)
  | "categorias" | "aromas" | "presentaciones" | "colores"
  // Maestros - Formulario
  | "categorias-form" | "aromas-form" | "presentaciones-form" | "colores-form"
  // Inventario
  | "inventario-form" | "stock-lotes" | "movimientos" | "mermas"
  // Compras
  | "proveedor-form" | "registrar-compra" | "detalle-compra"
  // Producción
  | "producto-form" | "formula" | "registrar-produccion" | "detalle-orden" | "mermas-produccion" | "seguimiento"
  // Usuarios
  | "usuario-form" | "lista-clientes"
  // Ventas / POS
  | "login-pos" | "pos" | "pos-checkout" | "pedidos" | "detalle-pedido" | "recibo" | "pagos" | "envios";

export type ParametrosPantalla = Record<string, unknown>;

interface EstadoNavegacion {
  pantalla: NombrePantalla;
  parametros: ParametrosPantalla;
  navegar: (p: NombrePantalla, params?: ParametrosPantalla) => void;
  reemplazar: (p: NombrePantalla, params?: ParametrosPantalla) => void;
  volver: () => void;
}

const ContextoNavegacion = createContext<EstadoNavegacion | null>(null);

export function ProveedorNavegacion({ children }: { children: ReactNode }) {
  const [pila, setPila] = useState<{ pantalla: NombrePantalla; parametros: ParametrosPantalla }[]>([
    { pantalla: "login", parametros: {} },
  ]);

  // navegar = "empujar" a la pila (detalle encima de catálogo, etc.)
  const navegar = (pantalla: NombrePantalla, parametros: ParametrosPantalla = {}) => {
    setPila((anterior) => [...anterior, { pantalla, parametros }]);
  };

  // reemplazar = "resetear" la pila a una sola pantalla raíz.
  // Lo usan los tabs: cambiar de pestaña NO debe acumular pila.
  const reemplazar = (pantalla: NombrePantalla, parametros: ParametrosPantalla = {}) => {
    setPila((anterior) => {
      const ultima = anterior[anterior.length - 1];
      if (ultima.pantalla === pantalla) return anterior; // ya estamos ahí, no hacer nada
      return [{ pantalla, parametros }];
    });
  };

  const volver = () => {
    setPila((anterior) =>
      anterior.length > 1 ? anterior.slice(0, -1) : anterior,
    );
  };

  const actual = pila[pila.length - 1];

  return (
    <ContextoNavegacion.Provider value={{ pantalla: actual.pantalla, parametros: actual.parametros, navegar, reemplazar, volver }}>
      {children}
    </ContextoNavegacion.Provider>
  );
}

export function useNavegacion(): EstadoNavegacion {
  const ctx = useContext(ContextoNavegacion);
  if (!ctx) throw new Error("useNavegacion debe usarse dentro de <ProveedorNavegacion>");
  return ctx;
}
