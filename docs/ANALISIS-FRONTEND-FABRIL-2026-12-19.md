# Análisis Técnico — frontend-fabril (2026-12-19)

**Objetivo:** Documentar estado actual, deuda técnica y plan de mejoras para afinar después de completar `frontend-cliente`.

---

## 📊 RESUMEN EJECUTIVO

| Aspecto | Estado | Puntuación |
|---------|--------|------------|
| **Arquitectura General** | Sólida, monorepo con shared package | ⭐⭐⭐⭐⭐ |
| **Patrones de Diseño** | Context Pattern, Facade, Composite, Factory | ⭐⭐⭐⭐⭐ |
| **TypeScript Strict** | 0 errores en 3 workspaces | ⭐⭐⭐⭐⭐ |
| **UX/UI Consistency** | Paleta KORA POS unificada, ScreenVariants | ⭐⭐⭐⭐ |
| **Accesibilidad** | Básica (falta focus visible, ARIA labels) | ⭐⭐ |
| **Testing** | Ausente (0 tests) | ❌ |
| **Performance** | Bundle 1.2MB, sin code-splitting | ⭐⭐⭐ |
| **Seguridad** | JWT + refresh, pero tokens en AsyncStorage | ⭐⭐⭐ |

---

## 1. ARQUITECTURA DE SOFTWARE

### ✅ LO CORRECTO — Patrones Bien Aplicados

