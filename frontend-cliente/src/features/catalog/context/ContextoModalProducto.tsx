// src/features/catalog/context/ContextoModalProducto.tsx
// =====================================================================
// PROVIDER DEL MODAL PRODUCTO — Un solo ModalProducto para toda la app.
// Expone abrirProducto/cerrarProducto; ninguna pantalla monta su propio modal.
// Se monta condicionalmente: al cerrar se desmonta y su estado (cantidad,
// aromas) se reinicia limpio para el siguiente producto.
// =====================================================================

import React, { createContext, useContext, useState, ReactNode } from "react";
import type { ProductoCatalogo } from "@stefany/shared";
import { ModalProducto } from "../components/ModalProducto";

interface EstadoModalProducto {
  abrirProducto: (producto: ProductoCatalogo) => void;
  cerrarProducto: () => void;
}

const ContextoModalProducto = createContext<EstadoModalProducto | null>(null);

export function ProveedorModalProducto({ children }: { children: ReactNode }) {
  const [producto, setProducto] = useState<ProductoCatalogo | null>(null);

  const abrirProducto = (p: ProductoCatalogo) => setProducto(p);
  const cerrarProducto = () => setProducto(null);

  return (
    <ContextoModalProducto.Provider value={{ abrirProducto, cerrarProducto }}>
      {children}
      {producto && (
        <ModalProducto visible producto={producto} onCerrar={cerrarProducto} />
      )}
    </ContextoModalProducto.Provider>
  );
}

export function useModalProducto(): EstadoModalProducto {
  const ctx = useContext(ContextoModalProducto);
  if (!ctx) {
    throw new Error("useModalProducto debe usarse dentro de <ProveedorModalProducto>");
  }
  return ctx;
}
