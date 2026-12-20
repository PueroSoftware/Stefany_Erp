// src/features/catalog/hooks/useCatalogo.ts
// =====================================================================
// HOOK useCatalogo — Fetch paginado del catálogo público.
// Extraído de CatalogScreen para reutilizarlo en portada y catálogo.
// Fuente: GET /produccion/productos-terminados/catalogo/?page=N
// =====================================================================

import { useCallback, useEffect, useState } from "react";
import { api } from "@stefany/shared";
import type { ProductoCatalogo, CatalogoResponse } from "@stefany/shared";

export function useCatalogo() {
  const [productos, setProductos] = useState<ProductoCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const fetchCatalogo = useCallback(async (pageNum: number, append: boolean) => {
    try {
      setError("");
      if (!append) setLoading(true);
      const { data } = await api.get<CatalogoResponse>(
        `/produccion/productos-terminados/catalogo/?page=${pageNum}`
      );
      setProductos((prev) => (append ? [...prev, ...data.results] : data.results));
      setHasMore(!!data.next);
      setPage(pageNum);
    } catch {
      setError("No se pudo cargar el catálogo");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogo(1, false);
  }, [fetchCatalogo]);

  const cargarMas = useCallback(() => {
    if (!loading && hasMore) {
      fetchCatalogo(page + 1, true);
    }
  }, [loading, hasMore, page, fetchCatalogo]);

  const recargar = useCallback(() => {
    fetchCatalogo(1, false);
  }, [fetchCatalogo]);

  return { productos, loading, error, hasMore, cargarMas, recargar };
}