| Patrón | Ubicación | Qué Resuelve |
|--------|-----------|--------------|
| **Facade (API Client)** | `packages/shared/api/client.ts` | Oculta Axios, inyecta Bearer, maneja refresh single-flight, encapsula storage |
| **Context Pattern (Auth/Nav)** | `AuthContext.tsx`, `ContextoNavegacion.tsx` | Estado global reactivo, API limpia via hooks (`useAuth`, `useNavegacion`) |
| **Composite (Screen)** | `packages/shared/layout/Screen.tsx` | Compose `StatusBar` + `SafeAreaView` + `Container` + `children` + `floatingContent` |
| **Factory (ScreenVariants)** | `ScreenVariants.content/form/dashboard/full/modal` | Pantallas semánticas sin repetir props (`maxWidth`) |
| **Repository/Facade (features/*/api)** | `fabril.api.ts`, `purchases.api.ts`, etc. | Normaliza DRF pagination (`extraerResultados`), tipado estricto |
| **Config Declarativa (tipos)** | `types.ts` por feature (`MAESTROS_CONFIG`, `PROVEEDOR_CAMPOS`) | 1 componente genérico = N pantallas (Open/Closed) |

### ⚠️ LO MEJORABLE — Deuda Técnica Arquitectónica

| # | Problema | Impacto | Solución |
|---|----------|---------|----------|
| **A1** | **Custom Navigation vs React Navigation** | Stack manual no soporta deep linking, transiciones nativas, gestures, restoration | Migrar a **Expo Router** (file-based routing) o **React Navigation v7** + `expo-router` integration |
| **A2** | **Un solo `AuthContext` para 2 apps** | Cliente y Fabril comparten `ProveedorAuth` pero UX de login difiere | Separar `AuthContext` base (shared) + `LoginScreen` por app (actual) ✅ — *Pero* `useIsFabril()` hardcoded `true` en fabril context |
| **A3** | **`extraerResultados` duplicado** | `fabril.api.ts` importa de `@stefany/shared` pero `purchases.api.ts` redefine localmente | Centralizar en `packages/shared/types/pagination.ts` (ya existe `RespuestaPaginada`, `extraerResultados`) |
| **A4** | **Barrel exports con colisiones** | `features/fabril/index.ts` exporta `pos` + `fabril.api` → TS2308 | Export explícito (ya corregido en v1.2.6) ✅ — Documentar regla: "no `export *` entre features con tipos compartidos" |
| **A5** | **Metro config duplicado** | `frontend-fabril/metro.config.js` y `frontend-cliente/metro.config.js` idénticos | Extraer a `packages/shared/metro.config.shared.js` + `require()` en ambos |

---

## 2. UX/UI — ANÁLISIS VISUAL Y DE INTERACCIÓN

### ✅ LO CORRECTO — Fundamentos Sólidos

| Aspecto | Evidencia |
|---------|-----------|
| **Design System Unificado** | `PALETA` KORA POS en `theme/colors.ts` (carbon, slate, arena, muted, badges semánticos) |
| **Layout System** | `ScreenVariants` (content/form/dashboard/full/modal) + `Container` responsive (mobile/tablet/desktop breakpoints) |
| **Componentes Base** | `FormField`, `SwitchField`, `BadgeEstado`, `InventarioTable`, `MaestroTable` reutilizados cross-features |
| **Consistencia Visual** | Dashboard v1.2.1, Maestros v1.2.2, Inventario v1.2.3, Compras v1.2.4 — misma paleta, sombras, borderRadius 16 |
| **Responsive Web** | `Container` usa `paddingHorizontalTablet/Desktop`, `ScreenVariants.dashboard` `maxWidth=1400` |
| **Estados Vacíos/Carga/Error** | `InventarioTable`/`MaestroTable` tienen `emptyMessage`, `loading`, `refreshing`, `onRefresh` |

### ⚠️ LO MEJORABLE — Gaps UX/UI

| # | Problema | Ubicación | Impacto Usuario |
|---|----------|-----------|-----------------|
| **U1** | **No hay focus visible** | Todos los `TouchableOpacity`, `TextInput` | Navegación teclado inaccesible (WCAG 2.4.7) |
| **U2** | **`Alert.alert` no funciona en web** | `ProfileScreen.tsx`, `RegistrarCompraScreen.tsx` (corregido v1.2.8 con banner inline) | Usuario no ve confirmaciones/errores en Chrome/Firefox |
| **U3** | **Selects nativos (Picker) no web** | `MateriaPrimaFormScreen` (`unidad_medida` select), `FormulaScreen` (insumo modal) | Dropdowns rotos en Expo Web |
| **U4** | **Sin skeleton loaders** | Listas (`InventoryScreen`, `PurchasesScreen`, `ProductionScreen`) | Percepción de lentitud (no hay placeholder mientras carga) |
| **U5** | **Submenús `BarraTabs` — UX inconsistente** | `BarraTabs.tsx`: tap abre submenú, pero tap fuera no cierra; z-index issues en web | Usuario pierde submenú al clickear fuera |
| **U6** | **No hay toast/notificaciones globales** | Cada pantalla maneja su propio `errorMsg`/`Alert` | Feedback fragmentado, no hay "guardado con éxito" global |
| **U7** | **Botón "Volver" en header solo en no-raíz** | `AppRoutes.tsx` condicional `!esRaiz` | Usuario no puede volver de `detalle-compra` → `compras` si navegó via submenú (stack no resetea) |
| **U8** | **Tipografía `Manuscrita` no cargada** | `theme/typography.ts` define pero `ThemeProvider` no registra font con `expo-font` | Títulos usan system font, no la marca |

### ❌ LO QUE DEBE EVITARSE — Anti-patrones Detectados

| # | Anti-patrón | Ejemplo | Por qué es malo |
|---|-------------|---------|-----------------|
| **X1** | **Hardcoded colors en componentes** | `LoginScreen.tsx` usa `PALETA` local en vez de `colores` shared | Rompe theming, duplicación, mantenimiento |
| **X2** | **`any` en tipos de navegación** | `ParametrosPantalla = Record<string, unknown>` | Pierde type-safety al pasar params entre pantallas |
| **X3** | **Lógica de negocio en componentes UI** | `RegistrarProduccionScreen` calcula totales, valida fases en 500+ líneas | Dificulta testing, reuso, debugging |
| **X4** | **Estados derivados no memoizados** | `DashboardScreen` KPIs en `useMemo` ✅ pero `FormulaScreen` filtros sin `useMemo` | Re-renders innecesarios en listas grandes |
| **X5** | **Imports relativos profundos** | `../../../features/auth/context/AuthContext` | Frágil a refactors, difícil de leer |

---

## 3. SEGURIDAD — ANÁLISIS OWASP

| Control | Estado | Hallazgo |
|---------|--------|----------|
| **A01: Broken Access Control** | ⚠️ Parcial | `useIsFabril()` hardcoded `true` en fabril; backend valida `IsFabril` pero frontend no verifica rol antes de renderizar tabs admin |
| **A02: Cryptographic Failures** | ✅ OK | JWT RS256/HS256 en backend, HTTPS en prod |
| **A03: Injection** | ✅ OK | Axios + DRF serializers validan; no SQL directo |
| **A04: Insecure Design** | ⚠️ Parcial | Tokens en `AsyncStorage` (web = localStorage accesible via XSS) — **Usar `expo-secure-store` en nativo + HttpOnly cookies en web** |
| **A05: Security Misconfiguration** | ⚠️ | `EXPO_PUBLIC_API_URL` no definida en prod (default localhost) |
| **A06: Vulnerable Components** | ✅ OK | `npm audit` limpio, deps pinneadas Expo 57 |
| **A07: Auth Failures** | ⚠️ | Refresh token sin rotación (backend emite nuevo refresh opcional); logout solo limpia local + blacklist |
| **A08: Software Integrity** | ✅ | `package-lock.json` commitado, workspaces npm |
| **A09: Logging Failures** | ❌ | No hay logging frontend (errores silenciosos en catch) |
| **A10: SSRF** | ✅ N/A | No fetch user-supplied URLs |

---

## 4. PERFORMANCE — BUNDLE Y RENDIMIENTO

```bash
# Estado actual
cd frontend-fabril && npx expo export --platform web
# Bundle: 1.2 MB (2 chunks)
# Chunk principal: ~800 KB gzipped
```

| Métrica | Actual | Objetivo | Acción |
|---------|--------|----------|--------|
| **Bundle Size** | 1.2 MB | < 500 KB gzipped | Code-splitting por feature (lazy load `features/fabril/*`) |
| **First Contentful Paint** | ~2.5s (web) | < 1.5s | Preload critical CSS, reduce main thread work |
| **React Query** | ❌ No usado en fabril | ✅ Usar para cache/server state | Migrar `fabril.api.ts` calls a `useQuery`/`useMutation` |
| **Zustand** | Solo en cliente (cart) | Usar para UI state global fabril | `useAuthStore`, `useNavigationStore` |
| **Images** | 213 MB sliders duplicados | WebP + R2 CDN | Optimizar assets, servir desde R2 |

---

## 5. TESTING — AUSENCIA TOTAL

| Tipo | Estado | Herramienta Recomendada |
|------|--------|-------------------------|
| **Unit** | ❌ 0 | Vitest + React Native Testing Library |
| **Integration** | ❌ 0 | MSW (mock API) + RNTL |
| **E2E** | ❌ 0 | Playwright (web) / Detox (native) |
| **Visual Regression** | ❌ 0 | Chromatic / Percy |
| **Accessibility** | ❌ 0 | jest-axe + @testing-library/jest-native |

---

## 6. PLAN DE MEJORAS PRIORIZADO (Roadmap Técnico)

### 🔴 CRÍTICO — Sprint 1 (Semana 1-2)

| # | Tarea | Esfuerzo | Archivos Afectados |
|---|-------|----------|-------------------|
| **1** | **Migrar a Expo Router** (file-based routing, deep linking, transiciones nativas) | 16h | `app/_layout.tsx`, `app/(auth)/login.tsx`, `app/(fabril)/dashboard.tsx`, eliminar `ContextoNavegacion`, `AppRoutes`, `BarraTabs` |
| **2** | **Secure Storage + HttpOnly Cookies** (reemplazar AsyncStorage tokens) | 8h | `packages/shared/api/client.ts` (storage adapters), backend `settings.py` (CORS + cookies) |
| **3** | **Global Toast/Notification System** (react-native-toast-message o custom Context) | 6h | `packages/shared/components/ToastProvider.tsx`, hook `useToast()` |
| **4** | **Focus Visible + Accessibility Labels** (WCAG 2.1 AA) | 8h | Todos `TouchableOpacity`, `TextInput`, `FormField` → `accessibilityRole`, `accessibilityLabel`, `focusable` |

### 🟡 ALTO — Sprint 2 (Semana 3-4)

| # | Tarea | Esfuerzo |
|---|-------|----------|
| **5** | **React Query Integration** (cache, dedupe, stale-while-revalidate, optimistic updates) | 12h |
| **6** | **Code Splitting + Lazy Load** (`React.lazy` + `Suspense` por feature: `inventario`, `compras`, `produccion`, `pos`, `usuarios`) | 8h |
| **7** | **Skeleton Loaders** (componentes `SkeletonList`, `SkeletonCard`, `SkeletonTable` en shared) | 6h |
| **8** | **Select/Web-Compatible Dropdown** (reemplazar `Picker` por `@gorhom/bottom-sheet` o custom modal buscable) | 8h |

### 🟢 MEDIO — Sprint 3 (Semana 5-6)

| # | Tarea | Esfuerzo |
|---|-------|----------|
| **9** | **Testing Setup** (Vitest + RNTL + MSW + Playwright E2E) | 16h |
| **10** | **ThemeProvider + Font Loading** (cargar `Manuscrita` via `expo-font`, `useFonts`) | 4h |
| **11** | **Unified Metro Config** (extraer a `packages/shared/metro.config.shared.js`) | 2h |
| **12** | **Params Type-Safety** (discriminated union `ParametrosPantalla` por ruta) | 6h |

### 🔵 BAJO — Backlog

| # | Tarea |
|---|-------|
| **13** | Virtualized Lists (`FlashList` @shopify) para listas > 100 items |
| **14** | Offline-First (React Query `persistQueryClient` + `expo-sqlite` local cache) |
| **15** | Storybook para design system compartido |
| **16** | i18n (react-i18next) para multi-idioma |

---

## 7. ARCHIVOS CLAVE A REVISAR/MODIFICAR (Rutas Exactas)

```
frontend-fabril/
├── src/
│   ├── App.tsx                           # Entry point — migrar a Expo Router
│   ├── navegacion/
│   │   ├── AppRoutes.tsx                 # ELIMINAR → Expo Router
│   │   ├── BarraTabs.tsx                 # ELIMINAR → Expo Router tabs
│   │   └── ContextoNavegacion.tsx        # ELIMINAR → useRouter/useSegments
│   ├── features/
│   │   ├── auth/screens/LoginScreen.tsx  # ✅ Bueno (ya usa PALETA local por wireframe)
│   │   ├── profile/screens/ProfileScreen.tsx  # ⚠️ Alert.alert → Toast
│   │   └── fabril/...                    # ✅ En shared, bien estructurado
└── metro.config.js                       # → require('../packages/shared/metro.config.shared')

packages/shared/
├── api/client.ts                         # 🔴 Secure storage + HttpOnly cookies
├── layout/Screen.tsx                     # ✅ Bueno
├── theme/
│   ├── colors.ts                         # ✅ PALETA KORA POS
│   ├── ThemeProvider.tsx                 # ⚠️ Cargar Manuscrita font
│   └── typography.ts                     # ✅ Definida
├── navigation/ContextoNavegacion.tsx     # 🔴 ELIMINAR → Expo Router
├── components/
│   ├── FormField.tsx                     # ⚠️ Añadir accessibilityProps
│   ├── ToastProvider.tsx                 # 🟡 NUEVO
│   └── Skeleton*.tsx                     # 🟡 NUEVO
├── hooks/
│   ├── useToast.ts                       # 🟡 NUEVO
│   └── useAuth.ts                        # ✅ Re-export AuthContext
└── metro.config.shared.js                # 🟢 NUEVO (compartir config)
```

---

## 8. CONCLUSIÓN Y PRÓXIMOS PASOS INMEDIATOS

### ✅ Lo que tienen BIEN (no tocar)
1. **Monorepo npm workspaces** + `tsc-alias` + shared package versionado
2. **Arquitectura por features** con config declarativa (1 genérico = N pantallas)
3. **Paleta KORA POS** unificada cross-apps
4. **ScreenVariants + Container** responsive layout system
5. **TypeScript strict 0 errores** en 3 workspaces
6. **API Facade** con refresh single-flight + interceptores
7. **Export web verificado** (bundles reales, no plantillas)

### 🚀 ACCIÓN INMEDIATA RECOMENDADA (Cuando termine frontend-cliente)

```bash
# 1. Instalar Expo Router
cd frontend-fabril
npx expo install expo-router react-native-safe-area-context react-native-screens

# 2. Crear estructura app/ (file-based routing)
mkdir -p app/(auth) app/(fabril)

# 3. Migrar LoginScreen → app/(auth)/login.tsx
# 4. Migrar DashboardScreen → app/(fabril)/dashboard.tsx
# 5. Configurar _layout.tsx con tabs + stack

# 6. En paralelo: Secure Storage
npm install expo-secure-store
# Actualizar packages/shared/api/client.ts con adapter pattern
```

### 📚 Lo que acabas de aprender

1. **Arquitectura actual es sólida pero usa navigation legacy** — Custom stack context no escala (deep linking, gestures, restoration). Expo Router es el estándar moderno.
2. **Tokens en AsyncStorage = vulnerabilidad XSS en web** — Necesitas `expo-secure-store` (nativo) + HttpOnly cookies (web) o migrar a backend BFF pattern.
3. **Design system existe pero le falta accesibilidad** — Focus visible, ARIA labels, screen reader support son deuda técnica WCAG.
4. **Testing ausente = riesgo de regresiones** — Vitest + RNTL + MSW + Playwright debe ser prioridad antes de añadir más features.
5. **Code-splitting crítico para bundle 1.2MB** — Lazy load por feature reduce initial JS ~60%.
6. **Shared package Metro config duplicado** — DRY: extraer a `packages/shared/metro.config.shared.js`.

---

## 📝 METADATOS DEL DOCUMENTO

- **Fecha:** 2026-12-19
- **Autor:** Análisis automático (Kilo + skills arquitecto-software + disenador-ux-ui)
- **Versión frontend-fabril:** v1.2.8 (commit 1bba374)
- **Estado:** Documentado para refinamiento post-frontend-cliente
- **Ubicación:** `docs/ANALISIS-FRONTEND-FABRIL-2026-12-19.md`
