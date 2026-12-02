# ADR-0001: Navegación propia sin React Navigation

- **Fecha:** 2026-09-21
- **Estado:** Aceptado
- **Autor:** José Puero

## Contexto

La app Expo (SDK 57) necesita navegación entre pantallas:
- 10 pantallas de cliente (Login, Register, Catalogo, DetalleImagen, Carrito, Checkout, Confirmacion, Historial, Perfil, Inicio)
- 6 pantallas fabriles (Dashboard, Inventario, Compras, Produccion, Ventas, Usuarios)
- Tabs inferiores por rol (cliente: 4 tabs; fabril: 7 tabs)
- Stack simple: pantallas raíz + detalle (Catálogo → DetalleImagen)

Opciones evaluadas:
1. **React Navigation v6** (estándar de la industria)
2. **Expo Router** (file-based, nuevo en SDK 50+)
3. **Navegación propia** (React Context + pila manual)

## Decisión

**Implementar navegación propia** con:
- `ContextoNavegacion.tsx` — `createContext` + `useState` para pila (`pila[]`)
- `AppRoutes.tsx` — resuelve pantalla actual contra mapa por rol (`PANTALLAS_CLIENTE` / `PANTALLAS_FABRIL`)
- `BarraTabs.tsx` — tabs inferiores con `reemplazar()` (no acumulan pila)
- `useNavegacion()` — hook tipado con `navegar()`, `reemplazar()`, `volver()`

## Consecuencias

### Positivas
- **Cero dependencias** de navegación (menos bundle, menos breaking changes)
- **Control total** del ciclo de vida: `reemplazar()` resetea pila al cambiar tab (evita stacks infinitos)
- **Funciona idéntico en Web / Android / iOS** (React Navigation tiene bugs en `react-native-web` con `SafeAreaProvider`)
- **TypeScript nativo:** `NombrePantalla` union type da autocompletado y exhaustividad
- **Simple:** 3 archivos, ~150 líneas, sin `navigation` prop drilling

### Negativas
- **No estándar:** nuevo desarrollador debe aprender el patrón
- **Sin deep linking** nativo (URLs no mapean a pantallas)
- **Sin animaciones** de transición (slide, fade) — habría que implementarlas
- **Sin `goBack()` global** en gestures (swipe back en iOS)
- **Testing:** hay que mockear el contexto en tests de pantallas

### Riesgos mitigados
- Si la app crece >20 pantallas o necesita deep linking → migrar a Expo Router (file-based, compatible con la estructura actual)
- Documentado en `ContextoNavegacion.tsx` con JSDoc y tipos estrictos

## Alternativas rechazadas

| Opción | Por qué no |
|--------|------------|
| React Navigation v6 | `SafeAreaProvider` rompe en web (`ref` inválido en DOM); New Architecture obligatoria en SDK 57 = riesgo |
| Expo Router | Requiere reestructurar a `app/` directory; migración grande para valor inmediato bajo |

## Referencias
- `frontend/src/navegacion/ContextoNavegacion.tsx`
- `frontend/src/navegacion/AppRoutes.tsx`
- `frontend/src/navegacion/BarraTabs.tsx`
- `MemoriaEngram.md` sección "Decisión de diseño clave — Navegación propia"