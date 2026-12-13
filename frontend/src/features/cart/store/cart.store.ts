// src/features/cart/store/cart.store.ts
// =====================================================================
// ZUSTAND STORE PARA CARRITO — Estado global persistente (AsyncStorage).
// Patrón: Store Pattern (Zustand) + Persist Middleware.
// Responsabilidades:
//   - Mantener items[] con merge por clave compuesta (producto + aromas)
//   - Exponer acciones puras: agregarItem, quitarItem, actualizarCantidad, vaciar
//   - Selectores derivados: totalItems(), totalPrecio()
//   - Persistencia automática en AsyncStorage (survive reload)
// No responsabilidades: HTTP (delegado a checkout.api.ts), navegación, UI.
// Principio Single Responsibility: SOLO estado de carrito + lógica de merge.
// Principio Open/Closed: extensible via middleware sin tocar lógica base.
// =====================================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CarritoState, ItemCarrito, claveItem } from "../types";

// Implementación interna de claveItem (evita import circular con types)
const makeKey = (id_producto: number, aromas: number[]): string =>
  `${id_producto}|${aromas.sort().join(",")}`;

/**
 * Factory del store Zustand (función pura que retorna el estado + acciones).
 * Separado del `create` para testabilidad y claridad (Factory Pattern).
 * 
 * Lógica de merge encapsulada:
 *   - claveItem = `${id_producto}|${aromas_ordenados}` identifica línea única
 *   - agregarItem: si existe clave → suma cantidad; si no → push al frente (índice 0 = más reciente)
 *   - actualizarCantidad: cantidad <= 0 → quitarItem (borra línea)
 *   - vaciar: reset items[]
 * 
 * @returns Estado y acciones tipadas CarritoState
 */
const createCartStore = (set: any, get: any): CarritoState => ({
  items: [] as ItemCarrito[],

  /**
   * Añade item al carrito con merge por clave compuesta.
   * Si ya existe misma combinación producto+aromas, suma cantidad.
   * Nuevo item va al frente (índice 0) para mostrar lo último arriba.
   */
  agregarItem: (nuevo: ItemCarrito) => {
    const key = makeKey(nuevo.id_producto, nuevo.aromas_seleccionados);
    set((state: CarritoState) => {
      const idx = state.items.findIndex((it) => makeKey(it.id_producto, it.aromas_seleccionados) === key);
      if (idx >= 0) {
        const items = [...state.items];
        items[idx] = { ...items[idx], cantidad: items[idx].cantidad + nuevo.cantidad };
        return { items };
      }
      return { items: [nuevo, ...state.items] };
    });
  },

  /**
   * Quita item del carrito por clave compuesta (producto + aromas).
   * Filtra inmutablemente el array.
   */
  quitarItem: (id_producto: number, aromas: number[]) => {
    const key = makeKey(id_producto, aromas);
    set((state: CarritoState) => ({
      items: state.items.filter((it) => makeKey(it.id_producto, it.aromas_seleccionados) !== key),
    }));
  },

  /**
   * Actualiza cantidad de una línea específica.
   * Si cantidad <= 0, delega a quitarItem (borra la línea).
   * Inmutable: map crea nuevo array con item modificado.
   */
  actualizarCantidad: (id_producto: number, aromas: number[], cantidad: number) => {
    const key = makeKey(id_producto, aromas);
    if (cantidad <= 0) {
      get().quitarItem(id_producto, aromas);
      return;
    }
    set((state: CarritoState) => ({
      items: state.items.map((it) =>
        makeKey(it.id_producto, it.aromas_seleccionados) === key ? { ...it, cantidad } : it
      ),
    }));
  },

  /** Vacía completamente el carrito (reset inmutable) */
  vaciar: () => set({ items: [] }),

  /** Selector derivado: suma de cantidades de todos los items */
  totalItems: () => get().items.reduce((s: number, it: ItemCarrito) => s + it.cantidad, 0),

  /** Selector derivado: suma de precio_venta * cantidad de todos los items */
  totalPrecio: () =>
    get().items.reduce((s: number, it: ItemCarrito) => s + Number(it.precio_venta) * it.cantidad, 0),
});

/**
 * Store Zustand persistente con AsyncStorage.
 * Configuración:
 *   - name: "carrito-store" (clave en storage)
 *   - storage: AsyncStorage via createJSONStorage
 *   - partialize: solo persiste `items` (acciones y selectores no se serializan)
 * 
 * Patrón: Persist Middleware = Decorator Pattern (añade persistencia sin modificar store base).
 */
export const useCarritoStore = create<CarritoState>()(
  persist(createCartStore, {
    name: "carrito-store",
    storage: createJSONStorage(() => AsyncStorage),
    partialize: (state) => ({ items: state.items }),
  })
);

/**
 * Hooks de conveniencia para selectores comunes (evita repetición en componentes).
 * Principio DRY: un solo lugar para selectores frecuentes.
 */
export const useCarritoItems = () => useCarritoStore((s) => s.items);
export const useCarritoTotalItems = () => useCarritoStore((s) => s.totalItems);
export const useCarritoTotalPrecio = () => useCarritoStore((s) => s.totalPrecio);
export const useCarritoActions = () => useCarritoStore((s) => ({
  agregarItem: s.agregarItem,
  quitarItem: s.quitarItem,
  actualizarCantidad: s.actualizarCantidad,
  vaciar: s.vaciar,
}));