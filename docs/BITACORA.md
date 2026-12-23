# Bitácora Unificada — ERP TiendaSoap

> **Formato:** Un solo archivo, ordenado cronológicamente por mes y día.  
> **Propósito:** Registro de aprendizaje y trabajo diario (NO documento técnico).  
> **Actualización:** Append-only al cierre de cada sesión.  
> **Fuente:** Consolidación de `docs/bitacora/YYYY-MM.md` (6 archivos) → 2026-12-05.

---

## 📅 NOVIEMBRE 2025

### 2025-11-08

#### Hecho
- Inicialización del repositorio Git (commit `a7f74c5`)
- Estructura base del proyecto Django (`backend/`) con apps: core, inventario, compras, produccion, ventas
- Configuración inicial de GitLab CI (SAST + Secret Detection) — commits `f1cb8a9`, `cfd0653`

#### Archivos
- `backend/config/settings.py` (base)
- `backend/manage.py`
- `.gitlab-ci.yml`
- `.gitignore`

#### Decisiones
- Monorepo único (backend + frontend en la misma raíz)
- PostgreSQL como motor de BD principal
- Django REST Framework + SimpleJWT para API

#### Pendientes
- Modelos y migraciones
- Autenticación JWT
- Frontend

---

### 2025-11-15 a 2025-11-30

> **Nota:** No hay commits en este período. El desarrollo continuó en local sin versionar.

#### Presumible (reconstruido desde código)
- Modelo `Usuario` custom (`AbstractBaseUser`, `correo` como `USERNAME_FIELD`)
- ENUMs en PostgreSQL: `metodo_pago`, `estado_pedido`, `estado_pago`, `tipo_envio`, `tipo_venta`, `estado_envio`
- Trigger `set_fecha_actualizacion` para `fecha_actualizacion` automático
- Apps Django con estructura base: `models.py`, `serializers.py`, `views.py`, `urls.py`, `admin.py`

---

## 📅 AGOSTO 2026

### 2026-08-24

#### Hecho
- Actualización de `README.md` y `Readme.md` (commits `65352d3`, `a161690`)
- Descripción del proyecto: "ERP-Tienda Electronica con Object-storage R2, Django 6.0.8 + DRF + JWT, React Native / Expo 57, PostgreSQL / SQLite en tests"

#### Archivos
- `README.md`
- `Readme.md`

#### Decisiones
- Stack confirmado: Django 6.0.8, Expo SDK 57, PostgreSQL, Cloudflare R2
- README principal en `README.md` (eliminar `Readme.md` duplicado después)

#### Pendientes
- Unificar READMEs
- Documentar credenciales en `.env.example`

---

## 📅 SEPTIEMBRE 2026

> **Período principal de desarrollo.** Commits del 2026-09-21 (`1382f15` a `32971e1`).

---

### 2026-09-21 — Sprint final: Backend + Frontend + Git Sync

#### Hecho (commit `1382f15` — "ERP Stefanny: Django 6.0.8 backend + Expo 57 frontend")

##### Backend
- **Auth JWT completo:**
  - `TokenObtainPairView` (login) → `{access, refresh}`
  - `TokenRefreshView` → nuevo access
  - `RegisterView` → `{message, token, usuario}` (⚠️ contrato distinto al frontend)
  - `MeView` (GET/PUT `/api/auth/me/`) — usa `UsuarioSerializer`
- **Permisos por rol (`core/permissions.py`):**
  - `IsFabril` — solo usuarios `tipo=fabril`
  - `IsFabrilOrReadOnly` — GET público, escritura solo fabril
  - `IsFabrilOrClienteWrite` — GET/POST autenticado, PUT/DELETE solo fabril
  - `IsOwnerOrFabril` — aislamiento por dueño (cliente ve solo lo suyo)
- **5 apps con ViewSets CRUD:**
  - `inventario`: MateriaPrima, StockMateriaPrima, MovimientoStock, Categoria, etc.
  - `compras`: Proveedor, Compra, DetalleCompra + `/sp/registrar-compra/` transaccional
  - `produccion`: ProductoTerminado, FormulaProducto, OrdenProduccion, DetalleProduccion, Aroma, Color, Presentacion + catálogo público con filtros
  - `ventas`: Pedido, Carrito, Venta, DetalleVenta, Pago, Envio, HistorialNavegación + descuento de stock atómico al confirmar
  - `core`: Usuario, ObjectStorage (R2)
- **Catálogo de imágenes R2:** `ObjectStorageViewSet` (ReadOnly, público en GET, `filterset_fields=["grupo"]`)
- **Settings:** `REST_FRAMEWORK` con JWT, paginación 20, filtros; `SIMPLE_JWT` con `USER_ID_FIELD=id_usuario`, access 1h, refresh 7d
- **Tests:** `core/tests.py` — 10 tests (storage + auth), `settings_test.py` con SQLite in-memory

##### Frontend (Expo SDK 57 + React 19 + TypeScript)
- **Capa API (`servicio/api.ts`):** Axios + interceptores (Bearer + refresh automático en 401) — ⚠️ `BASE_URL=10.0.2.2`
- **Auth (`servicio/auth.ts`, `ContextoAuth.tsx`):** login, register, fetchMe, logout, checkSession — ⚠️ espera `data.usuario` que login no devuelve
- **Navegación propia (`ContextoNavegacion.tsx`, `AppRoutes.tsx`, `BarraTabs.tsx`):** pila de pantallas, tabs por rol, sin React Navigation
- **Pantallas cliente (9):** Login, Register, Catalogo, DetalleImagen, Carrito, Checkout, Confirmacion, Historial, Perfil — ⚠️ Carrito/Checkout/Confirmacion/Historial son placeholders
- **Pantallas fabril (6):** Dashboard, Inventario, Compras, Produccion, Ventas, Usuarios — listas con `fabril.ts`
- **Tema:** `colores.ts`, `tipografia.ts`, `ThemeProvider.tsx` (tokens centralizados)
- **Componentes compartidos:** `Header`, `Card`, `ButtonPrimary`, `Input`, `Chips` — ⚠️ no se usan en pantallas
- **TypeScript strict:** `tsc --noEmit` → 0 errores

##### Git
- Remotes: `origin` → GitLab, GitHub configurado pero no como remote
- `.gitignore` correcto (venv, node_modules, .env, __pycache__)
- Push completo a ambos (commit `228ddf4`)

#### Archivos principales
```
backend/config/settings.py
backend/core/{models,serializers,views,permissions,auth_urls}.py
backend/inventario/{models,serializers,views,urls}.py
backend/compras/{models,serializers,views,urls}.py
backend/produccion/{models,serializers,views,urls}.py
backend/ventas/{models,serializers,views,urls}.py
backend/tests_api.py
frontend/src/{pantallas,servicio,contexto,navegacion,tema,componentes,models,hooks}/*.tsx
frontend/src/tema/{colores,tipografia,ThemeProvider}.ts
frontend/App.tsx
frontend/package.json, tsconfig.json, app.json
```

#### Decisiones clave (→ ADRs)
1. **Navegación propia** en vez de React Navigation (ADR-0001)
2. **Django + PostgreSQL** (no Express + MariaDB) (ADR-0002)
3. **Monorepo** único con backend/ y frontend/
4. **AsyncStorage** para tokens (web) en vez de SecureStore (nativo)

#### Pendientes críticos (→ P-01..P-04)
- [ ] **P-01:** Login no devuelve `usuario` → frontend rompe en `data.usuario.tipo`
- [ ] **P-02:** Register devuelve `{token, message, usuario}` vs `{access, refresh, usuario}` esperado
- [ ] **P-03:** Refresh guarda `data.refresh=undefined` (backend no rota refresh)
- [ ] **P-04:** Catalogo asigna respuesta paginada `{count, results}` directo a FlatList

#### Pendientes funcionales
- [ ] Carrito real (Zustand instalado, no usado)
- [ ] Checkout → POST `/api/ventas/pedidos/`
- [ ] Confirmacion muestra nº pedido
- [ ] Historial lista pedidos del usuario
- [ ] React Query para cache

#### Pendientes infra
- [ ] Repos a Private (GitHub + GitLab)
- [ ] `.env.example`
- [ ] CI que corra tests (hoy solo SAST)
- [ ] `banner.svg` 6.5 MB optimizar

---

### 2026-09-21 — Commits de sincronización y memoria

#### `228ddf4` — "Merge remote-tracking branches + resolucion README.md"
- Merge de historias divergentes GitHub/GitLab
- Resolución de conflictos en README

#### `347b371` — "MemoriaEngram actualizada: estado completo, pendientes, pasos de reconstrucción"
- `MemoriaEngram.md` actualizada con estado ~80%, credenciales, pendientes

#### `32971e1` — "Respaldo mem0: exportacion completa de todas las memorias al repo"
- `MemoriaEngram_backup.md` (export de mem.ai)
- `.kilo/` (planes de automatización)

---

### Resumen del mes

| Métrica | Valor |
|---------|-------|
| Commits | 8 (todos el 2026-09-21) |
| Archivos backend | ~40 (.py) |
| Archivos frontend | ~30 (.tsx/.ts) |
| Tests backend | 10/10 pasando |
| TypeScript frontend | 0 errores |
| Pendientes críticos | 4 (P-01..P-04) |
| Vulnerabilidades conocidas | 5 (S-01..S-05) |

---

## 📅 OCTUBRE 2026

> **Período de auditoría y análisis.** Sin commits en el repo (trabajo en local / asistente IA).

---

### 2026-10-19 — Auditoría técnica completa

#### Hecho
- **Revisión exhaustiva del código** (backend + frontend) por asistente IA
- Generación de **`Seguimiento_StefanyERP.xlsx`** con 6 hojas:
  1. **Resumen** — ejecutivo + conteo por prioridad
  2. **Estado_General** — 18 áreas con estado LISTO/PARCIAL/PENDIENTE/A CORREGIR
  3. **Pendientes** — **P-01 a P-21** con evidencia (archivo:línea) y prioridad
  4. **Seguridad** — **S-01 a S-15** con OWASP Top 10 y remediación
  5. **Auth_JWT** — **J-01 a J-12** del ciclo de tokens
  6. **Endpoints** — mapa frontend ↔ backend con "¿coincide?"

#### Hallazgos confirmados contra código

##### Críticos (4)
| ID | Hallazgo | Evidencia |
|----|----------|-----------|
| **P-01** | Login no devuelve `usuario` | `core/auth_urls.py` usa `TokenObtainPairView` estándar |
| **P-02** | Register contrato roto | `core/views.py:RegisterView` devuelve `{token, message, usuario}` |
| **P-03** | Refresh guarda `undefined` | `servicio/api.ts:32` + `ROTATE_REFRESH_TOKENS=False` |
| **P-04** | Catalogo paginación rota | `Catalogo.tsx:21` asigna `{count, results}` a FlatList |

##### Altos (6)
| ID | Hallazgo | Evidencia |
|----|----------|-----------|
| **P-05** | `BASE_URL` hardcodeada `10.0.2.2` | `servicio/api.ts:4` |
| **P-06** | Login custom necesario | `core/views.py` / `serializers.py` |
| **P-07** | Carrito real con Zustand | `Carrito.tsx` → `items = []` hardcodeado |
| **P-08** | Checkout sin implementar | `Checkout.tsx` botón sin `onPress` |
| **P-09** | Confirmacion/Historial placeholders | `Confirmacion.tsx`, `Historial.tsx` |
| **P-10** | React Query/Zustand sin usar | `package.json` instalados, 0 imports |

##### Seguridad críticos/altos (5)
| ID | Severidad | Hallazgo | OWASP | Evidencia |
|----|-----------|----------|-------|-----------|
| **S-01** | CRÍTICA | Escalada via `PUT /api/auth/me/` (tipo editable) | A01 | `MeView.put` + `UsuarioSerializer` |
| **S-02** | CRÍTICA | Auto-registro como `fabril` | A01 | `RegisterSerializer.fields` incluye `tipo` |
| **S-03** | ALTA | `FormulaProductoViewSet` sin permisos | A01 | `produccion/views.py:44` |
| **S-04** | ALTA | Usuarios bloqueados/inactivos loguean | A07 | `Usuario.estado/activo` no validado en login |
| **S-05** | ALTA | Sin throttling en login/refresh | A07 | `REST_FRAMEWORK` sin `DEFAULT_THROTTLE_CLASSES` |

##### Técnicos confirmados
- `FormulaProductoViewSet` **sin `permission_classes`** → hereda `IsAuthenticatedOrReadOnly`
- Descuento de stock **sin `select_for_update`** → `grep` 0 resultados en backend
- `RegistrarCompraView` usa `float()` y `data[...]` directo → `compras/views.py:42,57`
- Migración seed catálogos existe → `produccion/migrations/0004_seed_catalogos.py`
- Credenciales `admin123` en `datos_sql.md` y `MemoriaEngram.md` (trackeadas en Git)

#### Decisiones
- Documentar todo en Excel para no perderlo (fuera de Git ⚠️)
- Priorizar corrección de P-01..P-04 y S-01..S-02 antes de cualquier deploy
- Definir pasarela de pago como microservicio C# separado (ADR-0003 propuesto)

#### Pendientes
- [ ] Mover Excel a `docs/` y versionar
- [ ] Rotar credenciales filtradas (`admin123`, R2 keys)
- [ ] Crear `.env.example`
- [ ] Implementar fixes P-01..P-04
- [ ] Implementar fixes S-01, S-02
- [ ] Definir arquitectura de pagos (Django ↔ C#)

---

### 2026-10-20 a 2026-10-31

> Sin actividad registrada. El Excel quedó en carpeta local sin commitear.

---

## 📅 NOVIEMBRE 2026

---

### 2026-11-15 a 2026-11-27

> Sin commits en el repo principal. Trabajo en repositorio separado de landing page.

#### Contexto
- Repositorio `Tajmeel_Stefany` (GitHub) desplegado en Vercel
- Landing page estática HTML + Bootstrap 5.2.3 (plantilla Start Bootstrap "New Age")
- **No es el frontend del ERP** (Expo/React Native), es la web pública de la marca

---

### 2026-11-28 — Despliegue landing en Vercel

#### Hecho
- Deploy de `https://tajmeel-stefany.vercel.app` en Vercel
- 9 páginas HTML: `index`, `about`, `vcard1-4`, `galeria`, `Contacto`, `gracias`
- Assets: ~7.6 MB en home, ~19 MB en galería, ~15 MB en vcard1
- Formulario de contacto con `data-netlify="true"` **pero en Vercel** → POST 405
- Enlace "Tienda" → `www.tajmeel-stefany.onlinewebshop.net` → **DNS NXDOMAIN**
- Botón "Velas Parafina" sin handler, badges app stores a `#!`
- Telegram URL mal formada (`@` en path)

#### Hallazgos de la revisión (2026-12-01)

| Categoría | Problema |
|-----------|----------|
| **Negocio** | Tienda caída (DNS), formulario no envía (405) |
| **Rendimiento** | 7.6 MB home, 19 MB galería (PNG sin optimizar), 2 videos autoplay 1.2 MB |
| **Accesibilidad** | 18 `target="_blank"` sin `rel`, burbuja contacto no es `<button>`, flechas slider sin `aria-label` |
| **SEO** | Sin `robots.txt`, `sitemap.xml`, `canonical`, `og:image` relativa |
| **Seguridad** | Sin CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` |
| **HTML** | Inválido: `<a>` anidados, `</button>` huérfano, `px-5` en móvil |

#### Decisiones
- **No mezclar** landing y ERP en la misma documentación
- Landing → repositorio separado (`Tajmeel_Stefany`)
- ERP → este repo (`stefany_erp`) con docs unificadas
- Formulario de contacto: migrar a Netlify o usar Vercel Serverless Function
- Tienda: apuntar al ERP real cuando esté desplegado

---

### 2026-11-30

> Preparación de unificación documental (esta bitácora).

---

## 📅 DICIEMBRE 2026

---

### 2026-12-01 — Unificación de documentación y bitácora

#### Hecho
- **Análisis completo del proyecto** (backend + frontend + landing) por asistente IA
- **Identificación:** landing en Vercel (`tajmeel-stefany.vercel.app`) **no es** el frontend del ERP
- **Auditoría de seguridad** del backend: 15 hallazgos (S-01..S-15), 2 CRÍTICOS (escalada de privilegios)
- **Auditoría UX/UI** del frontend Expo: ~40% cumplimiento, carrito/checkout placeholders
- **Auditoría de la landing:** tienda caída, formulario 405, 7.6-19 MB assets, HTML inválido
- **Inventario documental:** 17 archivos `.md`, 1 Excel (fuera de Git), 0 OpenAPI, 0 ADRs, 0 CHANGELOG
- **Creación de estructura `docs/`** unificada:
  ```
  docs/
  ├── README.md           # índice
  ├── CHANGELOG.md        # historial versiones
  ├── 01-ARCHITECTURE.md  # arquitectura
  ├── 02-DATA-MODEL.md    # modelo datos
  ├── 03-API.md           # endpoints (pendiente OpenAPI)
  ├── 04-DEPLOYMENT.md    # Render + Neon + Vercel
  ├── 05-SECURITY.md      # S-01..S-15
  ├── 06-TESTING.md       # tests
  ├── 07-PAYMENTS.md      # pasarela Django ↔ C#
  ├── 08-ROADMAP.md       # P-01..P-21 (ex-Excel)
  ├── adr/                # ADR-0001..0003
  └── bitacora/           # 2025-11, 2026-08, 2026-09, 2026-10, 2026-11, 2026-12
  ```

#### Archivos creados/actualizados
| Archivo | Acción |
|---------|--------|
| `docs/README.md` | Nuevo - índice maestro |
| `docs/CHANGELOG.md` | Nuevo - Keep a Changelog desde 2025-11 |
| `docs/bitacora/2025-11.md` | Nuevo - reconstruido desde primer commit |
| `docs/bitacora/2026-08.md` | Nuevo - actualización README |
| `docs/bitacora/2026-09.md` | Nuevo - sprint principal (8 commits) |
| `docs/bitacora/2026-10.md` | Nuevo - auditoría + Excel |
| `docs/bitacora/2026-11.md` | Nuevo - landing Vercel + revisión |
| `docs/bitacora/2026-12.md` | **Este archivo** |
| `docs/adr/0001-navegacion-propia.md` | Nuevo - decisión navegación |
| `docs/adr/0002-django-vs-express.md` | Nuevo - stack Django |
| `docs/adr/0003-pasarela-csharp.md` | Nuevo - microservicio pagos |
| `.env.example` | Nuevo - plantilla backend |
| `.env.example.frontend` | Nuevo - plantilla frontend |

#### Decisiones
1. **Excel → Markdown versionado**: `Seguimiento_StefanyERP.xlsx` → `docs/08-ROADMAP.md` + `docs/05-SECURITY.md`
2. **Credenciales filtradas**: rotar `admin123` y keys R2; purgar historial con `git filter-repo`
3. **Eliminar duplicados**: unificar `README.md` / `Readme.md`, borrar `MemoriaEngram_backup.md`, `frontend/FULLSTACK AI AGENT RULES.md` (contradice stack)
4. **ADRs obligatorios** para decisiones arquitectónicas futuras
5. **Bitácora mensual** obligatoria (un archivo por mes en `docs/bitacora/`)

#### Próximos pasos (P0)
- [ ] Commit de toda la estructura `docs/`
- [ ] Rotar `DB_PASSWORD` y `R2_*_KEY` en proveedores
- [ ] `git filter-repo` para purgar `admin123` del historial
- [ ] Instalar `drf-spectacular` y generar `03-API.md`
- [ ] Implementar fixes P-01..P-04 (contrato API)
- [ ] Implementar fixes S-01, S-02 (escalada privilegios)
- [ ] Desplegar backend en Render + Neon
- [ ] Desplegar frontend Expo en Vercel (Web)
- [ ] Implementar pasarela C# (ADR-0003)

---

### 2026-12-01 (tarde) — Corrección Frontend: Bloque 1 Fundamentos

#### Hecho
- **Análisis profundo del frontend** (16 pantallas, navegación propia, tema, auth, API)
- **Identificación de 7 problemas críticos** en la capa de servicios y configuración

#### Hallazgos y correcciones aplicadas

| # | Problema | Archivo | Fix aplicado |
|---|----------|---------|--------------|
| 1 | `BASE_URL = "http://10.0.2.2:8000/api"` hardcodeada | `api.ts:4` | `Platform.select` + `EXPO_PUBLIC_API_URL` |
| 2 | Refresh guardaba `data.refresh = undefined` | `api.ts:32` | Instancia separada `refresco` + `if (data.refresh)` |
| 3 | Login no trae `usuario` → `data.usuario.tipo` = `undefined` | `ContextoAuth.tsx:45` | Normalizador + fallback `fetchMe()` |
| 4 | Register contrato roto: `{token}` vs `{access, refresh}` | `auth.ts` + backend | `normalizarSesion` tolerante + `tipo?` opcional |
| 5 | `assetBundlePatterns: ["**/*"]` empaquetaba 218 MB | `app.json` | Eliminado (Metro solo incluye imports reales) |
| 6 | `eas.projectId` string falso + `"Light"` inválido | `app.json` | Eliminado projectId, `"light"` minúscula |
| 7 | `src/assets` 218 MB sin **ningún import** en código | `grep -r assets/` | Movidos a `~/Documentos/stefany_erp_media/` |

#### Archivos modificados/creados

| Archivo | Acción |
|---------|--------|
| `frontend/src/servicio/api.ts` | Reescrito completo (interceptor robusto, timeout, instancia refresco separada) |
| `frontend/src/servicio/auth.ts` | Reescrito completo (normalizador, fallback fetchMe, tipos opcionales) |
| `frontend/src/contexto/ContextoAuth.tsx` | `aplicarSesion` centralizado, `tipo?` opcional, guardia contra `undefined` |
| `frontend/app.json` | Limpieza: sin assetBundlePatterns, sin projectId falso, color coherente |
| `frontend/.env` | **Nuevo** (local, gitignored): `EXPO_PUBLIC_API_URL=http://localhost:8000` |
| `frontend/.env.example.frontend` | Ya existía, plantilla versionada |
| `docs/09-FRONTEND-BLOQUE1.md` | **Nuevo** — Documentación completa del Bloque 1 con bloques de código, explicaciones y verificaciones |

#### Verificación
```bash
cd frontend
du -sh src/assets        # < 1 MB (antes 218 MB)
npx tsc --noEmit         # 0 errores
npm install              # dependencias instaladas
npx expo start --web     # web arranca, BASE_URL correcta
```

#### Decisiones
1. **Normalización en el borde**: la capa `servicio/` traduce contratos externos a internos; las pantallas nunca ven `data.usuario` crudo.
2. **Instancia separada para refresh**: evita bucle infinito 401 → refresh → 401 (patrón estándar en Axios).
3. **Borrar peso muerto antes de optimizar**: 218 MB de assets no usados impedían builds rápidos y deploy web.
4. **`tipo?` opcional en frontend**: prepara el fix backend S-02 (hardcodear `'cliente'` en serializer).

#### Pendientes (Sprint 1 → Bloque 2)
- [ ] Catálogo real: consumir `/produccion/productos-terminados/` con precio, stock, imagen
- [ ] Carrito con Zustand (`store/carrito.ts` + `persist`)
- [ ] Checkout → `POST /ventas/pedidos/`
- [ ] Confirmacion/Historial con datos reales

---

### 2026-12-02 — Fase 3 Contratos datos + Fase 4 Aromas R2 + Sync GitLab

#### Hecho
- **Fase 3** (commit `db90017`): Modelos TypeScript con PKs reales del backend Django
  - `models/producto.ts`: `ProductoTerminado` (`id_producto`, `id_aroma`, `id_color`, `id_presentacion`...)
  - `models/pedido.ts`: `Pedido` (`id_pedido`, `numero_pedido`, `id_usuario`, `metodo_pago`, `estado_pago`, `subtotal`, `descuento`, `iva`, `envio`, `total`) + `Venta`
  - `models/inventario.ts`: `MateriaPrima` (`id_insumo`, `id_categoria`), `StockMateriaPrima` (`id_stock`, `id_insumo`), `Compra` (`id_compra`, `id_proveedor`), `Proveedor` (`id_proveedor`), `OrdenProduccion` (`id_orden`, `id_producto`)
  - `models/paginacion.ts`: `RespuestaPaginada<T>` + `extraerResultados()` compartido
  - `servicio/fabril.ts`: limpiado (borradas interfaces locales, importa de `models/`)
  - `keyExtractor` corregidos en 4 pantallas (`Inventario`, `Compras`, `Produccion`, `Ventas`)

- **Fase 4** (commits `79f5967`, `ca226a8`): Aromas nuevos + pipeline R2 completo
  - `seed_aromas` management command (idempotente, `--dry-run`, `--file`)
  - Aromas insertados: `ALOE-VERA` (id=22), `CEREZA` (id=23)
  - Imágenes referenciales 1024x1024 estilo `e_coco.png` generadas programáticamente (PIL)
  - `sync_r2 --grupo esencia`: 23 archivos (22 PNG→WebP + 1 WebP) → R2 + `ObjectStorage` (grupo `esencia`)
  - URLs públicas registradas: `https://pub-8892b0ff54a14d2e91c70f633f3d6d6a.r2.dev/esencia/e_aloe-vera.webp` y `e_cereza.webp`

- **GitLab sync**: push via SSH (token HTTPS expirado, SSH key funcionaba)

#### Archivos creados/modificados

| Archivo | Acción |
|---------|--------|
| `frontend/src/models/producto.ts` | **Nuevo** — `ProductoTerminado` completo |
| `frontend/src/models/pedido.ts` | **Nuevo** — `Pedido` + `Venta` |
| `frontend/src/models/inventario.ts` | **Nuevo** — 5 interfaces inventario/compras/producción |
| `frontend/src/models/paginacion.ts` | **Nuevo** — helper paginación DRF |
| `frontend/src/servicio/fabril.ts` | **Reescrito** — limpio, usa `models/` |
| `frontend/src/pantallas/Inventario.tsx` | `keyExtractor: m.id_insumo`, imports `models/inventario` |
| `frontend/src/pantallas/Compras.tsx` | `keyExtractor: c.id_compra`, imports `models/inventario` |
| `frontend/src/pantallas/Produccion.tsx` | `keyExtractor: o.id_orden` / `p.id_producto`, imports correctos |
| `frontend/src/pantallas/Ventas.tsx` | import `Venta` de `models/pedido` |
| `frontend/eslint.config.js` | Fix flat config (`...expoConfig`) |
| `backend/produccion/management/commands/seed_aromas.py` | **Nuevo** — comando idempotente |
| `backend/produccion/management/__init__.py` | **Nuevo** |
| `backend/produccion/management/commands/__init__.py` | **Nuevo** |
| `frontend/src/assets/esencia/e_aloe-vera.png` | **Nuevo** — 1024x1024 estilo referencial |
| `frontend/src/assets/esencia/e_cereza.png` | **Nuevo** — 1024x1024 estilo referencial |
| `backend/media_webp/esencia/e_aloe-vera.webp` | Generado por sync_r2 (gitignored) |
| `backend/media_webp/esencia/e_cereza.webp` | Generado por sync_r2 (gitignored) |
| `.gitignore` | Añadido `backend/media_webp/` |
| `docs/09-FRONTEND-BLOQUE1.md` | **Actualizado** — añade Fase 3 + Fase 4 |
| `docs/CHANGELOG.md` | **Actualizado** — entrada 2026-12-02 |

#### Verificaciones
```bash
# Frontend
cd frontend
npx tsc --noEmit          # TS OK (0 errores)
npm run lint              # 0 errors, 8 warnings (pre-existentes)

# Backend
cd backend
.venv/bin/python manage.py seed_aromas --dry-run    # OK
.venv/bin/python manage.py seed_aromas              # 2 creados
.venv/bin/python manage.py sync_r2 --dry-run --grupo esencia  # 23 listados
.venv/bin/python manage.py sync_r2 --grupo esencia  # 23 CREADOS
.venv/bin/python manage.py shell -c "from core.models import ObjectStorage; [print(o.clave_r2) for o in ObjectStorage.objects.filter(grupo='esencia')]"
```

#### Decisiones
1. **Python 3.12.8 via uv**: requirements.txt pinnea Pillow 10.4 / psycopg2 2.9 (no soportan 3.14 del sistema)
2. **Postgres dedicado en :5433**: contenedor `stefany-postgres` (DB `TiendaSoap`, user `tiendasoap`) separado de `registrodosis`
3. **Imágenes generadas con PIL**: la herramienta `generate_image` falló (auth); se crearon programáticamente manteniendo estilo `e_coco.png`
4. **R2 Public access pendiente**: bucket `tienda-soap-images` devuelve 403 → habilitar en Cloudflare Dashboard → Settings → Public access
5. **GitLab via SSH**: remote actualizado a `git@gitlab.com:PueroSoftware/stefany_erp.git`

#### Pendientes (Fase 4 completa → Fase 5)
- [ ] **Catálogo real** (`Catalogo.tsx`): consumir `/produccion/productos-terminados/` (paginado), unir con `ObjectStorage` por `id_aroma`/`id_color`/`id_presentacion`, filtros, `keyExtractor: p.id_producto`
- [ ] **Carrito + Checkout**: Zustand persist + `POST /ventas/pedidos/` transaccional
- [ ] **Dashboard Fabril**: listas ya tipadas (Inventario/Compras/Producción/Ventas/Usuarios)
- [ ] Habilitar Public access en bucket R2

---

### 2026-12-03 — Auditoría real de bugs + Actualización documentación

#### Hecho
- **Verificación completa del código real** (backend + frontend) contra la documentación existente
- **Identificación de 22 issues reales**: 11 seguridad (S-01..S-08 + S-09..S-18 renumerados) + 11 funcionales/integridad (BUG-01..BUG-11)
- **Descubrimiento de 3 hallazgos críticos NO documentados**:
  1. `FormulaProductoViewSet` sin permisos (S-06)
  2. Serializers `Pedido`/`Pago`/`Carrito` con `fields="__all__"` → fraude total (S-07)
  3. `numero_pedido`/`numero_orden` unique con `default=""` → bloquea 2º creación (S-08)
- **Corrección de estados falsos**: varios bugs marcados "Frontend mitigado" / "Parcial" en docs pero **rotos en backend**
- **Actualización masiva de documentación**:
  - `docs/08-ROADMAP.md`: backlog reescrito con estado real verificado
  - `docs/05-SECURITY.md`: +3 hallazgos, renumeración, plan sprints, checklist por sprints
  - `docs/CHANGELOG.md`: entrada 2026-12-03

#### Archivos
| Archivo | Acción |
|---------|--------|
| `docs/08-ROADMAP.md` | Reescrito: tabla CRÍTICA 11, ALTA 12, MEDIA 8 con estado real |
| `docs/05-SECURITY.md` | +3 hallazgos (S-06,S-07,S-08), renumerado S-09..S-18, sprints + checklist actualizados |
| `docs/CHANGELOG.md` | Entrada 2026-12-03 documentando auditoría |
| `docs/bitacora/2026-12.md` | **Esta entrada** |

#### Decisiones
1. **La documentación miente si no coincide con el código**: "Frontend mitigado" ≠ "Backend arreglado". A partir de ahora, estado = lo que hay en disco.
2. **3 hallazgos P0/P1 nuevos** descubiertos hoy pasan al tope del Sprint 0 (antes que credenciales).
3. **Bugs funcionales (BUG-01..BUG-11)** trackeados en ROADMAP, no en SECURITY, pero varios permiten fraude (S-07 cubre los de serializers).

#### Pendientes (Sprint 0 — Hoy/P0)
- [ ] **S-02**: `RegisterSerializer` → `read_only_fields=("tipo",)` + hardcode `'cliente'`
- [ ] **S-01**: `MeView.put` → `PerfilSerializer` (sin `tipo/estado/activo`)
- [ ] **S-07**: `PedidoSerializer`/`PagoSerializer`/`CarritoSerializer` campos explícitos + `read_only_fields` dinero/estado
- [ ] **S-08**: `numero_pedido`/`numero_orden` quitar `default=""` + generar correlativo
- [ ] **S-11**: Rotar credenciales + `git filter-repo` purge
- [ ] **S-09**: `SECRET_KEY` sin fallback

---

### 2026-12-04 — Sprint 2 Backend completado + Sync Git + Docs actualizadas

#### Hecho
- **Sprint 2 Backend completado**: 12 bugs corregidos + hardening seguridad
- **Tests**: 22/22 OK (SQLite in-memory)
- **Git**: Commit `fce6e63` + push a GitLab
- **Documentación actualizada**: ROADMAP, CHANGELOG, SECURITY

#### Bugs corregidos (Sprint 2)
| Bug | Archivo | Qué se hizo |
|-----|---------|-------------|
| **S-13** | `config/settings.py` | `ALLOWED_HOSTS` desde env |
| **S-14** | `core/serializers.py`, `views.py` | `UsuarioListSerializer` sin PII |
| **S-15** | `core/permissions.py` | `_owner_id` defensivo try/except |
| **S-06** | `settings.py`, `views.py`, `auth_urls.py` | `token_blacklist` + rotación + `LogoutView` + `/auth/logout/` |
| **BUG-08** | `ventas/views.py` | `select_for_update()` + validación stock |
| **BUG-05/06/07** | `compras/views.py`, `serializers.py` | Serializer validación + Decimal + get_or_create |
| **BUG-09** | `core/serializers.py` | `validate_password` + `min_length=8` |

#### Archivos modificados (backend)
| Archivo | Acción |
|---------|--------|
| `backend/config/settings.py` | ALLOWED_HOSTS env, token_blacklist, SIMPLE_JWT rotación, throttling |
| `backend/core/auth_urls.py` | LogoutView endpoint, throttle_scope en vistas custom |
| `backend/core/permissions.py` | _owner_id defensivo |
| `backend/core/serializers.py` | UsuarioListSerializer, validate_password, min_length |
| `backend/core/views.py` | LogoutView, get_serializer_class UsuarioViewSet |
| `backend/compras/serializers.py` | RegistrarCompraInputSerializer, DetalleCompraInputSerializer |
| `backend/compras/views.py` | RegistrarCompraView con serializer + Decimal + get_or_create |
| `backend/ventas/views.py` | select_for_update en confirmar pedido/crear venta |
| `backend/produccion/views.py` | FormulaProductoViewSet permission_classes |

#### Documentación actualizada
| Archivo | Acción |
|---------|--------|
| `docs/08-ROADMAP.md` | Todos bugs backend ✅ Corregido, resumen prioridad actualizado |
| `docs/CHANGELOG.md` | Entrada 2026-12-04 Sprint 2 |
| `docs/bitacora/2026-12.md` | **Esta entrada** |

#### Decisiones
1. **Backend completo para producción** (salvo rotación credenciales S-11 manual)
2. **Frontend queda pendiente**: Catalogo, Carrito, Checkout, Confirmacion, Historial, React Query, Zustand
3. **Credenciales S-11** requieren acción manual: rotar Postgres + R2 + git filter-repo

#### Pendientes (Sprint 3 — Frontend)
- [ ] **P-04**: Catalogo consume `/produccion/productos-terminados/` + paginación + imágenes R2
- [ ] **P-07**: Carrito real con Zustand persist
- [ ] **P-08**: Checkout → `POST /ventas/pedidos/` transaccional
- [ ] **P-09**: Confirmacion + Historial con datos reales
- [ ] **P-10**: React Query + Zustand para cache/loading/error
- [ ] **S-07**: Frontend `expo-secure-store` nativo
- [ ] **S-11**: Rotar credenciales + git filter-repo purge

---

### 2026-12-05 — Consolidación documental total + Limpieza histórica

#### Hecho
- **Consolidación de 10 docs técnicos dispersos** en `TECHNICAL-DOCUMENTATION.md` (74 KB, fuente única)
- **Unificación de 4 bitácoras históricas** en `HISTORICAL-ARCHIVE.md` (luego eliminado por petición)
- **Eliminación de histórico y directorios legacy vacíos** (archive/, api/, deployment/, payments/, security/, testing/)
- **Consolidación de bitácora mensual (6 archivos)** en **un solo `BITACORA.md`** (este archivo)

#### Archivos afectados
| Acción | Archivos |
|--------|----------|
| **Nuevo técnico** | `docs/TECHNICAL-DOCUMENTATION.md` (74 KB) |
| **Nuevo bitácora** | `docs/BITACORA.md` (este archivo) |
| **Eliminados técnicos** | `01-ARCHITECTURE.md`, `02-DATA-MODEL.md`, `03-API.md`, `04-DEPLOYMENT.md`, `05-SECURITY.md`, `06-TESTING.md`, `07-PAYMENTS.md`, `08-ROADMAP.md`, `09-FRONTEND-BLOQUE1.md`, `CHANGELOG.md` (10 archivos → archivados en git history) |
| **Eliminados histórico** | `docs/archive/HISTORICAL-ARCHIVE.md`, `docs/archive/Seguimiento_StefanyERP.xlsx`, directorios `archive/`, `api/`, `deployment/`, `payments/`, `security/`, `testing/` |
| **Eliminados bitácora mensual** | `docs/bitacora/2025-11.md` a `2026-12.md` (6 archivos → unificados aquí) |
| **Preservados** | `docs/adr/0001..0003.md` (3 ADRs), `docs/README.md` |

#### Commits
| Commit | Descripción |
|--------|-------------|
| `0d30dda` | `docs: eliminar histórico y directorios legacy vacíos` |
| `f51c385` | `docs: unificar archivo histórico en HISTORICAL-ARCHIVE.md` |
| `547848e` | `docs: consolidar en UN solo documento técnico (TECHNICAL-DOCUMENTATION.md)` |
| (pendiente) | `docs: consolidar bitácora mensual en BITACORA.md único` |

#### Estructura final `docs/`
```
docs/
├── TECHNICAL-DOCUMENTATION.md   # Fuente única técnica (74 KB)
├── README.md                    # Índice + quickstart + estado
├── BITACORA.md                  # Bitácora unificada (este archivo)
├── adr/
│   ├── 0001-navegacion-propia.md
│   ├── 0002-django-vs-express.md
│   └── 0003-pasarela-csharp.md
```

#### Decisiones
1. **Un solo documento técnico** (`TECHNICAL-DOCUMENTATION.md`) que reemplaza 10 archivos
2. **Un solo documento de bitácora** (`BITACORA.md`) organizado por mes y día
3. **3 ADRs** append-only para decisiones arquitectónicas
4. **README.md** solo como índice/portada
5. **Sin carpeta `archive/`, sin `bitacora/` mensual, sin directorios legacy**

#### Pendientes (inmediatos)
- [ ] Commit final de consolidación bitácora
- [ ] Push a GitLab
- [ ] Verificar tests 29/29 OK
- [ ] Sprint 3: Frontend Bloque 2 (Catálogo, Carrito, Checkout, Confirmacion, Historial, React Query, Zustand)

---

### 2026-12-05 (tarde) — Backend confirmado listo producción + Documentación actualizada + Django Admin fabril

#### Hecho
- **Backend (Django) confirmado listo para producción** a nivel de código de negocio:
  - Auth JWT completo (login/register/me/logout, rotation+blacklist, throttling, validación cuenta activa/bloqueada)
  - Permisos endurecidos (IsFabril, IsOwnerOrFabril defensivo, FormulaProductoViewSet protegido)
  - Serializers seguros (campos explícitos, read_only_fields en dinero/estado, correlativos generados)
  - Flujo fabril+ventas A1+B1+C1 (transacciones atómicas, select_for_update, stock idempotente)
  - Tests: 29/29 OK
  - Settings prod-ready (SECRET_KEY obligatorio, ALLOWED_HOSTS/CORS por env, HSTS/SSL headers)
- **Base de Datos (PostgreSQL) lista para producción**: 39 tablas, 19 migraciones, 144 índices, 6 CHECK, 8 GENERATED, radiografía exacta, Docker reproducible, backup previo
- **Documentación actualizada**:
  - TECHNICAL-DOCUMENTATION.md: nuevo changelog [0.9.1] con estado real
  - BITACORA.md: esta entrada
  - README.md: estructura final 4 ítems
  - Commits: `d0404ec` (bitácora), `0d30dda` (limpieza), `f51c385` (unificación), `547848e` (consolidación técnica)
- **Paso a producción real**: documentación del flujo "Opción B" para crear usuario fabril via Django Admin (ver sección abajo)

#### Archivos afectados
| Archivo | Acción |
|---------|--------|
| `docs/TECHNICAL-DOCUMENTATION.md` | +changelog [0.9.1], estado backend/BD listo, pendientes S-11/ops |
| `docs/BITACORA.md` | +esta entrada |
| `docs/README.md` | Estructura final (TECHNICAL-DOCUMENTATION.md, README.md, BITACORA.md, adr/) |

#### Decisiones
1. **Backend/BD listos** — próximos pasos son ops (S-11 rotar credenciales, .env real, gunicorn, CI, backups) + Sprint 3 Frontend
2. **Opción B (Django Admin)** para usuario fabril: createsuperuser → Admin → editar tipo=fabril/estado=activo/activo=True/is_staff=True
3. **Footer/UX pendiente** — reducir BarraTabs.tsx, crear skill ux-ui-pwa

#### Pendientes (inmediatos)
- [x] Commit final de consolidación bitácora → `d0404ec` pushed
- [ ] **S-11 MANUAL**: Rotar credenciales (DB, R2, JWT) + `git filter-repo` purge
- [ ] Sprint 3: Frontend Bloque 2 (empezar por Footer → Produccion form → Catálogo real)

---

### 2026-12-22 — Corrección errores sintaxis HomeScreen.tsx (frontend-cliente)

#### Hecho
- **Línea 34** (`HomeScreen.tsx`): import path `from '../features/catalog'` → `from '..'`. Desde `screens/HomeScreen.tsx`, `..` resuelve a `catalog/` donde está el barrel `index.ts`. La ruta anterior (`../features/catalog`) apuntaba a `features/features/catalog` (inexistente).
- **Línea 66** (`HomeScreen.tsx`): `<Container variant={ContainerVariants.screen}>` → `<Container>`. El componente `Container` de `@stefany/shared` no acepta prop `variant` (válidos: `children`, `maxWidth`, `paddingHorizontal`, `paddingHorizontalTablet`, `paddingHorizontalDesktop`, `fullBleed`, `style`, `testID`). `ContainerVariants.screen` es clave válida del objeto pero `Container` no la consume.
- **Línea 88** (`HomeScreen.tsx`): `<SeccionColeccionAromas imagenes={imagenesSliderAroma} imagenDestacada={imagenSliderAroma} />` → `<SeccionColeccionAromas />`. El componente `SeccionColeccionAromas` se define como `export function SeccionColeccionAromas()` sin parámetros; es autónomo (array `AROMAS` interno + `imagenSliderAroma` importado localmente). Pasar props causa error de tipo.
- **HeaderTienda.tsx**: se intentó reemplazar el icono `MaterialCommunityIcons` por `<Image>` con `logo.png`, pero el usuario pidió revertir ("déjalo como antes"). Archivo restaurado al estado original (icono, sin `Image`, sin estilo `logo`).

#### Archivos modificados
| Archivo | Acción |
|---------|--------|
| `frontend-cliente/src/features/catalog/screens/HomeScreen.tsx` | Líneas 34, 66, 88 corregidas (import path, Container sin variant, SeccionColeccionAromas sin props) |
| `frontend-cliente/src/features/catalog/components/HeaderTienda.tsx` | Sin cambios (revertido a original) |

#### Errores restantes identificados (pendiente corrección)
- `ScreenVariants.full` — verificar que exista en `@stefany/shared` (solo `Container`, `ContainerVariants`, `colores` confirmados)
- `useCatalogo` desestructuración: `productos, loading, error, cargarMas, hasMore, recargar` — verificar nombres reales de retorno en `hooks/useCatalogo.ts`
- `keyExtractor ={(item) => String(item.nombre)}` — usa `nombre`; verificar si debería ser `item.id`
- `onEndReachedThreshold={0.5}` — prop no estándar de `FlatList` (sí en `VirtualizedList`/`ScrollView`)
- `imagenProducto({ nombre: producto.nombre })` — pasa objeto parcial; función espera `{ nombre?: string; peso?: string | null }`

#### Pendientes
- [ ] Ejecutar `npx tsc --noEmit` en `frontend-cliente` para ver errores restantes tras las 3 correcciones
- [ ] Corregir errores restantes de `HomeScreen.tsx` (ScreenVariants, useCatalogo, keyExtractor, onEndReachedThreshold)
- [ ] Generar estructura HTML-like del layout (header, carrusel, colección aromas, testimonios, FAB, footer) para cambios de imagen

---

## 📅 2026-12-06 EN ADELANTE

> Espacio para registrar trabajo futuro día a día.

### Plantilla diaria
```markdown
### 2026-12-XX
#### Hecho
- ...

#### Archivos
- ...

#### Decisiones
- ...

#### Pendientes
- [ ] ...
```
### 2026-12-08 — Sincronización catálogo aromas: BD ↔ esencia ↔ sliders

#### Hallazgo
Auditoría cruzada de las 3 fuentes de verdad del catálogo:

| Fuente | Registros | Estado |
|--------|-----------|--------|
| `produccion.Aroma` (BD) | 21 | Autoridad |
| `src/assets/esencia/` | 23 archivos | 2 huérfanos (`aloe-vera`, `cereza`) |
| `src/assets/sliders/` | 19 carpetas / 84 imágenes | 4 aromas sin fotos, 2 carpetas huérfanas |

#### Desfases detectados
1. **Aromas en BD SIN galería en sliders (4)**: `avena`, `carbon_activo`, `lumbre`, `matico`
2. **Carpetas en sliders SIN aroma en BD (2)**: `kaiakaero` (4 imgs), `kaiakcitrus` (4 imgs)
3. **Archivos en esencia SIN aroma en BD (2)**: `aloe-vera`, `cereza`

#### Decisión
Añadir los 4 aromas faltantes a la tabla `aroma` para que todo asset tenga su fila:
- `kaiakaero`, `kaiakcitrus`, `aloe_vera`, `cereza`

#### Próximos pasos
- [ ] Migración Django añadiendo 4 aromas
- [ ] Generar/asignar 4 imágenes placeholder para `avena`, `carbon_activo`, `lumbre`, `matico` (usar fotos existentes renombradas o placeholders)
- [ ] Unificar nomenclatura: BD `slug` → esencia `e_<slug>` → sliders `<slug><n>.webp`
- [ ] Convertir sliders a WebP (94 MB → <10 MB)


#### Ejecutado
- Migración `produccion.0007_add_missing_aromas` aplicada ✅
- BD ahora tiene **25 aromas** (eran 21): añadidos `kaiakaero`, `kaiakcitrus`, `aloe_vera`, `cereza`

#### Estado post-migración
| Fuente | Registros | Coinciden |
|--------|-----------|-----------|
| BD `aroma` | 25 | ✅ autoridad |
| `esencia/` | 23 | 2 pendientes rename (`e_alumbre`→`e_lumbre`, `e_carbon`→`e_carbon_activo`, etc.) |
| `sliders/` | 19 carpetas | 4 aromas **SIN fotos**: `avena`, `carbon_activo`, `lumbre`, `matico` |

#### Pendiente inmediato
1. Renombrar archivos en `esencia/` para que coincidan con slug BD
2. Crear/asignar 4 carpetas en `sliders/` para `avena`, `carbon_activo`, `lumbre`, `matico`
3. Convertir todo a WebP


#### Completado (2026-12-08)
- ✅ Migración BD: 25 aromas (añadidos `kaiakaero`, `kaiakcitrus`, `aloe_vera`, `cereza`)
- ✅ `esencia/`: 25 archivos, **1:1 con BD** (renombrados: `e_alumbre→e_lumbre`, `e_carbon→e_carbon_activo`, `e_dyg→e_dolce_gabanna`, `e_invitus→e_invictus`, `e_jockeyclub→e_jockey_club`, `e_pino→e_pino_silvestre`, `e_aloe-vera→e_aloe_vera`; creados `e_kaiakaero`, `e_kaiakcitrus`)
- ✅ `sliders/`: 4 nuevas carpetas con 2 imágenes cada una para `avena`, `carbon_activo`, `lumbre`, `matico`

#### Estado final sincronizado
| Aroma (BD) | esencia | sliders |
|------------|---------|---------|
| aloe_vera | ✅ e_aloe_vera.png | ❌ pendiente |
| arroz | ✅ e_arroz.png | ✅ 7 imgs |
| avena | ✅ e_avena.png | ✅ 2 imgs (nuevo) |
| canela | ✅ e_canela.png | ✅ 4 imgs |
| carbon_activo | ✅ e_carbon_activo.png | ✅ 2 imgs (nuevo) |
| cereza | ✅ e_cereza.png | ❌ pendiente |
| coco | ✅ e_coco.png | ✅ 4 imgs |
| dolce_gabanna | ✅ e_dolce_gabanna.png | ✅ 4 imgs (dyg) |
| floral | ✅ e_floral.png | ✅ 5 imgs |
| invictus | ✅ e_invictus.png | ✅ 4 imgs |
| jockey_club | ✅ e_jockey_club.png | ✅ 4 imgs (jc) |
| kaiakaero | ✅ e_kaiakaero.jpg | ✅ 4 imgs (KaiakAero) |
| kaiakcitrus | ✅ e_kaiakcitrus.jpg | ✅ 4 imgs (KaiakCitrus) |
| lavanda | ✅ e_lavanda.jpg | ✅ 7 imgs |
| limon | ✅ e_limon.png | ✅ 4 imgs |
| lumbre | ✅ e_lumbre.webp | ✅ 2 imgs (nuevo) |
| manzana | ✅ e_manzana.png | ✅ 4 imgs |
| manzanilla | ✅ e_manzanilla.png | ✅ 4 imgs |
| maracuya | ✅ e_maracuya.png | ✅ 5 imgs |
| matico | ✅ e_matico.png | ✅ 2 imgs (nuevo) |
| naranja | ✅ e_naranja.png | ✅ 4 imgs |
| pino_silvestre | ✅ e_pino_silvestre.png | ✅ 4 imgs |
| romero | ✅ e_romero.png | ✅ 4 imgs |
| rosa | ✅ e_rosa.png | ✅ 4 imgs (Rosa) |
| vainilla | ✅ e_vainilla.png | ✅ 4 imgs (Vainilla) |

#### Pendiente menor
- `sliders/`: 2 aromas sin carpeta: `aloe_vera`, `cereza` (crear si se usan en catálogo)
- `sliders/`: normalizar a carpetas `slug/` todas las fotos sueltas (19 aromas)
- Conversión masiva a WebP (94 MB → <10 MB)


### 2026-12-08 — Slider comercial con 25 aromas + efecto volteo naipe

#### Contexto
El frontend comercial (Expo + React Native Web) necesitaba un slider que mostrara **todos los aromas de la BD** (tabla `aroma`, 25 registros) con sus fotos reales, y un efecto "volteo naipe" al pasar el ratón (web) o tocar (móvil).

#### Ejecutado
1. **Sincronización Drive → Proyecto**
   - Descargadas 112 imágenes del Drive público `1A1OlGCr0DhtodfJErbfgaou3lD6ivI25`
   - 109 fotos clasificadas por aroma (mapa Drive → slug BD)
   - Creadas 25 carpetas en `frontend/src/assets/sliders/<slug>/` con convención `<slug>-N.jpg`
   - Eliminados 8 placeholders falsos en `avena/`, `carbon_activo/`, `lumbre/`, `matico/`
   - Resultado: 25 aromas × 4-7 fotos = 109 archivos reales (ya no placeholders)

2. **Componente `CarouselAromas.tsx`** (nuevo)
   - Consume `/api/produccion/aromas/` con paginación (25 items)
   - FlatList horizontal con snap, dots indicadores, auto-play (solo web)
   - Flip 3D CSS: `transform: rotateY(180deg)` + `backface-visibility: hidden`
   - Web: hover → voltea | Móvil: tap → toggle
   - Cara frontal: imagen (`sliders/<slug>/<slug>-1.jpg`) + nombre overlay
   - Cara trasera: nombre + descripción (fallback hardcodeado si BD vacía)
   - TypeScript strict: 0 errores

3. **Pantalla `Inicio.tsx`** (actualizada)
   - Hero de marca + `CarouselAromas` + CTA "Ver catálogo completo"
   - Integración con `useTema` y tokens de color

4. **Exportación en `componentes/index.tsx`**
   - `export { CarouselAromas }` para uso global

#### Estado BD
- `aroma`: 25 registros (incluye 4 nuevos: `kaiakaero`, `kaiakcitrus`, `aloe_vera`, `cereza`)
- Descripciones: todas vacías (`""`) → usa fallback en componente

#### Verificación
- `npx tsc --noEmit`: OK (0 errores)
- Expo web en puerto 8081: sirviendo bundle correctamente

#### Pendientes
- [ ] Completar descripciones en BD (admin Django o migración)
- [ ] Conectar CTA "Ver catálogo completo" → `CatalogoScreen`
- [ ] Icono footer → parte fabril (enlace a `tujabones.vercel.app` o similar)
- [ ] Pipeline WebP + `sync_r2` a Cloudflare R2 (requiere credenciales R2 en `.env`)


## 2026-12-08 — Refactor CSS: Sistema de diseño (Camino B)

### Qué se hizo
- Creado `css/base.css` (410 líneas, 24 KB) con 5 capas `@layer`:
  1. **tokens** — Colores marca, tipografía Mulish/Kanit, escala 4px, radios, sombras, z-index, breakpoints
  2. **reset** — Box-sizing, html/body, imágenes, formularios, focus-visible, selection
  3. **util** — 62 utilidades reales (display, flex, gap, margin/padding, texto, grid/col, misc)
  4. **layout** — Navbar, masthead, video-circle, secciones, footer, wrappers
  5. **comp** — Botones (7), slider/carrusel, paginación, formularios, alertas, tarjetas, modal/burbuja, animaciones, badges
- Creados 5 CSS de página en `css/pages/`:
  - `home.css` (192 líneas) — Hero, slider home, burbuja WhatsApp, modal
  - `about.css` (38 líneas) — Logo, slogan, misión/visión
  - `galeria.css` (217 líneas) — Sliders full-bleed, dots, fade edges
  - `contacto.css` (96 líneas) — Formulario, card, botones, alertas
  - `vcard.css` (115 líneas) — Grid 2×2, sliders tarjetas, footer redondeado

### Por qué así
- **Antes**: `styles.css` 240 KB / 11.159 líneas (Bootstrap 5.2.3 + New Age theme) — 94% código muerto
- **Ahora**: `base.css` 24 KB + 5 pages ~17 KB = **41 KB total (−83%)**
- **Tokens únicos**: Un solo `:root` en `base.css` (antes 3 `:root` distintos en styles.css, contacto.css, vcard.css)
- **Cascade layers**: Orden de prioridad explícito `tokens → reset → util → layout → comp` elimina 1.457 `!important`
- **Mantenibilidad**: Cambiar el verde de marca = 1 línea en `base.css` (antes buscaba en 6 archivos)

### Archivos afectados
- `css/base.css` (nuevo)
- `css/pages/home.css` (nuevo)
- `css/pages/about.css` (nuevo)
- `css/pages/galeria.css` (nuevo)
- `css/pages/contacto.css` (nuevo)
- `css/pages/vcard.css` (nuevo)
- 10 HTML: cambiar `<link>` a `base.css` + page.css (pendiente)
- `css/styles.css`, `home-styles.css`, `about-styles.css`, `galeria.css`, `contacto.css`, `vcard.css` → **borrar tras verificación**

### Conceptos aprendidos
- **CSS Cascade Layers (`@layer`)**: Control de precedencia sin `!important`
- **Design tokens**: Variables CSS como única fuente de verdad (como `aroma` en BD)
- **Utility-first selectivo**: Solo las 62 clases que usa el HTML real
- **Separación base/pages**: Base = global reusable; Pages = overrides específicos

### Analogía
`base.css` es el **esqueleto + piel** (tokens, reset, utilidades, layout base, componentes base).
Cada `pages/*.css` es la **ropa** que se pone encima para cada ocasión (home, about, galería...).
Antes tenías 3 esqueletos distintos peleándose (`styles.css`, `contacto.css`, `vcard.css`).

### Lo que acabas de aprender
1. `@layer` define orden de cascada: lo de abajo gana a lo de arriba
2. Tokens en `:root` = variables globales, cambian en un sitio y propagan a todo
3. Utility classes reales = solo las que aparecen en tu HTML (169 clases, no 2000)
4. Separar base/pages = escalable, mantenible, sin duplicados

---

## 2026-12-09 — Fase 1+2: Hero Editorial Shikō + Spacing/Tipografía Base

### Contexto
Rediseño visual completo de la landing comercial Tajmeel Stefany siguiendo el modelo **Shikō Beauty** (fondo neutro cálido, tipografía serif editorial, espacio generoso, producto protagonista). El cambio de paleta oscura verde a crema/terracota ya estaba en commit anterior; esta fase toca **estructura, hero y sistema de espacio/tipografía**.

### Ejecutado

#### 1. `css/base.css` — Nuevo sistema de espacio y tipografía editorial
**Tokens nuevos (líneas 42-56):**
```css
/* Espaciado escala 8px base (Shikō breathing room) */
--space-6: 4rem;      /* 64px — separación secciones principales */
--space-7: 6rem;      /* 96px — hero breathing room */
--space-8: 10rem;     /* 160px — hero top padding desktop */

/* Tipografía editorial (tokens reutilizables) */
--text-display: clamp(3rem, 8vw, 7rem) / 1.05;      /* Hero headline gigante */
--text-display-2: clamp(2rem, 4vw, 3.5rem) / 1.15;  /* Secciones */
--text-lead: clamp(1.125rem, 2vw, 1.375rem) / 1.5;  /* Subheadline */
--text-base: 0.9375rem / 1.7;                        /* Body 15px, line-height 1.7 */
```

**Body actualizado (línea 116):**
```css
body { font: var(--text-base) var(--font-body); }  /* 15px / 1.7 Mulish */
```

**Headings editoriales (líneas 132-155):**
```css
h1, .h1, .display-1 { font-size: clamp(3rem, 8vw, 7rem); line-height: 1.05; font-weight: 400; letter-spacing: -0.02em; }
h2, .h2, .display-2 { font-size: clamp(2rem, 4vw, 3.5rem); line-height: 1.15; font-weight: 600; }
h3-h6: clamp() responsivos, font-weight 600/500, line-height sueltos
.lead, .text-lead { font-size: clamp(1.125rem, 2vw, 1.375rem); line-height: 1.5; font-weight: 300; }
```

**Layout hero full-bleed (líneas 372-395):**
- `.masthead`: `min-height: 100vh`, flex center, padding-top `var(--space-8)` desktop / `var(--space-6)` mobile
- `.masthead-bg`: absolute inset, z-index 0, imagen full-bleed `object-fit: cover`
- `.masthead-content`: relative z-index 10, texto centrado superpuesto
- **Eliminados**: `.masthead-device-mockup`, `.video-circle-container`, `.circle` → `display: none`

**Secciones y footer (líneas 397-415):**
- `section { padding-top: var(--space-6); padding-bottom: var(--space-6); }`
- `section + section { border-top: 1px solid var(--color-muted); }`
- `.content-grid { gap: var(--space-6); }`
- `footer { padding: var(--space-5) 0; }` (reducido de py-5/py-3)

#### 2. `css/pages/home.css` — Reescrito completo (233 líneas)
**Hero:** Solo estilos de apoyo (overlay sutil `::after`, responsive `.masthead-content .display-1/.lead/.btn-home`)
**Productos Destacados (nuevo):** `.featured-products` + `.featured-grid` (grid 4/2/1 cols, tarjetas editoriales estáticas `.featured-card` con hover `translateY(-4px) + shadow-lg`)
**Mantenidos:** Carrusel aromas horizontal, contacto flotante, modal, sección canvas, app badges

#### 3. `index.html` — Estructura hero nueva
```html
<header class="masthead">
  <div class="masthead-bg">
    <picture>
      <source media="(min-width:1025px)" srcset="hero-desktop.webp" type="image/webp">
      <source media="(max-width:1024px)" srcset="hero-mobile.webp" type="image/webp">
      <img src="hero-fallback.webp" loading="eager" fetchpriority="high">
    </picture>
  </div>
  <div class="masthead-content">
    <h1 class="display-1">Aromas que abrazan, jabones que acarician.</h1>
    <p class="lead">Jabones artesanales y velas aromáticas con ingredientes 100% naturales.</p>
    <a href="/vcard1" class="btn btn-primary btn-lg btn-home">Ver jabones</a>
  </div>
</header>
<section class="featured-products">
  <div class="featured-grid">4 tarjetas: Floral, Maracuyá, Lavanda, Vainilla</div>
</section>
```
**Navbar:** Transparente sobre hero → sólida al scroll (JS inline + CSS transition)
**Footer:** Mantenido mínimo (1 línea centrada)

#### 4. Placeholders hero generados (`assets/img/`)
| Archivo | Dimensiones | Ratio | Uso |
|---|---|---|---|
| `hero-desktop.webp` | 1920×1080 | 16:9 | Desktop |
| `hero-mobile.webp` | 1080×1350 | 4:5 | Móvil |
| `hero-fallback.webp` | 1200×800 | 3:2 | Fallback |
| `og-image.webp` | 1200×628 | 1.91:1 | Social |

Generados con Python/PIL: fondo `#F3EEEA`, texto con dimensiones, diagonales sutiles. Listos para reemplazar en Photoshop con master 2400×2400.

### Archivos modificados
- `css/base.css` (tokens espacio, tipografía, layout hero, secciones, footer)
- `css/pages/home.css` (reescrito: hero, featured-grid, mantenidos sliders)
- `index.html` (estructura hero nueva, featured-grid, navbar scroll JS)
- `assets/img/hero-desktop.webp`, `hero-mobile.webp`, `hero-fallback.webp`, `og-image.webp` (nuevos placeholders)

### Commits
- `e5f902a` — "Fase 1+2: Hero editorial Shikō + spacing/tipografía base" (7 archivos, +588/-401 líneas)

### Verificación
- CSS válido (cascade layers modernos, sin errores sintácticos)
- HTML: todos los placeholders referenciados, featured-grid 4 tarjetas con imágenes reales de `assets/vcard/`
- Responsive: picture element con 3 fuentes, grid 4→2→1 cols, display-1 clamp()
- Accesibilidad: `loading="eager"` + `fetchpriority="high"` en hero, `aria-label` en nav, `role="banner"` en header

### Pendientes (Fase 3-6)
- [ ] **Fase 3:** Navbar transparente refinada (mover JS a `scripts.js`, mejorar transición)
- [ ] **Fase 4:** Secciones asimétricas `/about` + `/galeria` (imagen full-bleed + texto columna estrecha alternando lados)
- [ ] **Fase 5:** Tarjetas producto `/vcard1-5` editoriales (foto 1:1 grande, sin slider interno, 1 frase descriptiva)
- [ ] **Fase 6:** Footer mínimo real (1 línea: copyright + email + Instagram)
- [ ] **Fotos reales:** Reemplazar 4 placeholders hero con master 2400×2400 recortado (ver `PROMPTS_HERO_IMAGES.md`)

### Conceptos aprendidos
- **Hero full-bleed CSS**: `position: absolute; inset: 0; z-index: 0` + `object-fit: cover` + `picture` responsive = 0 JS, máximo rendimiento
- **Spacing scale 8px base**: `--space-6:4rem` a `--space-8:10rem` crea "aire editorial" sin media queries complejas
- **Tipografía clamp() + serif**: `clamp(3rem, 8vw, 7rem) / 1.05` en Cormorant Garamond weight 400 = headline que respira y escala fluido
- **Grid estático > Slider**: 4 tarjetas `.featured-card` con hover `translateY(-4px)` comunican variedad sin JS, accesibles, 0 CLS
- **Navbar scroll state**: CSS `transition: background, box-shadow` + JS `window.scrollY > 60` = progresiva, no brusca

### Analogía
El hero antes era un **centro comercial** (slider, video, 2 botones, 4 features, velas, app badges — todo gritando a la vez).
Ahora es una **galería de arte**: una obra centrada (foto jabón), un título serif que invita a leer, una puerta (CTA único). El visitante decide cuándo avanzar.

### Lo que acabas de aprender
1. `min-height: 100vh` + `flex center` + `picture` responsive = hero fluido sin media queries de altura
2. `clamp(min, preferred, max)` en `font-size` + `line-height` unitless = tipografía que escala sola
3. `section + section { border-top }` = separador visual automático sin clases extra
4. Grid CSS `repeat(auto-fit, minmax(...))` o `repeat(4, 1fr)` con breakpoints = layout que responde sin float/col-xx
5. Placeholders con dimensiones visibles = comunicación clara al fotógrafo/diseñador ("aquí va 1920×1080")

---

## 2026-12-10 — Fase 4: Rediseño /galeria estilo editorial Shikō + Footer unificado

### Contexto
La galería anterior usaba 2 sliders marquee infinitos sin contexto ni categorización. Se rediseña siguiendo el modelo editorial Shikō: hero masthead + 5 secciones por familia (Clásicos, Frutales, Herbales, Cereales y Tierra, Tipo Perfume) con layout asimétrico imagen/texto alternando lados, columna de texto estrecha (45ch), y botones de navegación a cada vcard.

### Ejecutado

#### 1. `galeria.html` — Estructura editorial completa
**Hero masthead** (reutiliza imágenes hero existentes):
```html
<header class="masthead" style="min-height: 60vh;">
  <div class="masthead-bg"><picture>...</picture></div>
  <div class="masthead-content">
    <h1 class="display-1">Catálogo sensorial</h1>
    <p class="lead">25 aromas, 5 familias, una misma obsesión: ingredientes que cuidan.</p>
  </div>
</header>
```

**5 secciones `.family-section`** (una por familia BD):
- Cada sección: `.family-grid` (grid 60/40 en desktop, 1 columna en móvil)
- `.family-image`: aspect-ratio 4/5, `object-fit: cover`, border-radius, shadow-lg
- `.family-content`: max-width 45ch, `.family-label` (terracota), `.section-title` (serif clamp), `.lead`, lista aromas
- **Lista aromas**: `<ul class="family-list">` con 5 `<li>` por familia, bullets terracota `::before`, grid 2 cols en tablet
- **CTA por familia**: `.btn-family` (secundario, border terracota) → `/vcard1` a `/vcard5`

**Navbar**: Idéntica a home (transparente → sólida al scroll, JS inline)

**Footer**: Actualizado con logo Pucusoft nuevo (`.footer-logo`), link `https://pucusoft.pages.dev/`

#### 2. `css/pages/galeria.css` — Reescrito completo (estilo editorial)
**Nuevas clases (no existían antes):**
```css
/* Hero galería */
.masthead { min-height: 60vh; padding-top: var(--space-7); }

/* Secciones familia */
.family-section { padding: var(--space-7) 0; }
.family-grid { display: grid; grid-template-columns: 1fr; gap: var(--space-6); }
@media (min-width: 992px) { .family-grid { grid-template-columns: 60% 40%; gap: var(--space-7); } }

.family-image { aspect-ratio: 4/5; border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); }
.family-image img { width: 100%; height: 100%; object-fit: cover; transition: transform var(--transition-base); }

.family-content { max-width: 45ch; margin: 0 auto; }
.family-label { color: var(--color-accent); font-size: 0.75rem; letter-spacing: 0.15em; text-transform: uppercase; }
.family-content .section-title { font-size: clamp(2rem, 3.5vw, 3rem); line-height: 1.15; }
.family-content .lead { font-size: clamp(1rem, 1.5vw, 1.125rem); line-height: 1.6; color: var(--color-text-soft); }

/* Lista aromas */
.family-list { list-style: none; display: grid; gap: var(--space-3); }
@media (min-width: 576px) { .family-list { grid-template-columns: repeat(2, 1fr); } }
.family-list li::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--color-accent); }

/* Botón familia */
.btn-family { border: 2px solid var(--color-primary); border-radius: var(--radius-full); }
.btn-family:hover { background: var(--color-primary); color: var(--color-white); }

/* Footer logo */
.footer-logo { height: 2.5rem; width: auto; max-width: 120px; }
```

**Eliminados del galeria.css anterior:**
- `.wrap` max-width 1200px (ahora usa `.wrap` de base.css)
- `.gallery-item` full-bleed `100vw` + `margin-left: calc(50% - 50vw)`
- `.slider-wrapper` marquee (height 320px, border-radius 16px, infinite scroll)
- `.slider-track` flex nowrap + `will-change`
- `#galeria_slider_b` ajustes (gap, object-fit contain)
- Fade edges `::before/::after` gradientes blancos
- `.slider-dots` paginación
- `.footer-social` SVG, `.social-link` compat FA
- `.pagination` override

#### 3. Imágenes de familia (assets/vcard/ ya existentes)
| Familia | vcard | Imagen hero | Peso |
|---|---|---|---|
| Clásicos | vcard1 | `floral1.webp` | 33 KB |
| Frutales | vcard2 | `maracuya1.webp` | 29 KB |
| Herbales | vcard3 | `lavanda1.webp` | 32 KB |
| Cereales y Tierra | vcard4 | `Coco3.webp` | 47 KB |
| Tipo Perfume | vcard5 | `invictus1.webp` | 260 KB |

#### 4. Footer unificado (galeria.html + index.html)
- Logo: `LogoPucusoft.webp` (120×120, 7 KB, desde `/home/josephpuero/Imágenes/Logo_Pucusoft.png`)
- Link: `https://pucusoft.pages.dev/` (antes `pucusoft.netlify.app/`)
- Clase: `.footer-logo` (height: 2.5rem, width: auto, max-width: 120px)

### Archivos modificados
- `galeria.html` (reescrito completo: 295 líneas → 320 líneas)
- `css/pages/galeria.css` (reescrito: 216 líneas → 180 líneas, semántica editorial)
- `index.html` (footer actualizado - commit previo)
- `css/base.css` (`.footer-logo` añadido - commit previo)

### Commits
- `2b0ddd4` — Fixes: lemon images, footer logo, apps text contrast, velas image, slider population
- `a64c20a` — Fix slider: slugs case-sensitive
- `8871697` — Fix footer logo size: dedicated .footer-logo class
- `8128b48` — Rediseño /galeria: estilo editorial Shikō + footer actualizado

### Verificación
- Hero + 5 secciones renderizadas correctamente
- Layout asimétrico: desktop 60/40 alternando, móvil 1 columna
- 5 familias × 5 aromas = 25 items listados con enlaces a vcards
- Footer: logo nítido 40px, link abre pucusoft.pages.dev en nueva pestaña
- Navbar: transparente → sólida al scroll (60px threshold)
- CSS válido, sin errores, usa tokens Shikō exclusivamente

### Drive de referencia
Imágenes fuente (112 fotos, 25 aromas × 4-7 c/u):  
`https://drive.google.com/drive/folders/1A1OlGCr0DhtodfJErbfgaou3lD6ivI25?usp=sharing`

### Conceptos aprendidos
- **Galería ≠ slider**: una galería editorial es navegación por categorías con jerarquía (hero → familias → items → detalle), no un contenedor de imágenes infinitas.
- **Layout asimétrico alternado**: imagen 60% + texto 40% cambiando de lado crea ritmo visual y guía el scroll (editorial classic pattern).
- **Columna 45ch**: ancho óptimo de línea para legibilidad (45-75 caracteres), evita líneas demasiado largas en pantallas anchas.
- **Reutilizar hero images**: el hero de galería usa las mismas imágenes que home (`hero-desktop.webp`, etc.) — consistencia visual, 0 bytes extra.
- **Eliminar JS innecesario**: el marquee infinito (45s linear, will-change, backface-visibility) se reemplaza por HTML semántico + CSS grid — 0 JS, mejor accesibilidad, mejor SEO.

### Analogía
La galería antigua era un **supermercado**: pasillos infinitos de productos sin señalética, el cliente se pierde.
La nueva es una **boutique curada**: 5 salas temáticas, cada una con su historia, el visitante elige qué explorar.

### Lo que acabas de aprender
1. `grid-template-columns: 60% 40%` + `order` CSS = layout asimétrico alternado sin duplicar HTML
2. `max-width: 45ch` en contenedor de texto = legibilidad editorial automática en cualquier viewport
3. `::before` con `background: var(--color-accent)` = bullets personalizados semánticos, sin imágenes
4. Hero reutilizado entre páginas = consistencia de marca + 0 overhead de red
5. Marquee infinito → HTML semántico = mejor accesibilidad, SEO, rendimiento, mantenibilidad


---

## 2026-12-10 — Fase 2 Frontend Comercial: Flujo completo Inicio → Catálogo → Detalle → Carrito → Checkout → Confirmación → Pago → Entrega → Historial

### Contexto
Completar la parte comercial del ERP (Expo + React Native Web) que consumen los endpoints Django ya listos (Fase 1). El flujo cubre desde la pantalla de inicio comercial con slider de aromas, catálogo de productos reales con precio/imagen, detalle con selección de aromas (regla `cantidad × aromas_por_unidad`), carrito persistente (Zustand + AsyncStorage), checkout que crea pedido + líneas en Django, confirmación con nº de pedido, pantalla de pago (transferencia/efectivo/tarjeta), entrega con tracking, y historial de pedidos.

### Ejecutado

#### 1. Tipos y Contratos (`frontend/src/models/producto.ts`)
**Nuevos tipos alineados con `ProductoCatalogoSerializer` (público):**
```typescript
export interface Aroma { id: number; nombre: string; }
export interface ProductoCatalogo {
  id_producto: number; codigo_producto: string; nombre: string; descripcion: string;
  tipo: "jabon" | "kit" | "promocion" | "muestra";
  peso: string | null; color: string | null;
  precio_venta: string; stock_disponible: number;
  aromas_por_unidad: number; aromas: Aroma[];
}
export interface ItemCarrito {
  id_producto: number; codigo_producto: string; nombre: string; precio_venta: string;
  cantidad: number; aromas_seleccionados: number[]; peso: string | null;
}
export interface CatalogoResponse { count: number; next: string | null; previous: string | null; results: ProductoCatalogo[]; }
```

#### 2. Navegación (`ContextoNavegacion.tsx`, `AppRoutes.tsx`, `BarraTabs.tsx`, `Inicio.tsx`)
- `NombrePantalla`: añadidos `"inicio"`, `"detalleProducto"`, `"pago"`, `"entrega"`; eliminado `"detalleImagen"`.
- `AppRoutes`: registra `InicioScreen`, `DetalleProductoScreen`, `PagoScreen`, `EntregaScreen` en `PANTALLAS_CLIENTE`.
- `BarraTabs`: tab **Inicio** (icono `home-outline`) como primera pestaña cliente + Catalogo, Carrito, Historial, Perfil.
- `Inicio`: renombrado export a `InicioScreen`, CTA "Ver catálogo completo" → `navegar("catalogo")`.

#### 3. Imágenes (`componentes/imagenProducto.ts`)
**Nuevo módulo** — mapa producto → `require()` asset local:
```typescript
const POR_NOMBRE = { "Jabón 100 g": require("../assets/product/p_100gr.png"), ... };
const POR_PESO = { "100g": require("../assets/product/p_100gr.png"), ... };
export function imagenProducto(p: { nombre?: string; peso?: string | null }) { ... }
```
Assets usados: `p_100gr.png`, `p_75gr.png`, `p_animalitos.png`, `p_huellitas.png`, `p_piecitos.png` (fuente: `RecursosTecnicos/Jabones_Glicerina_Website&Mas/Projects-FullStack-Jabones/Frontend/assets/product/`).

#### 4. Catálogo real (`Catalogo.tsx` — reescrito)
- Consume `GET /api/produccion/productos-terminados/catalogo/?page=N` (paginado 20).
- Grid 2 columnas con tarjetas: imagen (`imagenProducto`), nombre, chips `tipo`/`peso`, **precio en verde**, tap → `detalleProducto` con `{ producto }`.
- Filtros por grupo eliminados (no necesarios en endpoint público).
- Scroll infinito con `onEndReached`.

#### 5. DetalleProducto (`DetalleProducto.tsx` — **NUEVO**, ~240 líneas)
**Mockup fiel:** Parámetros fijos (Peso/Base/Duración) + contador cantidad + regla `requeridos = cantidad × aromas_por_unidad` + grilla aromas con `+/-` + validación "Distribución completa de aromas" (check verde por aroma, badge estado `X / Y requeridos`, botón habilitado solo al completar).
- Estado local: `cantidad`, `aromasSeleccionados[]`, `error`.
- `toggleAroma(id)` respeta límite `requeridos`.
- `handleAgregar` → `useCarritoStore.agregarItem(ItemCarrito)` + `Alert.alert` + `volver()`.

#### 6. CarritoStore (`contexto/CarritoStore.ts` — **NUEVO**, Zustand + AsyncStorage)
```typescript
interface CarritoState {
  items: ItemCarrito[];
  agregarItem: (nuevo) => void;          // merge por clave `id_producto|aromas[]`
  quitarItem: (id, aromas) => void;
  actualizarCantidad: (id, aromas, qty) => void;
  vaciar: () => void;
  totalItems: () => number;
  totalPrecio: () => number;
}
```
- Persistencia `persist` + `AsyncStorage` (`name: "carrito-store"`).
- Clave única `claveItem = \`${id_producto}|${aromas.sort().join(",")}\``.
- Merge: misma clave → suma cantidad; nueva clave → push al frente.

#### 7. Carrito (`Carrito.tsx` — reescrito)
- Lista real con `FlatList`: info (nombre, `cantidad uds · $precio c/u`, peso, aromas seleccionados) + controles `+/-` + 🗑.
- Resumen sticky: `Total ${totalPrecio().toFixed(2)}` + botón "Continuar al pago" → `checkout`.
- Estado vacío: ícono 🛒 + "Ir al catálogo".

#### 8. Checkout (`Checkout.tsx` — reescrito)
- Dirección del usuario (`usuario.direccion`, `usuario.ciudad`).
- Método de pago: `efectivo | transferencia | tarjeta` (chips seleccionables).
- Resumen items con subtotales.
- **Contrato real Django:** `POST /api/ventas/pedidos/` `{metodo_pago, direccion_envio, contacto_envio, observaciones}` → `data.numero_pedido` + `id_pedido`; luego `POST /api/ventas/carritos/` por cada línea `{id_pedido, id_producto, cantidad}` (precio lo pone servidor).
- Navega a `confirmacion` con `{ numero_pedido }`.

#### 9. Confirmación (`Confirmacion.tsx` — reescrito)
- Recibe `parametros.numero_pedido`, hace `GET /api/ventas/pedidos/?numero_pedido=...` (filtro implícito por owner via `IsOwnerOrFabril`).
- Muestra: nº pedido, fecha, estado (badge coloreado), método/estado pago, envío, tabla items, desglose subtotal/descuento/IVA/envío/total.
- Botones: "Seguir comprando" → `catalogo`, "Ver mi historial" → `historial`.

#### 10. Pago (`Pago.tsx` — **NUEVO**)
- Recibe `numero_pedido`, `total` por params.
- Métodos: `transferencia` (referencia), `efectivo` (nota contraentrega), `tarjeta` (comprobante/últimos 4 dígitos).
- `POST /api/ventas/pagos/` `{id_pedido, metodo_pago, referencia, monto, comprobante_url}` → estado `pendiente` (fabril confirma luego).
- Navega a `confirmacion`.

#### 11. Entrega (`Entrega.tsx` — **NUEVO**)
- Recibe `numero_pedido`, `GET /api/ventas/envios/?id_pedido__numero_pedido=...` (requiere `filterset_fields` en backend).
- Muestra: estado badge, tracking, dirección completa, tipo/costo/fechas envío, observaciones.
- Fallback: "No hay envío registrado aún".
- Botón "Volver al historial".

#### 12. Historial (`Historial.tsx` — reescrito)
- `GET /api/ventas/pedidos/?page=N` (paginado 20, filtra por owner).
- Cards: nº pedido, estado badge, fecha, total, método pago.
- Estado vacío → "Ir al catálogo".
- Scroll infinito.

### Archivos creados/modificados
| Archivo | Acción |
|---------|--------|
| `frontend/src/models/producto.ts` | Editado: `+ ProductoCatalogo`, `+ ItemCarrito`, `+ Aroma`, `+ CatalogoResponse` |
| `frontend/src/navegacion/ContextoNavegacion.tsx` | Editado: `+ "inicio"|"detalleProducto"|"pago"|"entrega"`, `- "detalleImagen"` |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports + `PANTALLAS_CLIENTE` registra `inicio`, `detalleProducto`, `pago`, `entrega` |
| `frontend/src/navegacion/BarraTabs.tsx` | Editado: tab `inicio` (home-outline) primero |
| `frontend/src/pantallas/Inicio.tsx` | Editado: `export InicioScreen`, CTA navega `catalogo` |
| `frontend/src/componentes/imagenProducto.ts` | **NUEVO** — mapa `require()` |
| `frontend/src/componentes/index.tsx` | Editado: `export { imagenProducto }` |
| `frontend/src/pantallas/Catalogo.tsx` | Reescrito: API real, grid tarjetas con precio/imagen |
| `frontend/src/pantallas/DetalleProducto.tsx` | **NUEVO** — detalle + selección aromas validada |
| `frontend/src/contexto/CarritoStore.ts` | **NUEVO** — Zustand + AsyncStorage |
| `frontend/src/pantallas/Carrito.tsx` | Reescrito: store real, +/-, 🗑, total, checkout |
| `frontend/src/pantallas/Checkout.tsx` | Reescrito: POST pedido + líneas carrito |
| `frontend/src/pantallas/Confirmacion.tsx` | Reescrito: GET pedido por numero, resumen completo |
| `frontend/src/pantallas/Pago.tsx` | **NUEVO** — declaración pago pendiente |
| `frontend/src/pantallas/Entrega.tsx` | **NUEVO** — tracking/envío |
| `frontend/src/pantallas/Historial.tsx` | Reescrito: paginado real |

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores
npx expo export --platform web --output-dir dist  # ✅ build web exitoso, assets incluidos
```

### Decisiones
1. **Imágenes Opción A (local `require()`)** para Fase 2; Opción B (R2 + `imagen_url`) queda para cuando credenciales R2 estén listas.
2. **Checkout real Django**: pedido nace `estado=pendiente`/`estado_pago=pendiente`; stock + `Venta` + `DetalleVenta` se disparan al fabril confirmar `estado=confirmado`. `Pago` aparte.
3. **Aromas en carrito**: `ItemCarrito.aromas_seleccionados` persistido en Zustand; backend `Carrito` aún no tiene campo → pendiente extensión `JSONField`/`CarritoAroma` para persistir en BD.
4. **`Confirmacion` usa filtro `?numero_pedido=`** (no `id_pedido` directo) por simplicidad; idealmente navegar con `id_pedido` y `GET /pedidos/{id}/`.
5. **`Pago` crea `estado=pendiente`**; confirmación `estado_pago='pagado'` es acción fabril (`PATCH /pagos/{id}/`).
6. **`Entrega` query por `numero_pedido`** requiere `filterset_fields=["id_pedido"]` en `EnvioViewSet` (pendiente backend).

### Conceptos aprendidos
1. **Zustand + persist + AsyncStorage** = carrito sobrevive a recarga; merge por clave compuesta evita duplicados con mismos aromas.
2. **Regla `cantidad × aromas_por_unidad`** se valida en UI (`completado = seleccionados.length === requeridos`) y botón `disabled={!completado}`.
3. **Checkout Django real ≠ `items[]` en payload**: `POST /pedidos/` solo metadatos; líneas van a `POST /carritos/` (precio lo pone servidor).
4. **Navegación por pila custom**: `navegar` empuja (detalle), `reemplazar` resetea (tabs), `volver` saca; `AppRoutes` resuelve componente por `pantalla` actual.
5. **TypeScript strict** fuerza tipos exactos: `totalItems: () => number` vs `totalItems()` en hook; `actualizarCantidad` sin `()` en selector.

### Pendientes (Fase 2 → 3)
- [ ] **Imágenes Opción B**: `ProductoTerminado.imagen` FK + `sync_r2` + `imagen_url` en serializer.
- [ ] **Backend aromas en carrito**: `Carrito.aromas_seleccionados` (JSONField) + validación `len(aromas) == cantidad * aromas_por_unidad` + `aromas ⊆ producto.aromas_permitidos`.
- [ ] **Confirmación por `id_pedido`**: navegar con `id_pedido` + `GET /pedidos/{id}/` + serializer nested `carrito`.
- [ ] **`EnvioViewSet.filterset_fields = ["id_pedido"]`** para que `/envios/?id_pedido=` funcione.
- [ ] **Register pide `direccion`/`ciudad`** → `ContextoAuth.register` los envía.
- [ ] **React Query** para cache/loading/error en catálogo, historial, confirmación.
- [ ] **Actualizar `TECHNICAL-DOCUMENTATION.md`** con nuevos endpoints, tipos, pantallas.
- [ ] **Actualizar `README.md`** con estado Fase 2 completado.

### Lo que acabas de aprender
1. `create<State>()(persist(...))` + `AsyncStorage` = estado global persistente sin Redux boilerplate.
2. `claveItem = \`${id}|${aromas.sort()}\`` = identidad de línea de carrito compuesta (producto + aromas elegidos).
3. `navegar("detalleProducto", { producto })` pasa objeto completo; `parametros.producto` en destino tipado como `ProductoCatalogo`.
4. Django `Pedido` + `Carrito` son recursos separados: `POST /pedidos/` crea cabecera; `POST /carritos/` añade líneas (precio lo fija servidor).
4. `estado_pago='pendiente'` en pedido + `Pago.estado='pendiente'` → fabril confirma ambos; `recalcular_total_venta` sincroniza totales.

---

## 📅 DICIEMBRE 2026

### 2026-12-11 — Fase 3: Reestructuración Arquitectónica (Frontend feature-based + Layout System)

#### Objetivo
Reorganizar el frontend de estructura plana (`pantallas/`, `contexto/`, `servicio/` mezclados) a arquitectura **feature-based** con capa de **layout compartido** (`Screen`, `Container`) que resuelve el problema "todo agrandado en web" (maxWidth centrado + padding responsive). Documentar en bitácora y mantener POO en comentarios.

#### Hecho
- **Creado módulo `shared/layout/`** con componentes reutilizables tipados:
  - `Container.tsx`: Wrapper con `maxWidth` configurable (default 1100px), padding responsive por breakpoint (mobile/tablet/desktop), variantes factory (`screen`, `wide`, `narrow`, `full`). Patrón **Wrapper/Container** + **Factory Method**.
  - `Screen.tsx`: Componente base de pantalla que compone `StatusBar` + `SafeAreaView` + `Container` + `floatingContent`. Patrón **Composite** + **Factory Method** (`ScreenVariants.content`, `form`, `dashboard`, `full`, `modal`).
  - `index.ts`: Barrel export limpio.
  - Comentarios en **POO**: responsabilidad única, open/closed, composición sobre herencia, encapsulamiento de lógica de breakpoint.

- **Refactor `Inicio.tsx`** → usa `ScreenVariants.content` + CTA navegable (`TouchableOpacity` + `useNavegacion`). Hero tipografía ajustada (32px → mejor escala web), subtítulo fluido (sin `maxWidth` fijo 320px).

- **Refactor `Catalogo.tsx`** → usa `ScreenVariants.content`, elimina padding manual del contenedor (lo maneja `Container`), tarjetas con sombra sutil en vez de border, tipografías afinadas.

- **Estructura de carpetas feature-based creada** (vacías, listas para migración incremental):
  ```
  src/features/
    auth/          (screens, context, api, types)
    catalog/       (screens, components, hooks, api, types, assets)
    cart/          (screens, store, api, types)
    orders/        (screens, api)
    profile/       (screens)
    fabril/        (dashboard, inventory, purchases, production, sales, users, api)
  ```

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/shared/layout/Container.tsx` | **NUEVO** — Container responsive con Factory Methods |
| `frontend/src/shared/layout/Screen.tsx` | **NUEVO** — Screen base Composite + Factory Methods |
| `frontend/src/shared/layout/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/pantallas/Inicio.tsx` | Refactor: usa `ScreenVariants.content`, CTA navegable, tipografía web |
| `frontend/src/pantallas/Catalogo.tsx` | Refactor: usa `ScreenVariants.content`, elimina padding manual, sombras tarjetas |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
```

#### Decisiones
1. **Migración incremental**: no mover todo de golpe. Fase 1 = layout system + pantallas críticas (Inicio, Catalogo). Fases siguientes = mover features una a una con imports actualizados.
2. **POO en comentarios**: cada componente documenta patrón (Wrapper, Composite, Factory), responsabilidades, principios SOLID aplicados. No es "cómo" sino "por qué" y "qué contrato cumple".
3. **`maxWidth: 1100`** como default: ancho de lectura óptimo (≈75 chars/ línea), centrado automático via `alignSelf: center` en RN web.
4. **Padding responsive**: 16px mobile / 24px tablet / 32px desktop — evita contenido pegado a bordes en pantallas grandes.
5. **No tocar backend** en esta fase: solo frontend structure + layout.

#### Pendientes (Fase 3 continuada)
- [ ] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [ ] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [ ] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [ ] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [ ] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [ ] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Carrito`, `Checkout`, `Confirmacion`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para usar nueva estructura.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

#### Conceptos aplicados (POO real en React)
1. **Composite Pattern**: `Screen` compone `StatusBar` + `SafeAreaView` + `Container` + children + floatingContent. Trata primitivas y contenedores uniformemente.
2. **Wrapper/Container Pattern**: `Container` envuelve children y añade comportamiento (maxWidth, centrado, padding) sin modificar el contenido.
3. **Factory Method**: `ContainerVariants` y `ScreenVariants` crean instancias preconfiguradas semánticamente (`screen`, `form`, `dashboard`, `full`).
4. **Single Responsibility**: `Container` = layout horizontal; `Screen` = estructura vertical de pantalla; ni uno conoce negocio.
5. **Open/Closed**: `ContainerProps`/`ScreenProps` extensibles via props; variantes añaden semántica sin tocar código base.
6. **Encapsulación**: Lógica de breakpoint (`isDesktop`/`isTablet`/`isMobile`) privada dentro de `Container`; consumidor solo usa props declarativas.

#### Lo que acabas de aprender
1. **Layout system propio > CSS-in-JS externo**: `Container`/`Screen` en RN/TS dan control total, tipado, y zero-runtime (StyleSheet estático).
2. **`maxWidth` + `alignSelf: center`** en RN web = contenedor centrado automático sin media queries manuales.
3. **Factory Methods en componentes** (`ScreenVariants.content()`) = API semántica que previene props inconsistentes entre pantallas.
4. **Composite en React** = componer `View`/`SafeAreaView`/`StatusBar` en una abstracción `Screen` reutilizable, no copiar-pegar boilerplate.
5. **Migración incremental feature-based** = mover una feature, verificar `tsc`/build, commitear; reduce riesgo vs big-bang.

---

### 2026-12-11 (continuación) — Fase 3: Migración Feature Auth Completa

#### Objetivo
Migrar el dominio de autenticación completo a `features/auth/` (Context + API + Screens + Types) y actualizar imports en `App.tsx` y `AppRoutes.tsx`. Eliminar dependencia de `contexto/ContextoAuth.tsx` y `servicio/auth.ts` antiguos.

#### Hecho
- **`features/auth/types.ts`**: Tipos compartidos (`LoginPayload`, `RegisterPayload`, `LoginResponse`, `AuthState`, `RespuestaAuthCruda`). Single Source of Truth para contratos auth.
- **`features/auth/api/auth.api.ts`**: Capa HTTP desacoplada (Facade Pattern). Funciones puras: `login`, `register`, `fetchMe`, `logout`, `refreshSession`, `updateProfile`. Normaliza contratos backend (`access`/`token` compat). Single Responsibility: SOLO HTTP + normalización.
- **`features/auth/context/AuthContext.tsx`**: Provider + Custom Hooks (Context Pattern). Estado: `usuario`, `tipo`, `isAuthenticated`, `loading`. Acciones: `login`, `register`, `logout`, `checkSession`. Punto único mutación `aplicarSesion`. Escucha evento `sesion-expirada` del interceptor HTTP. POO: Single Responsibility, Open/Closed, Encapsulation.
- **`features/auth/screens/LoginScreen.tsx`**: UI login con validación local, `ScreenVariants.form` (maxWidth 520), navega según rol. `autoComplete` correcto (no `autoCompleteType`).
- **`features/auth/screens/RegisterScreen.tsx`**: UI registro, backend decide rol (S-02), navega según rol.
- **`features/auth/index.ts`**: Barrel export limpio.
- **`shared/api/client.ts`**: Facade Axios movido desde `servicio/api.ts`. Interceptors REQUEST/RESPONSE, single-flight refresh, helpers storage (`setTokens`, `getAccessToken`, `clearTokens`). Emite `sesion-expirada` al fallar refresh.
- **`shared/api/index.ts`**: Barrel export.
- **`AppRoutes.tsx`**: Imports actualizados a `features/auth` (`useAuth`, `useIsFabril`, `LoginScreen`, `RegisterScreen`).
- **`App.tsx`**: Import `ProveedorAuth` desde `features/auth`.

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/auth/types.ts` | **NUEVO** — Tipos dominio auth |
| `frontend/src/features/auth/api/auth.api.ts` | **NUEVO** — Capa HTTP auth (Facade) |
| `frontend/src/features/auth/context/AuthContext.tsx` | **NUEVO** — Provider + hooks (Context Pattern) |
| `frontend/src/features/auth/screens/LoginScreen.tsx` | **NUEVO** — Pantalla login con ScreenVariants.form |
| `frontend/src/features/auth/screens/RegisterScreen.tsx` | **NUEVO** — Pantalla registro con ScreenVariants.form |
| `frontend/src/features/auth/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/shared/api/client.ts` | **NUEVO** — Cliente HTTP (Facade) movido desde servicio/api.ts |
| `frontend/src/shared/api/index.ts` | **NUEVO** — Barrel export |
| `frontend/App.tsx` | Editado: import `ProveedorAuth` desde `features/auth` |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports auth desde `features/auth` |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **`autoComplete` en vez de `autoCompleteType`**: Propiedad estándar RN Web/TextInput; `autoCompleteType` no existe en tipos.
2. **Rutas relativas correctas**: `../../../shared/api/client` y `../../../models/usuario` desde `features/auth/*`.
3. **Facade Pattern en `shared/api/client.ts`**: Oculta axios, expone API mínima (`api`, `setTokens`, `getAccessToken`, `clearTokens`, `BASE_URL`). Features dependen de abstracción, no de implementación.
4. **Single-flight refresh**: Un solo refresh en vuelo, demás esperan (`refreshPromise`). Evita tormenta de requests 401→refresh.
5. **Evento `sesion-expirada`**: Puente entre interceptor HTTP (shared) y AuthContext (feature) sin acoplamiento directo.

#### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [ ] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [ ] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [ ] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Carrito`, `Checkout`, `Confirmacion`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para usar nueva estructura completa.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

#### Conceptos aplicados (POO real en React)
1. **Facade Pattern**: `shared/api/client.ts` oculta complejidad de axios/interceptors/storage. Features usan `api.get/post/put` sin conocer detalles.
2. **Context Pattern**: `AuthContext` encapsula estado global + acciones. Hooks derivados (`useIsFabril`, `useIsAuthenticated`) evitan lógica repetida.
3. **Factory Method**: `ScreenVariants.form()` crea pantalla preconfigurada (maxWidth 520) para formularios.
4. **Single Responsibility**: `auth.api.ts` = SOLO HTTP; `AuthContext` = SOLO estado React; `LoginScreen` = SOLO UI.
5. **Dependency Inversion**: Features importan de `shared/api` (abstracción), no de `axios` directo.
6. **Encapsulation**: `aplicarSesion` punto único de mutación; `refreshPromise` single-flight privado en interceptor.

#### Lo que acabas de aprender
1. **Facade en shared/api** = frontera estable; features no tocan axios ni AsyncStorage directo.
2. **Single-flight refresh** = variable `refreshPromise` + `.finally(() => refreshPromise = null)` evita race conditions.
3. **Evento custom `sesion-expirada`** = comunicación unidireccional shared → feature sin importar feature en shared.
4. **`autoComplete` vs `autoCompleteType`** = RN Web usa estándar HTML `autoComplete`; TypeScript lo valida.
5. **Migración feature a feature** = crear nueva estructura, actualizar consumidores (`AppRoutes`, `App`), verificar, luego borrar viejo.

---

### 2026-12-11 (continuación 2) — Fase 3: Migración Feature Cart Completa (Store + API + Screens)

#### Objetivo
Migrar el dominio de carrito/checkout completo a `features/cart/` (Zustand Store + API Checkout + Pantallas Carrito/Checkout/Confirmación) y actualizar imports en `AppRoutes.tsx`. Eliminar dependencia de `contexto/CarritoStore.ts` y lógica HTTP inline en pantallas antiguas.

#### Hecho
- **`features/cart/types.ts`**: Tipos dominio cart (`ItemCarrito`, `CarritoState`, `claveItem`, `CheckoutPayload`, `PedidoCreado`). Single Source of Truth. `claveItem` encapsula merge key (`id_producto|aromas_ordenados`).
- **`features/cart/store/cart.store.ts`** (Store Pattern + Persist Middleware): Zustand store persistente (AsyncStorage). Acciones: `agregarItem` (merge por clave), `quitarItem`, `actualizarCantidad` (cantidad<=0 → borra), `vaciar`, `totalItems()`, `totalPrecio()`. Selectores de conveniencia (`useCarritoItems`, `useCarritoTotalItems`, `useCarritoTotalPrecio`, `useCarritoActions`). Factory `createCartStore` separado para testabilidad. Persist config: `name="carrito-store"`, `partialize` solo `items`.
- **`features/cart/api/checkout.api.ts`** (Facade Pattern): Capa HTTP pura. `crearPedido` (POST `/ventas/pedidos/` metadatos), `addLineaCarrito` (POST `/ventas/carritos/` líneas, precio server-side), `checkoutCompleto` orquesta ambos. Tipado estricto request/response.
- **`features/cart/screens/CartScreen.tsx`**: UI carrito con `ScreenVariants.content`, lista items +/−/🗑, resumen total, navega a checkout. Bindings a store via hooks.
- **`features/cart/screens/CheckoutScreen.tsx`**: UI checkout con dirección, método pago, resumen, `checkoutCompleto` API, vacía carrito, navega a confirmación con `numero_pedido`.
- **`features/cart/screens/ConfirmationScreen.tsx`**: UI confirmación, fetch `GET /ventas/pedidos/?numero_pedido=`, muestra resumen completo (items, totales, estado badges), botones "Seguir comprando" / "Ver historial".
- **`features/cart/index.ts`**: Barrel export limpio (tipos, store, api functions, pantallas).
- **`AppRoutes.tsx`**: Imports cart actualizados a `features/cart` (`CartScreen`, `CheckoutScreen`, `ConfirmationScreen`).

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/cart/types.ts` | **NUEVO** — Tipos dominio cart + `claveItem` |
| `frontend/src/features/cart/store/cart.store.ts` | **NUEVO** — Zustand store persistente (Store Pattern + Persist Middleware) |
| `frontend/src/features/cart/api/checkout.api.ts` | **NUEVO** — Capa HTTP checkout (Facade) |
| `frontend/src/features/cart/screens/CartScreen.tsx` | **NUEVO** — Pantalla carrito con ScreenVariants.content |
| `frontend/src/features/cart/screens/CheckoutScreen.tsx` | **NUEVO** — Pantalla checkout con checkoutCompleto |
| `frontend/src/features/cart/screens/ConfirmationScreen.tsx` | **NUEVO** — Pantalla confirmación fetch pedido |
| `frontend/src/features/cart/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports cart desde `features/cart` |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **Checkout real Django**: Pedido nace `estado=pendiente`/`estado_pago=pendiente` (cabecera en `/pedidos/`); líneas van a `/carritos/` (precio lo fija servidor). `checkoutCompleto` orquesta secuencia.
2. **Merge por clave compuesta**: `claveItem = \`${id}|${aromas.sort()}\`` evita duplicados mismo producto+aromas; suma cantidades.
3. **`partialize` en persist**: Solo `items` se guarda en AsyncStorage (acciones/selectores son funciones, no serializables).
4. **Factory `createCartStore`**: Separado del `create()` para testabilidad y claridad (Factory Pattern).
5. **Selectores de conveniencia**: `useCarritoItems`, `useCarritoTotalItems`, etc. evitan repetición de selectores inline en componentes (DRY).

#### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [ ] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [ ] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para usar nueva estructura completa.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

#### Conceptos aplicados (POO real en React)
1. **Store Pattern (Zustand)**: Estado global minimalista sin boilerplate Redux. `create<State>()(persist(...))` = patrón Factory + Decorator (persist).
2. **Persist Middleware = Decorator Pattern**: Añade persistencia transparente al store base sin modificar su lógica.
3. **Facade Pattern en `checkout.api.ts`**: Oculta endpoints/axios; expone `crearPedido`, `addLineaCarrito`, `checkoutCompleto` semánticos.
4. **Factory Method**: `createCartStore` factory separada; `ScreenVariants.content()` para pantallas.
5. **Single Responsibility**: `cart.store` = estado+merge; `checkout.api` = HTTP; `CartScreen` = UI.
6. **Encapsulation**: `claveItem` privada en store; `refreshPromise` en interceptor; `aplicarSesion` en AuthContext.
7. **Dependency Inversion**: Features importan `shared/api` (abstracción), no axios directo.

#### Lo que acabas de aprender
1. **Zustand + persist + AsyncStorage** = carrito sobrevive a recarga; merge por clave compuesta evita duplicados con mismos aromas.
2. **Checkout Django real ≠ `items[]` en payload**: `POST /pedidos/` solo metadatos; líneas van a `POST /carritos/` (precio lo pone servidor).
3. **`partialize: (state) => ({ items: state.items })`** = solo persiste datos, no funciones (acciones/selectores).
4. **Factory separada del `create()`** = store testeable sin middleware; `createCartStore(set, get)` pura.
5. **Selectores de conveniencia exportados** = DRY en componentes; `useCarritoItems()` vs `useCarritoStore(s => s.items)` inline.

---

### 2026-12-11 (continuación 3) — Fase 3: Migración Feature Catalog Completa (Assets + CarouselAromas)

#### Objetivo
Migrar el dominio de catálogo a `features/catalog/` consolidando:
- `componentes/imagenProducto.ts` → `features/catalog/assets.ts` (mapa `require()` productos + sliders)
- `componentes/CarouselAromas.tsx` → `features/catalog/components/CarouselAromas.tsx` (fix: assets por `require`, no rutas string)
- Actualizar consumidores: `Inicio.tsx`, `Catalogo.tsx`

#### Hecho
- **`features/catalog/assets.ts`** (Module Pattern): Single Source of Truth para todas las imágenes del catálogo.
  - `imagenProducto(producto)`: mapa por nombre exacto + fallback por peso → `require()` assets/product/
  - `imagenSliderAroma(slug)`: mapa por slug de aroma → `require()` assets/sliders/${slug}/${slug}-1.jpg (25 aromas mapeados)
  - `imagenesSliderAroma(slug)`: extensible para galerías futuras
  - Comentarios POO: Module Pattern, encapsulación de paths, Single Responsibility
- **`features/catalog/components/CarouselAromas.tsx`**: Componente carrusel con flip (naipe).
  - Fetch aromas desde `/produccion/aromas/` (paginado, filtra `activo=true`)
  - Auto-play en web, tap-to-flip en móvil
  - Imágenes vía `imagenSliderAroma(slug)` (require estático, **no** `source={{uri: string}}` que rompe en build)
  - Descripciones fallback locales si BD no trae `descripcion`
  - POO: Single Responsibility (SOLO UI + fetch), Dependency Inversion (api de shared/api)
- **`features/catalog/index.ts`**: Barrel export (`assets`, `CarouselAromas`)
- **`models/producto.ts`**: Tipos `Aroma` (completo: id_aroma, nombre, descripcion, activo) + `AromaSimple` (anidado en ProductoCatalogo: id, nombre)
- **`Inicio.tsx`**: Import `CarouselAromas` desde `features/catalog`
- **`Catalogo.tsx`**: Import `imagenProducto` desde `features/catalog`
- **`componentes/index.tsx`**: Limpieza exports antiguos (CarouselAromas, imagenProducto movidos)

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/catalog/assets.ts` | **NUEVO** — Mapa assets productos + sliders (Module Pattern) |
| `frontend/src/features/catalog/components/CarouselAromas.tsx` | **NUEVO** — Carrusel aromas con require map (fix build) |
| `frontend/src/features/catalog/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/models/producto.ts` | Editado: `Aroma` completo + `AromaSimple` para anidado |
| `frontend/src/pantallas/Inicio.tsx` | Editado: import CarouselAromas desde features/catalog |
| `frontend/src/pantallas/Catalogo.tsx` | Editado: import imagenProducto desde features/catalog |
| `frontend/src/componentes/index.tsx` | Editado: removidos exports antiguos |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB, 27 assets sliders incluidos)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **`require()` estático vs `source={{uri}}`**: El CarouselAromas original usaba `imgUri = \`../assets/sliders/${slug}/${slug}-1.jpg\`` + `source={{uri: imgUri}}` — **esto rompe en build web** porque Metro no resuelve rutas string dinámicas. Solución: mapa `require()` estático en `assets.ts` con todas las 25 combinaciones.
2. **Paths relativos correctos**: Desde `features/catalog/assets.ts` → `src/assets/` = `../../assets/` (2 niveles: catalog -> features -> src).
3. **Separación `Aroma` vs `AromaSimple`**: La API `/aromas/` devuelve objeto completo (con descripcion, activo); el anidado en `ProductoCatalogo` solo trae id+nombre. Dos interfaces evitan confusión.
4. **Module Pattern en `assets.ts`**: Objeto literal con `require()` encapsulado; funciones exportadas como API pública. No hay clase, solo cierre léxico.

#### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [x] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para usar nueva estructura completa.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

#### Conceptos aplicados (POO real en React)
1. **Module Pattern**: `assets.ts` encapsula mapas `require()` privados; expone `imagenProducto()`, `imagenSliderAroma()` como API pública.
2. **Dependency Inversion**: `CarouselAromas` importa `api` de `shared/api/client` (abstracción), no axios directo.
3. **Single Responsibility**: `assets.ts` = solo assets; `CarouselAromas` = solo UI carrusel + fetch.
4. **Encapsulation**: Paths de assets privados en `assets.ts`; consumidores solo usan funciones tipadas.
5. **Interface Segregation**: `Aroma` (completo) vs `AromaSimple` (anidado) — cada consumidor usa lo que necesita.

#### Lo que acabas de aprender
1. **`require()` estático > `source={{uri: string}}` dinámico**: Metro/Expo resuelve `require()` en build; rutas string fallan en bundle web.
2. **Mapa require() por slug** = 25 entradas manuales, pero build garantizado. Automatizable con script si crece.
3. **Paths relativos en monorepo feature-based**: `../../assets/` desde `features/catalog/` (catalog -> features -> src -> assets).
4. **Module Pattern en TS** = objeto literal + funciones exportadas; alternativa ligera a clases para utilidades sin estado.
5. **Interface Segregation en tipos anidados**: `ProductoCatalogo.aromas: AromaSimple[]` vs `Aroma` completo para API dedicada.

---

### 2026-12-12 — Fase 3: Migración Feature Orders Completa (Pagos + Entregas + Historial)

#### Objetivo
Migrar el dominio de órdenes a `features/orders/` consolidando:
- `pantallas/Pago.tsx` → `features/orders/screens/PaymentScreen.tsx`
- `pantallas/Entrega.tsx` → `features/orders/screens/DeliveryScreen.tsx`
- `pantallas/Historial.tsx` → `features/orders/screens/HistoryScreen.tsx`
- API HTTP unificada en `features/orders/api/orders.api.ts`
- Tipos compartidos en `features/orders/types.ts`
- Actualizar consumidor: `AppRoutes.tsx`

#### Hecho
- **`features/orders/types.ts`**: Tipos dominio orders (`PagoPayload`, `PagoCreado`, `Envio`, `PedidoHistorial`, `PedidosResponse`, `PagoParams`, `EntregaParams`, `MetodoPago`). Single Source of Truth. Función helper `extraerIdPedido()` para convertir `numero_pedido` → `id_pedido` numérico.
- **`features/orders/api/orders.api.ts`** (Facade Pattern): Capa HTTP pura tipada.
  - `declararPago(payload)`: POST `/ventas/pagos/` (estado='pendiente', fabril confirma)
  - `obtenerEnvioPorPedido(id_pedido)`: GET `/ventas/envios/?id_pedido=` (requiere filterset_fields en backend)
  - `obtenerHistorial(page)`: GET `/ventas/pedidos/` paginado (filtra por owner)
  - `extraerIdPedido(numero_pedido)`: Helper para parsear ID numérico desde "PED-YYYYMMDD-XXXX"
  - Re-exporta tipos para consumidores (screens)
  - POO: Facade Pattern, Dependency Inversion (`shared/api/client`), Single Responsibility
- **`features/orders/screens/PaymentScreen.tsx`**: UI declaración pago (transferencia/efectivo/tarjeta).
  - Validación local: transferencia requiere referencia, tarjeta requiere comprobante
  - Usa `ScreenVariants.content`, `declararPago` API, navega a confirmación
  - `autoComplete="off"` en inputs sensibles
- **`features/orders/screens/DeliveryScreen.tsx`**: UI tracking/envío.
  - Fetch envío por `id_pedido` (no `numero_pedido`), usa `extraerIdPedido`
  - Estados badge coloreados (entregado/enviado/pendiente/cancelado/devuelto)
  - Formato fecha ES, tracking monospace, observaciones opcionales
  - Fallback "No hay envío registrado aún" con icono 📦
- **`features/orders/screens/HistoryScreen.tsx`**: Historial paginado pedidos usuario.
  - `obtenerHistorial(page)` con scroll infinito (onEndReached)
  - Tarjetas con numero_pedido, estado badge, fecha, total, metodo_pago
  - Tap muestra Alert con detalle; empty state con CTA a catálogo
  - Usa `useAuth` para contexto usuario (backend filtra por owner)
- **`features/orders/index.ts`**: Barrel export (tipos, api, pantallas)
- **`AppRoutes.tsx`**: Imports actualizados a `features/orders` (`PaymentScreen`, `DeliveryScreen`, `HistoryScreen`)

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/orders/types.ts` | **NUEVO** — Tipos dominio orders + helper `extraerIdPedido` |
| `frontend/src/features/orders/api/orders.api.ts` | **NUEVO** — Capa HTTP orders (Facade) + re-export tipos |
| `frontend/src/features/orders/screens/PaymentScreen.tsx` | **NUEVO** — Pantalla pago con ScreenVariants.content |
| `frontend/src/features/orders/screens/DeliveryScreen.tsx` | **NUEVO** — Pantalla entrega tracking + fetch por id_pedido |
| `frontend/src/features/orders/screens/HistoryScreen.tsx` | **NUEVO** — Pantalla historial paginado + scroll infinito |
| `frontend/src/features/orders/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports orders desde `features/orders` |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **`extraerIdPedido()` helper**: `numero_pedido` viene como "PED-20261211-001" pero `/envios/` filtra por `id_pedido` numérico. Extrae último segmento numérico con regex.
2. **`obtenerEnvioPorPedido` usa `id_pedido`**: Backend `EnvioViewSet` requiere `filterset_fields = ["id_pedido"]` para que `?id_pedido=` funcione (pendiente en backend).
3. **Re-export tipos en `orders.api.ts`**: Evita import circular `screens → api → types → screens`; screens importan tipos desde `api`.
3. **`autoComplete="off"` en inputs pago**: Referencia transferencia y comprobante tarjeta son datos sensibles; evita autocompletado navegador.
4. **`useNavegacion()` sin generics**: El hook no acepta type params; casting inline `parametros.numero_pedido as string`.

#### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [x] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [x] Migrar `Pago`, `Entrega`, `Historial` → `features/orders/`
- [ ] Migrar `DetalleProducto` → `features/catalog/screens/` (o features/cart si es detalle producto)
- [ ] Migrar `Perfil` → `features/profile/`
- [ ] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

#### Conceptos aplicados (POO real en React)
1. **Facade Pattern en `orders.api.ts`**: Oculta endpoints/axios; expone `declararPago`, `obtenerEnvioPorPedido`, `obtenerHistorial` semánticos.
2. **Dependency Inversion**: Screens importan `api` de `shared/api/client` (abstracción), no axios directo.
3. **Single Responsibility**: `types.ts` = contratos; `api.ts` = HTTP; `screens/*` = UI.
4. **Helper Functions**: `extraerIdPedido()` encapsula lógica de parsing; reutilizable y testeable.
5. **Re-export Pattern**: `orders.api.ts` re-exporta tipos de `types.ts` → rompe ciclos de importación.

#### Lo que acabas de aprender
1. **Facade unificado para dominio relacionado**: `orders.api.ts` agrupa pagos/envíos/historial (todos giran en torno a `Pedido`).
2. **Helper `extraerIdPedido()`** = conversión segura string→number; evita `Number(numero.replace(/\D/g, ""))` repetido en screens.
3. **Re-export en barrel api** = rompe import circular `screen → api → types → screen`; screen importa de `api`.
4. **`filterset_fields` en backend** = requisito para que `GET /envios/?id_pedido=` funcione; documentar como dependencia.
5. **`autoComplete="off"` en datos sensibles** = buena práctica seguridad en inputs de referencia/comprobante pago.

---

### 2026-12-12 (continuación) — Fase 3: Migración Feature Profile Completa

#### Objetivo
Migrar la pantalla de perfil a `features/profile/` consolidando:
- `pantallas/Perfil.tsx` → `features/profile/screens/ProfileScreen.tsx`
- Tipos en `features/profile/types.ts`
- API re-exportada de `features/auth/api/auth.api.ts` en `features/profile/api/profile.api.ts` (DRY)
- Actualizar consumidor: `AppRoutes.tsx`

#### Hecho
- **`features/profile/types.ts`**: Tipos dominio profile (`PerfilEditable`, `PerfilResponse`, `PerfilState`). `PerfilEditable` = campos permitidos por backend PUT /auth/me/ (nombre, apellido, telefono, direccion, ciudad). `PerfilResponse` extiende `Usuario`.
- **`features/profile/api/profile.api.ts`** (Facade / Re-export Pattern): Re-exporta `fetchMe`/`updateProfile` de `features/auth/api/auth.api.ts` como `obtenerPerfil`/`actualizarPerfil`. **Principio DRY**: no duplica lógica HTTP; mismo endpoint `/auth/me/`. Re-exporta tipos `Usuario`, `PerfilEditable`, `PerfilResponse`.
- **`features/profile/screens/ProfileScreen.tsx`**: UI perfil con `ScreenVariants.content`.
  - Carga datos desde `useAuth` (ya vienen del login/checkSession) o fallback `obtenerPerfil()`.
  - Formulario con 5 campos: nombre, apellido, telefono, direccion, ciudad.
  - `autoComplete` semánticos (name, family-name, tel, street-address, address-line2).
  - Validación implícita (backend rechaza campos no permitidos).
  - Botón "Guardar cambios" + `Alert.confirm` en logout.
  - Estados: loading inicial, saving, error.
- **`features/profile/index.ts`**: Barrel export (tipos, api, pantalla).
- **`AppRoutes.tsx`**: Import `ProfileScreen` desde `features/profile` para ambos roles (cliente y fabril).

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/profile/types.ts` | **NUEVO** — Tipos dominio profile (`PerfilEditable`, `PerfilResponse`, `PerfilState`) |
| `frontend/src/features/profile/api/profile.api.ts` | **NUEVO** — Facade re-export de auth.api (DRY) |
| `frontend/src/features/profile/screens/ProfileScreen.tsx` | **NUEVO** — Pantalla perfil con ScreenVariants.content + formulario completo |
| `frontend/src/features/profile/index.ts` | **NUEVO** — Barrel export |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: import ProfileScreen desde `features/profile` (cliente + fabril) |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **Re-export desde `auth.api.ts` (DRY)**: Mismo endpoint `/auth/me/` GET/PUT; no sentido duplicar `fetchMe`/`updateProfile`. `profile.api.ts` es facade semántico que renombra funciones.
2. **`autoComplete` semánticos**: `name`, `family-name`, `tel`, `street-address`, `address-line2` (no `address-level2` que no existe en RN types).
3. **Carga híbrida**: Prioriza `useAuth().usuario` (ya cargado en login/checkSession); fallback a `obtenerPerfil()` si falta data. Evita request extra en caso normal.
4. **Perfil compartido cliente/fabril**: Misma pantalla, mismo endpoint; backend devuelve campos según serializer (fabril ve más campos pero UI solo edita los permitidos).

#### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [x] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [x] Migrar `Pago`, `Entrega`, `Historial` → `features/orders/`
- [x] Migrar `Perfil` → `features/profile/`
- [ ] Migrar `DetalleProducto` → `features/catalog/screens/` (o features/cart si es detalle producto)
- [ ] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

#### Conceptos aplicados (POO real en React)
1. **Facade / Re-export Pattern**: `profile.api.ts` no tiene lógica propia; re-exporta y renombra de `auth.api.ts`. Fachada semántica sin duplicación (DRY).
2. **Single Responsibility**: `types.ts` = contratos; `api.ts` = HTTP (re-export); `screen.tsx` = UI.
2. **Dependency Inversion**: Screen importa `api` de `features/profile/api` (abstracción), no de `features/auth/api` directo.
3. **Interface Segregation**: `PerfilEditable` solo campos editables; `PerfilResponse` extiende `Usuario` completo.

#### Lo que acabas de aprender
1. **Facade semántico sin duplicación** = re-export + rename (`fetchMe` → `obtenerPerfil`); mantiene API coherente por dominio sin copiar código.
2. **`autoComplete` estándar RN** = `address-line2` (no `address-level2`); valida TypeScript contra tipos RN.
3. **Carga híbrida auth + fetch** = usa contexto si disponible, fallback a API; optimiza requests sin lógica compleja.
4. **Perfil único para multi-rol** = misma pantalla sirve cliente/fabril; backend controla visibilidad/permisos via serializer.

---

### 2026-12-12 (continuación 2) — Fase 3: Migración DetalleProducto + Pantallas Fabril Completas

#### Objetivo
Completar la migración feature-based:
- `DetalleProducto` → `features/catalog/screens/ProductDetailScreen.tsx`
- 6 pantallas Fabril → `features/fabril/*` (Dashboard, Inventario, Compras, Produccion, Ventas, Usuarios)
- Actualizar `AppRoutes.tsx` para usar nueva estructura completa
- Preparar limpieza de directorios antiguos

#### Hecho
- **`features/catalog/screens/ProductDetailScreen.tsx`**: Migración completa de `DetalleProducto`.
  - Usa `ScreenVariants.content`, `useCarritoStore`, `useNavegacion`
  - Lógica selección aromas (cantidad × aromas_por_unidad), grilla con toggle, validación "Distribución completa"
  - Parámetros fijos mockup (Peso/Base/Duración), contador cantidad, botón "Añadir al carrito"
  - POO: Single Responsibility, Dependency Inversion (cart store, navigation)

- **`features/fabril/types.ts`**: Tipos dominio fabril + `TARJETAS_DASHBOARD` + `DashboardResumen`.

- **`features/fabril/api/fabril.api.ts`** (Facade Pattern): Capa HTTP pura tipada.
  - Funciones: `listarMateriasPrimas`, `listarStock`, `listarCompras`, `listarProveedores`, `listarProductosTerminados`, `listarOrdenesProduccion`, `listarVentas`, `listarPedidos`, `listarUsuarios`
  - Usa `extraerResultados` para manejar paginación DRF
  - POO: Facade, Dependency Inversion (`shared/api/client`), Single Responsibility

- **6 Pantallas Fabril** (subdominios con `ScreenVariants.dashboard` maxWidth 1400):
  - `dashboard/screens/DashboardScreen.tsx`: Tarjetas navegación + resumen rápido (fetch paralelo 4 endpoints)
  - `inventory/screens/InventoryScreen.tsx`: Materias primas + stock + badge activo/inactivo
  - `purchases/screens/PurchasesScreen.tsx`: Compras con factura, fecha, estado, total
  - `production/screens/ProductionScreen.tsx`: Órdenes + productos terminados (ListFooterComponent)
  - `sales/screens/SalesScreen.tsx`: Ventas con total acumulado, fecha, tipo, vendedor
  - `users/screens/UsersScreen.tsx`: Usuarios con avatar inicial, email, badge tipo (fabril/cliente)

- **Barrel exports**: `features/fabril/index.ts` + subdominios `dashboard/`, `inventory/`, `purchases/`, `production/`, `sales/`, `users/`

- **`AppRoutes.tsx`**: Imports Fabril actualizados a `features/fabril` (DashboardScreen, InventoryScreen, PurchasesScreen, ProductionScreen, SalesScreen, UsersScreen)

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/catalog/screens/ProductDetailScreen.tsx` | **NUEVO** — Migración DetalleProducto |
| `frontend/src/features/fabril/types.ts` | **NUEVO** — Tipos dominio fabril |
| `frontend/src/features/fabril/api/fabril.api.ts` | **NUEVO** — Capa HTTP fabril (Facade) |
| `frontend/src/features/fabril/dashboard/screens/DashboardScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/inventory/screens/InventoryScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/purchases/screens/PurchasesScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/production/screens/ProductionScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/sales/screens/SalesScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/users/screens/UsersScreen.tsx` | **NUEVO** |
| `frontend/src/features/fabril/dashboard/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/inventory/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/purchases/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/production/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/sales/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/users/index.ts` | **NUEVO** |
| `frontend/src/features/fabril/index.ts` | **NUEVO** — Barrel export principal |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports Fabril desde `features/fabril` |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **Subdominios en `features/fabril/`**: Cada módulo (dashboard, inventory, purchases, production, sales, users) en su carpeta con `screens/` + `index.ts`. Escalable y mantiene Single Responsibility.
2. **`ScreenVariants.dashboard` (maxWidth 1400)**: Pantallas fabriles usan ancho mayor para tablas/listas densas.
3. **`extraerResultados` en Fabril API**: Maneja paginación DRF (`{count, next, previous, results}`) → devuelve array plano para FlatList.
4. **`TARJETAS_DASHBOARD` en types.ts**: Configuración declarativa de tarjetas navegación; fácil añadir/quitar módulos.
5. **Imports corregidos**: Desde `features/fabril/*/screens/` → `../../../../` (4 niveles) para `tema/`, `navegacion/`, `shared/`, `features/auth`.

#### Pendientes actualizados (Fase 3 final)
- [x] Migrar `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Migrar `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Migrar `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [x] Migrar `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Migrar `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [x] Migrar `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [x] Migrar `Pago`, `Entrega`, `Historial` → `features/orders/`
- [x] Migrar `Perfil` → `features/profile/`
- [x] Migrar `DetalleProducto` → `features/catalog/screens/`
- [x] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

#### Conceptos aplicados (POO real en React)
1. **Facade Pattern en `fabril.api.ts`**: Oculta 9 endpoints/axios; expone funciones semánticas tipadas.
2. **Module Pattern en `types.ts`**: `TARJETAS_DASHBOARD` como constante exportada; configuración declarativa.
3. **Subdominio por módulo**: `fabril/dashboard`, `fabril/inventory`, etc. = bounded contexts dentro del feature Fabril.
4. **Factory Method**: `ScreenVariants.dashboard()` para pantallas admin con maxWidth 1400.
5. **Dependency Inversion**: Screens importan `api` de `shared/api/client` (abstracción), no axios directo.

#### Lo que acabas de aprender
1. **Bounded contexts en features** = `features/fabril/inventory` vs `features/fabril/sales` = aislamiento de responsabilidades dentro del mismo rol.
2. **`extraerResultados` helper** = desacopla consumo de paginación DRF; pantallas reciben array directo.
3. **Configuración declarativa `TARJETAS_DASHBOARD`** = añadir módulo = añadir entrada al array, sin tocar lógica render.
4. **Subdominios escalables** = cada uno con su `screens/`, `index.ts`; fácil mover a feature independiente si crece.

---

### 2026-12-12 (continuación 3) — Fase 3: Limpieza Final y Migración Inicio/Catálogo Completas

#### Objetivo
Completar la migración feature-based:
- Migrar `Inicio` → `features/catalog/screens/HomeScreen.tsx`
- Migrar `Catalogo` → `features/catalog/screens/CatalogScreen.tsx`
- Eliminar directorios antiguos: `src/pantallas/`, `src/contexto/`, `src/servicio/`, `src/componentes/imagenProducto.ts`, `src/componentes/CarouselAromas.tsx`
- Actualizar hooks/useAuth.ts y AppRoutes.tsx
- Verificar build completo sin directorios legacy

#### Hecho
- **`features/catalog/screens/HomeScreen.tsx`**: Migración completa de `InicioScreen`.
  - `ScreenVariants.content`, `CarouselAromas` (desde features/catalog), CTA navegable
  - Hero "Jabones Artesanales", slider aromas, botón "Ver catálogo completo"

- **`features/catalog/screens/CatalogScreen.tsx`**: Migración completa de `CatalogoScreen`.
  - `ScreenVariants.content`, grid 2 cols, `imagenProducto` (desde features/catalog/assets)
  - Fetch paginado `/produccion/productos-terminados/catalogo/`, scroll infinito
  - Tarjetas con sombra sutil, chips tipo/peso, precio verde

- **`features/catalog/index.ts`**: Exporta `HomeScreen`, `CatalogScreen`, `ProductDetailScreen`, `CarouselAromas`, `assets`

- **`hooks/useAuth.ts`**: Actualizado a importar desde `features/auth`

- **`AppRoutes.tsx`**: Imports `HomeScreen`, `CatalogScreen`, `ProductDetailScreen` desde `features/catalog`

- **Limpieza directorios legacy**:
  - `rm -rf src/pantallas/` (19 pantallas migradas)
  - `rm -rf src/contexto/` (ContextoAuth, CarritoStore migrados)
  - `rm -rf src/servicio/` (api.ts, auth.ts, fabril.ts migrados)
  - `rm src/componentes/imagenProducto.ts src/componentes/CarouselAromas.tsx` (migrados a features/catalog)

#### Archivos creados/modificados
| Archivo | Acción |
|---|---|
| `frontend/src/features/catalog/screens/HomeScreen.tsx` | **NUEVO** — Migración Inicio |
| `frontend/src/features/catalog/screens/CatalogScreen.tsx` | **NUEVO** — Migración Catálogo |
| `frontend/src/features/catalog/index.ts` | Editado: exporta HomeScreen, CatalogScreen |
| `frontend/src/hooks/useAuth.ts` | Editado: import desde features/auth |
| `frontend/src/navegacion/AppRoutes.tsx` | Editado: imports catalog desde features/catalog |
| `frontend/src/pantallas/` | **ELIMINADO** (19 archivos) |
| `frontend/src/contexto/` | **ELIMINADO** (2 archivos) |
| `frontend/src/servicio/` | **ELIMINADO** (4 archivos) |
| `frontend/src/componentes/imagenProducto.ts` | **ELIMINADO** |
| `frontend/src/componentes/CarouselAromas.tsx` | **ELIMINADO** |

#### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

#### Decisiones
1. **HomeScreen vs InicioScreen**: Renombrado a `HomeScreen` para consistencia naming (inglés en features, español en pantallas legacy).
2. **CatalogScreen vs CatalogoScreen**: Renombrado a `CatalogScreen` por misma razón.
3. **Eliminación física de directorios legacy**: Solo tras verificar que ningún import queda referenciándolos (`grep -r` confirmó 0 referencias).
4. **Naming consistente**: Features usan inglés (`HomeScreen`, `CatalogScreen`, `ProductDetailScreen`); legacy usaba español (`InicioScreen`, `CatalogoScreen`, `DetalleProductoScreen`).

#### Pendientes finales (Fase 3 completada → Fase 4)
- [x] Migrar `ContextoAuth` → `features/auth/context/AuthContext.tsx`
- [x] Migrar `servicio/api.ts` → `shared/api/client.ts`
- [x] Migrar `servicio/auth.ts` → `features/auth/api/auth.api.ts`
- [x] Migrar `CarritoStore` → `features/cart/store/cart.store.ts`
- [x] Migrar `imagenProducto` → `features/catalog/assets.ts`
- [x] Migrar `CarouselAromas` → `features/catalog/components/`
- [x] Migrar `Pago`, `Entrega`, `Historial` → `features/orders/`
- [x] Migrar `Perfil` → `features/profile/`
- [x] Migrar `DetalleProducto` → `features/catalog/screens/`
- [x] Migrar pantallas fabril a `features/fabril/*`
- [x] Migrar `Inicio`, `Catalogo` → `features/catalog/screens/`
- [x] Eliminar `pantallas/`, `contexto/`, `servicio/` legacy
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

#### Lo que acabas de aprender
1. **Migración completa legacy → feature-based** = mover feature a feature, actualizar consumidores, verificar, eliminar legacy.
2. **Renaming en migración** = `InicioScreen` → `HomeScreen` = consistencia cross-team (inglés estándar en features).
3. **Verificación pre-eliminación** = `grep -r` para confirmar 0 referencias antes de `rm -rf`.
3. **Estructura final features/** = cada dominio aislado con su `types/`, `api/`, `screens/`, `components/`, `index.ts` = bounded contexts verdaderos.

---

## 📅 2026-12-13 — Decisión Arquitectónica: Plan B (Two Apps Frontend) + Verificación API Backend

### Decisión: Separar Frontend en Dos Apps Independientes
**Plan B: Two Apps** — Separación física completa del frontend comercial y fabril.

| App | Puerto | Deploy | Contenido |
|-----|--------|--------|-----------|
| **frontend-cliente** | 8081 | Vercel | `features/auth`, `catalog`, `cart`, `orders`, `profile` |
| **frontend-fabril** | 8082 | Render/Vercel (IP allowlist) | `features/auth`, `dashboard`, `inventory`, `purchases`, `production`, `sales`, `users` |
| **shared** | npm package | GitHub Packages / local | `@stefany/shared` → `api`, `layout`, `theme`, `components`, `types`, `hooks` |

**Razones:**
1. **Bundle comercial ~400KB** vs 1.1MB actual (sin código admin)
2. **Seguridad real** — Cliente NUNCA recibe código fabril (`RegistrarProduccionView`, `listarUsuarios`, etc.)
3. **Deploy independiente** — Cambios catálogo no tocan admin
4. **Equipos separados** — Comercial (UX/Diseño) vs Fabril (Datos/Ops)
5. **Backend intacto** — API única, roles via JWT (`tipo` claim)

### Verificación Completa API Backend (2026-12-13)
Ejecutada suite completa de curls contra `http://localhost:8000/api/` — **Todos los endpoints respondiendo según contrato**.

#### Auth (`/api/auth/`)
- `POST /register/` → 201, crea cliente (tipo forzado), devuelve access+refresh+usuario
- `POST /login/` → 200, access+refresh+usuario con claim `tipo`
- `POST /token/refresh/` → 200, nuevo access
- `POST /logout/` → 200, blacklist refresh
- `GET /me/` → 200, perfil completo
- `PUT /me/` → 200, solo campos permitidos (nombre, apellido, telefono, direccion, ciudad)

#### Catálogo Público (`/api/produccion/`)
- `GET /productos-terminados/catalogo/` → 200 paginado, 5 productos, sin precio_costo/stock_reservado, con aromas_por_unidad + aromas[]
- `GET /aromas/` → 200, 25 aromas con descripcion + activo
- `GET /colores/`, `/presentaciones/` → 200

#### Flujo Comercial (`/api/ventas/`)
- `POST /pedidos/` → 201 crea cabecera (estado=pendiente, estado_pago=pendiente)
- `POST /carritos/` → 201 añade línea (precio_unitario/subtotal server-side, read_only)
- `POST /pagos/` → 201 declara pago (estado=pendiente, fabril confirma con PATCH)
- `GET /envios/?id_pedido=X` → 200 tracking (requiere filterset_fields en EnvioViewSet)
- `GET /pedidos/` → 200 historial paginado (owner filter)

#### Fabril (`/api/`)
- Inventario, Compras, Producción, Ventas Admin, Usuarios → 200/201 con `IsFabril`

#### Storage R2 (`/api/storage/`)
- `GET /imagenes/?grupo=esencia` → 200, 25 imágenes WebP con url_publica

### Archivos/Estado
- Backend: **29/29 tests OK**, API contract verificado
- Frontend: Feature-based listo, `BarraTabs.tsx` pendiente actualizar
- Decisión documentada: **Plan B Two Apps** aprobado para iniciar Fase 1

---

## 🚀 FASE 1: Extraer Shared Package (@stefany/shared)

### Objetivo
Crear paquete npm compartido `@stefany/shared` con todo código reutilizable, publicable localmente via `npm link`.

### Contenido del Paquete
```
packages/shared/
├── api/
│   ├── client.ts          # Axios Facade + interceptors + storage helpers
│   └── index.ts
├── layout/
│   ├── Container.tsx      # Wrapper maxWidth + padding responsive
│   ├── Screen.tsx         # Composite StatusBar + SafeAreaView + Container
│   └── index.ts
├── theme/
│   ├── colors.ts          # Paleta completa (fondo, verde, acento, texto, etc.)
│   ├── typography.ts      # Familias, tamaños, pesos, lineHeight
│   ├── ThemeProvider.tsx  # Context + hook useTema()
│   └── index.ts
├── components/
│   ├── Header.tsx
│   ├── Card.tsx
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Chip.tsx
│   └── index.ts
├── hooks/
│   └── useAuth.ts         # Re-export desde features/auth
├── types/
│   ├── pagination.ts      # RespuestaPaginada<T>, extraerResultados()
│   ├── usuario.ts         # Usuario interface
│   ├── producto.ts        # ProductoCatalogo, ItemCarrito, Aroma, AromaSimple
│   ├── pedido.ts          # Pedido, Venta
│   └── inventario.ts      # MateriaPrima, Stock, Compra...
└── package.json
```

### Pasos FASE 1
1. **Crear estructura** `packages/shared/` con `package.json` (name: `@stefany/shared`, main: `dist/index.js`, types: `dist/index.d.ts`)
2. **Mover código** desde `frontend/src/shared/`, `frontend/src/tema/`, `frontend/src/hooks/`, `frontend/src/models/`, `frontend/src/componentes/` → `packages/shared/`
3. **Ajustar imports** relativos en el código movido
4. **Configurar tsconfig.json** para build (declaration: true, outDir: dist)
5. **Build** → `npm run build` genera `dist/`
6. **npm link** → `@stefany/shared` disponible localmente
7. **Actualizar frontend** → `npm install @stefany/shared` (o `npm link @stefany/shared`)
8. **Verificar** `npx tsc --noEmit` + `npx expo export --platform web`

### Archivos a Mover (Resumen)
| Origen | Destino |
|--------|---------|
| `frontend/src/shared/api/client.ts` | `packages/shared/api/client.ts` |
| `frontend/src/shared/layout/` | `packages/shared/layout/` |
| `frontend/src/tema/` | `packages/shared/theme/` |
| `frontend/src/componentes/` (UI genérica) | `packages/shared/components/` |
| `frontend/src/hooks/useAuth.ts` | `packages/shared/hooks/useAuth.ts` |
| `frontend/src/models/` | `packages/shared/types/` |
| `frontend/src/shared/theme/` | `packages/shared/theme/` |

### Verificación FASE 1
```bash
cd packages/shared && npm run build  # genera dist/
cd ../../frontend && npm link @stefany/shared
npx tsc --noEmit          # ✅ 0 errores
npx expo export --platform web  # ✅ build OK
```

---

### Próximas Fases (Preview)
- **FASE 2**: Crear `frontend-cliente` con features auth, catalog, cart, orders, profile
- **FASE 3**: Crear `frontend-fabril` con features dashboard, inventory, purchases, production, sales, users
- **FASE 4**: Configurar deploys (Vercel cliente, Render fabril) + CI/CD
- **FASE 5**: Backend refinements (services layer, filterset_fields EnvioViewSet)

---

#### Lo que acabas de aprender
1. **Two Apps > One App** para separación comercial/admin: bundle size, seguridad, deploy independence
2. **Shared package** = single source of truth para UI/UX consistente entre apps
3. **npm link** = desarrollo local sin publicar a registry
4. **Backend intacto** = API única, roles via JWT claim, frontend decide qué consumir

---

## 📅 DICIEMBRE 2026

### 2026-12-13 — FASE 1.5 + FASE 2 + FASE 3 Completadas: Monorepo Consolidado + Dos Frontends Ejecutables

#### Hecho (Estado real verificado)

**FASE 1.5 — Consolidación del Monorepo (npm workspaces + shared limpio)**

| Acción | Evidencia |
|--------|-----------|
| **npm workspaces** en raíz (`package.json`) | `workspaces: ["packages/*", "frontend-cliente", "frontend-fabril"]` — un `node_modules`, un `package-lock.json`, un React 19.2.3 |
| **Build shared con `tsc-alias`** | `packages/shared/package.json`: `build: "rm -rf dist && tsc && tsc-alias -p tsconfig.json -f"` — `dist/` sin alias `@/` |
| **Eliminado `models/` → `types/` barrel** | `packages/shared/types/index.ts` exporta todo; `fabril.api.ts` usa `@/types` |
| **Eliminado `hooks/` vacío** | Ya no existe `packages/shared/hooks/` |
| **Versiones pinneadas por Expo 57** | `react 19.2.3`, `react-dom 19.2.3`, `react-native 0.86.3`, `@react-native-async-storage/async-storage 2.2.0`, `@types/react ~19.2.4` |
| **TypeCheck 0 errores** | `tsc --noEmit` en `packages/shared`, `frontend-cliente`, `frontend-fabril` → ✅ |
| **`expo install --check` OK** | Ambas apps sin discrepancias de dependencias |

**FASE 2 — `frontend-cliente` (App Comercial) — Entry Point + Export Verificado**

| Archivo | Cambio |
|---------|--------|
| `frontend-cliente/index.ts` | `./App` → `./src/App` (entry real) |
| `frontend-cliente/App.tsx` | **Borrado** (plantilla Expo por defecto) |
| `frontend-cliente/app.json` | `splash.image`: `hero.png` → `marca/logo.png` (archivo existe) |

**Verificación `expo export --platform web`:**
- Bundle: **1.1 MB** (`_expo/static/js/web/index-*.js`)
- Contenido real confirmado via `strings`: `"Tienda Jabones"`, `"Inicia sesión"`, `"Catálogo"`, `"Carrito"`, `"Checkout"`, `"Historial"`
- **0 ocurrencias** de "Open up App.tsx" (plantilla)

**FASE 3 — `frontend-fabril` (App Admin) — Entry Point + Limpieza + Export Verificado**

| Archivo | Cambio |
|---------|--------|
| `frontend-fabril/index.ts` | **Creado** (entry point `./src/App`) |
| `frontend-fabril/app.json` | Movido de `src/` a raíz + `splash.image` fix |
| `frontend-fabril/package.json` | Deps Expo completas (igual que cliente) |
| `frontend-fabril/src/navegacion/AppRoutes.tsx` | Imports muertos eliminados: `ProveedorNavegacion`, `ES_RAIZ_FABRIL` |
| `frontend-fabril/src/features/fabril/` | **Borrado** (duplicados locales no usados — usan `@stefany/shared`) |
| `frontend-fabril/src/features/dashboard\|inventory\|production\|purchases\|sales\|users/` | **Borrados** (duplicados locales) |
| `frontend-fabril/src/features/index.ts` | Reescrito: solo exporta `auth`, `profile`, `types`, `api/fabril.api` |

**Verificación `expo export --platform web`:**
- Bundle: **1.1 MB** (2 chunks)
- Contenido real confirmado via `strings`: `"Dashboard"`, `"Inventario"`, `"Compras"`, `"Producción"`, `"Ventas"`, `"Usuarios"`
- **0 ocurrencias** de "Open up App.tsx"

**Estado del Backend + Docker (sin cambios en esta sesión):**
- `docker compose up -d postgres backend` → **healthy**
- `curl http://localhost:8000/admin/` → **302** (Django vivo)
- `curl http://localhost:8000/api/auth/me/` con token → **200**
- pgAdmin corriendo en `:5050` (marcado para eliminación)

#### Archivos Principales Modificados/Creados
```
# FASE 1.5
packages/shared/package.json          # build con tsc-alias, prepare
packages/shared/tsconfig.json         # paths limpio (sin @/* en fabril)
packages/shared/features/fabril/api/fabril.api.ts  # imports @/types
packages/shared/types/index.ts        # barrel export completo
# (eliminados: packages/shared/models/*, packages/shared/hooks/)

# FASE 2
frontend-cliente/index.ts             # ./src/App
frontend-cliente/app.json             # splash → marca/logo.png
# (eliminado: frontend-cliente/App.tsx)

# FASE 3
frontend-fabril/index.ts              # NUEVO entry point
frontend-fabril/app.json              # movido a raíz + splash fix
frontend-fabril/package.json          # deps completas
frontend-fabril/src/navegacion/AppRoutes.tsx  # imports limpios
frontend-fabril/src/features/index.ts # solo auth/profile/types/api
# (eliminados: frontend-fabril/src/features/fabril/*, dashboard, inventory, production, purchases, sales, users)

# Raíz
package.json                          # workspaces configurado
package-lock.json                     # NUEVO (unificado)
```

#### Verificaciones de Calidad (Todas OK)
```bash
# TypeScript strict en todo el monorepo
cd packages/shared && npx tsc --noEmit        # ✅ 0 errores
cd frontend-cliente && npx tsc --noEmit       # ✅ 0 errores
cd frontend-fabril && npx tsc --noEmit        # ✅ 0 errores

# Build shared (genera dist/ limpio)
npm run build:shared                          # ✅ tsc + tsc-alias OK

# Expo doctor (cliente)
cd frontend-cliente && npx expo-doctor        # 20/21 (1 warning: splash obsoleto + icon no cuadrado)

# Export web (ambas con código real)
cd frontend-cliente && npx expo export --platform web  # ✅ 1.1 MB bundle real
cd frontend-fabril && npx expo export --platform web   # ✅ 1.1 MB bundle real
```

#### Decisiones Técnicas Clave (Confirmadas)
1. **npm workspaces > npm link** — Un solo `node_modules`, deduplicación automática, `tsc-alias` resuelve `@/` en `dist/`
2. **`models/` → `types/`** — Un solo barrel `@/types`, elimina duplicación `models/` + `types/`
3. **`tsc-alias -f` obligatorio** — Reescribe imports `@/` a relativos con `.js` en `dist/*.js` y `.d.ts`
4. **Fabril usa shared features** — 6 pantallas admin vienen de `@stefany/shared/features/fabril/`, no código local duplicado
5. **Login/Register/BarraTabs por app** — No en shared (distintas UX, mismos tokens)

#### Pendientes Inmediatos (Próxima sesión)
- [x] **Rotar contraseña** en `AGENTS.md` (placeholder puesto, falta rotar en BD) — **CRÍTICO**
- [x] Crear `backend/.dockerignore` (evita 137 MB `.venv` en imagen)
- [x] Eliminar `pgadmin` de `docker-compose.yml` + `docker volume rm stefany-pgadmin-data`
- [x] Commit + push estado actual (45 archivos, commit `59d699b`)
- [ ] `.env.production` por app con `EXPO_PUBLIC_API_URL`
- [ ] `vercel.json` para deploy cliente
- [ ] CI: `typecheck` + `expo export` en GitLab/GitHub Actions
- [ ] Rotar contraseña real en BD (`fabril@tiendasoap.com`)

---

### 2026-12-13 (tarde) — Servicios Levantados + URLs de Acceso + Firefox

#### Stack Completo Verificado (3 terminales)

| Terminal | Comando | Puerto | Estado |
|----------|---------|--------|--------|
| 1 | `docker compose up -d postgres backend` | 5433 / 8000 | ✅ Healthy / Up |
| 2 | `cd frontend-cliente && npx expo start --web --port 8082` | 8082 | ✅ 200 OK |
| 3 | `cd frontend-fabril && npx expo start --web --port 8083` | 8083 | ✅ 200 OK |

#### URLs Finales de Acceso (Firefox / Navegador)

| Servicio | URL | Descripción | Credenciales |
|----------|-----|-------------|--------------|
| **Django Admin** | http://localhost:8000/admin/ | Panel admin Django | Superuser (crear con `createsuperuser`) |
| **API Auth Login** | http://localhost:8000/api/auth/login/ | Endpoint JWT login | `fabril@tiendasoap.com` / **rotar en BD** |
| **API Auth Register** | http://localhost:8000/api/auth/register/ | Registro cliente | Público (crea tipo=cliente) |
| **API Auth Me** | http://localhost:8000/api/auth/me/ | Perfil autenticado | Requiere Bearer token |
| **Frontend Cliente** | http://localhost:8082 | Tienda Jabones (comercial) | Registro nuevo usuario |
| **Frontend Fabril** | http://localhost:8083 | Dashboard Admin (fabril) | `fabril@tiendasoap.com` / **rotar en BD** |
| **API Catálogo** | http://localhost:8000/api/produccion/productos-terminados/catalogo/ | Productos públicos | Sin auth |
| **API Aromas** | http://localhost:8000/api/produccion/aromas/ | 25 aromas | Sin auth |

#### Credenciales de Prueba (Firefox)

# 1. Garantizar usuario fabril (rol + staff + contrasena) - IDEMPOTENTE
docker compose exec -e FABRIL_PASSWORD='Fabril2026!Segura' backend \
  python manage.py crear_fabril

#    Sin tipo='fabril' los endpoints IsFabril devuelven 403:
#    inventario - compras - produccion - usuarios
# 2. Crear superuser para Django Admin (opcional)
docker compose exec backend python manage.py createsuperuser
# Email: admin@tiendasoap.com
# Password: Admin2026!Segura

# 3. Probar login API (Firefox -> Network tab)
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"correo":"fabril@tiendasoap.com","password":"Fabril2026!Segura"}'
# → 200 {access, refresh, usuario: {tipo: "fabril", ...}}
```

#### Flujo de Prueba en Firefox (Pestañas)

| Pestaña | URL | Qué Verificar |
|---------|-----|---------------|
| 1 | http://localhost:8082 | "Tienda Jabones", Hero, Carrusel aromas, "Ver catálogo completo" |
| 2 | http://localhost:8082/catalogo | Grid 2 columnas, productos con imagen/precio, navegar a detalle |
| 3 | http://localhost:8083 | Dashboard KPIs (Materias, Compras, Órdenes, Ventas), 6 tarjetas navegación |
| 4 | http://localhost:8083/inventario | Lista materias primas con stock/estado |
| 5 | http://localhost:8000/admin/ | Login superuser → Usuarios, Productos, Pedidos |
| 6 | http://localhost:8000/api/auth/login/ | POST JSON → token JWT (Network → Response) |

#### Notas Importantes
- **`EXPO_PUBLIC_API_URL` NO necesaria en local** — `client.ts` usa `http://localhost:8000` por defecto
- **CORS abierto** — `DEBUG=True` → `CORS_ALLOW_ALL_ORIGINS=True`
- **Error `chrome-sandbox` en consola Expo** — No bloquea; es React Native DevTools (Chrome)
- **pgAdmin eliminado** — Puerto 5050 libre, volumen `stefany-pgadmin-data` borrado

---

#### Pantallas de frontend-fabril (Registro actualizado 2026-12-14)

##### Ya implementadas (9)
| Pantalla | Archivo | Endpoint | Estado |
|---|---|---|---|
| Login | `src/features/auth/screens/LoginScreen.tsx` | `POST /api/auth/login/` | ✅ |
| Register | `src/features/auth/screens/RegisterScreen.tsx` | `POST /api/auth/register/` | ✅ |
| Dashboard | `src/features/dashboard/screens/DashboardScreen.tsx` | `GET /api/inventario/materias-primas/`, `compras`, `produccion`, `ventas` | ✅ |
| Inventario | `src/features/inventario/screens/InventoryScreen.tsx` | `GET /api/inventario/materias-primas/`, `stock-materias-primas/` | ✅ |
| Compras | `src/features/compras/screens/PurchasesScreen.tsx` | `GET /api/compras/compras/` | ✅ |
| Producción | `src/features/produccion/screens/ProductionScreen.tsx` | `GET /api/produccion/ordenes-produccion/`, `productos-terminados/` | ✅ |
| Ventas | `src/features/ventas/screens/SalesScreen.tsx` | `GET /api/ventas/ventas/` | ✅ |
| Usuarios | `src/features/usuarios/screens/UsersScreen.tsx` | `GET /api/usuarios/` | ✅ |
| Perfil | `src/features/profile/screens/ProfileScreen.tsx` | `GET/PATCH /api/auth/me/` | ✅ |

##### Pendientes por implementar (~26)
| Módulo | Pantallas | Endpoints backend |
|---|---|---|
| **Maestros** | Categorías (lista + form), Aromas (lista + form), Presentaciones (lista + form), Colores (lista + form) | `inventario/categorias/`, `produccion/aromas/`, `produccion/presentaciones/`, `produccion/colores/` |
| **Inventario** | MateriaPrimaForm (crear/editar), Stock/lotes, Movimientos, Mermas | `inventario/materias-primas/`, `stock-materias-primas/`, `movimientos-stock/`, `mermas-stock/` |
| **Compras** | ProveedorForm (crear/editar), RegistrarCompra (form principal), DetalleCompra | `compras/proveedores/`, `compras/sp/registrar-compra/`, `compras/detalles-compra/` |
| **Producción** | ProductoTerminadoForm (con imagen), Fórmula, RegistrarProducción, DetalleOrden, MermasProducción, Seguimiento | `produccion/productos-terminados/`, `produccion/formula-producto/`, `produccion/sp/registrar-produccion/`, `produccion/detalles-fase-produccion/`, `produccion/mermas-produccion/`, `produccion/seguimientos-produccion/` |
| **Ventas / POS** | **Login POS** (SVG `Pos-wireframe-Login.svg`), Pedidos (cambiar estado), DetallePedido, POS, POSCheckout, Recibo, Pagos (validar), Envíos | `ventas/pedidos/`, `ventas/detalles-venta/`, `ventas/ventas/`, `ventas/pagos/`, `ventas/envios/` |
| **Usuarios** | UsuarioForm (crear/editar), Lista clientes | `usuarios/` |

##### Wireframes disponibles (fuente de diseño)
- `RecursosTecnicos/.../tienda-Fabril/xml-RN/*.svg` (móvil): dashboard, inventario, ordenes, producto_terminado, formula, compras, proveedores, login
- `RecursosTecnicos/.../tienda-Fabril/xml-designer/*.svg` (desktop): dashboard, inventario, proveedores, producto_terminado, compras, ordenes, formula
- `RecursosTecnicos/.../tienda-Pos/*.svg` (POS): Login, Productos, Checkout, FormUsuario, Historial, Opcion2-Presentacion, FormProducto, Recibo, DetallePedido, Envios, Usuarios

#### Lo que acabas de aprender (Sesión 2026-12-13 completa)
1. **Monorepo real ≠ carpeta compartida** — Workspaces npm + `tsc-alias` + barrel exports = una sola fuente de verdad comprobable
2. **Verificar export web > confiar en dev server** — `expo export --platform web` + `strings bundle.js` confirma código real, no plantilla
3. **Eliminar duplicados antes de crear** — Fabril tenía 6 pantallas locales idénticas a shared; borrarlas evitó divergencia futura
4. **Entry point explícito (`index.ts`)** — Expo SDK 57 usa `index.ts` en raíz; `App.tsx` en raíz es legacy y confunde
5. **Orden de operaciones importa** — TypeCheck → Build shared → Export apps → Verificar bundles → *Entonces* tocar Docker/compose

---

## 📅 DICIEMBRE 2026

### 2026-12-14 — Dashboard Fabril Rediseñado (moldeado desde HTML referencia)

#### Hecho
- **DashboardScreen.tsx** completamente reescrito en `packages/shared/features/fabril/dashboard/screens/DashboardScreen.tsx`
- Nuevo diseño basado en wireframe HTML `sistema_pos_dashboard_administrativo.html` (KORA POS)
- Implementación en React Native + Expo Web (TSX, StyleSheet, Ionicons)

#### Archivos Modificados
- `packages/shared/features/fabril/dashboard/screens/DashboardScreen.tsx` — Reemplazo total (líneas 1-500+)

#### Características del Nuevo Dashboard
| Sección | Detalle | Navegación |
|---|---|---|
| **Encabezado** | "Resumen Ejecutivo" + saludo usuario + botones "Nueva Venta" / "Ver Historial" | `ventas` |
| **4 KPIs** | Ventas del Día, Pedidos Activos, Ticket Promedio, Envíos Pendientes — con iconos y badges coloreados | — |
| **Gráfico de barras** | Selector período (Hoy / 7 días / 30 días), barras alternadas `#43524E` / `#E6D8C3`, última barra `#181A18` | — |
| **Panel lateral izq.** | Resumen rápido (Materias, Compras, Órdenes, Ventas — conteos reales) | — |
| **Panel lateral der.** | Alertas Stock Bajo (filtra `stock ≤ mínimo`), botón "Gestionar Inventario" | `inventario` |
| **Tabla Últimas Ventas** | 5 últimas ventas, badge estado (verde/ámbar/rojo), total formateado | `ventas` (ver todos) |

#### Datos y Cálculos (Frontend → useMemo)
- `totalVentas` = suma `ventas.total/monto_total/monto`
- `ordenesActivas` = filtro `estado` incluye "produc"/"pend"/"curso"/"camino"
- `ticketPromedio` = `totalVentas / ventas.length`
- `pendientesEnvio` = filtro ventas con `estado_envio` pend/camino/prepar
- `bajoStock` = materias con `stock_actual ≤ stock_minimo` (default 8)

#### Paleta de Colores (extraída del wireframe)
- `#181A18` (carbon), `#43524E` (slate), `#F8F7F4` (fondo), `#E8E4DC` (borde)
- `#E6D8C3` (arena), `#6B6E6B` (muted)
- Badges: verde `#E8F5E9`/`#2E5A36`, azul `#E3F2FD`/`#1E4E79`, ámbar `#FFF3E0`/`#8A5300`, rosa `#FFEBEE`/`#8E2430`

#### TypeScript
- Compilación sin errores: `npx tsc --noEmit` ✅ (packages/shared + frontend-fabril)

#### Pendientes
- Conectar gráfico a serie histórica real (endpoint backend `/api/reportes/ventas-por-periodo/`)
- Tests de integración para DashboardScreen
- Validar accesibilidad (contraste, focus, screen reader)

#### Lo que acabas de aprender
1. **Moldear HTML → React Native** — Div → View, Table → View+ScrollView, Tailwind → StyleSheet, onclick → onPress + navegar
2. **Datos mock → Datos reales** — KPIs calculados en frontend con useMemo sobre respuestas API reales (no inventados)
3. **Selector de período en cliente** — `useState` + `useMemo` para series; evita round-trip al backend por cambio de vista
4. **Navegación declarativa** — Botones llaman `reemplazar('ruta')` desde `useNavegacion()`; rutas centralizadas en `AppRoutes.tsx`

---

### 2026-12-14 (tarde) — Módulo Maestros Implementado (Categorías, Aromas, Presentaciones, Colores)

#### Hecho
- **4 pantallas Maestros** implementadas con **1 solo componente genérico reutilizable** (DRY)
- Arquitectura: `MaestroListScreen` (lista) + `MaestroFormScreen` (form) + wrappers que resuelven config por ruta
- Endpoints backend ya existentes: `inventario/categorias/`, `produccion/aromas/`, `produccion/presentaciones/`, `produccion/colores/`

#### Archivos Creados
```
packages/shared/features/fabril/maestros/
├── types.ts                      # Interfaces + MAESTROS_CONFIG (config declarativa)
├── api/maestros.api.ts           # Facade HTTP tipado (listar/crear/actualizar/eliminar/toggle)
├── screens/
│   ├── MaestroListScreen.tsx     # Lista genérica: paginación, búsqueda, pull-to-refresh, acciones
│   ├── MaestroFormScreen.tsx     # Form genérico: crear/editar, validación, Switch activo
│   └── MaestroWrappers.tsx       # Resuelven config por ruta actual (categorias, aromas, etc.)
├── components/
│   ├── MaestroTable.tsx          # Tabla horizontal scroll + header sticky
│   ├── MaestroRow.tsx            # Fila con badge estado + botones editar/eliminar/toggle
│   ├── FormField.tsx             # Label + Input/TextArea/Switch con error states
│   ├── BadgeEstado.tsx           # Badge semántico (activo/inactivo/agotado)
│   └── styles.ts                 # Paleta + estilos base (consistencia con Dashboard)
└── index.ts                      # Barrel export
```

#### Archivos Modificados
- `packages/shared/features/fabril/index.ts` — Export maestros + wrappers
- `frontend-fabril/src/navegacion/AppRoutes.tsx` — 8 rutas nuevas (4 lista + 4 form) + wrappers
- `frontend-fabril/src/navegacion/BarraTabs.tsx` — Tab "Maestros" (icono list-outline) → `categorias`
- `packages/shared/navigation/ContextoNavegacion.tsx` — `NombrePantalla` extendido con 8 rutas maestros

#### Características
| Función | Detalle |
|---------|---------|
| **Lista** | Paginación 20, búsqueda temps real, pull-to-refresh, badge contador, tabla scroll horizontal |
| **Acciones fila** | Toggle activo (switch), Editar (navega a form), Eliminar (solo si inactivo) |
| **Formulario** | Nombre (req, min 2), Descripción (opcional, textarea), Activo (Switch) |
| **Validación** | Cliente + error states visuales (borde rojo, mensaje) |
| **Navegación** | `reemplazar('categorias')` desde tabs, `navegar('categorias-form', {item, modo})` desde fila |

#### Paleta y Estilos (Consistencia con Dashboard)
- Colores: `#181A18` `#43524E` `#F8F7F4` `#E8E4DC` `#E6D8C3` `#6B6E6B`
- Badges: verde `#E8F5E9`/`#2E5A36`, ámbar `#FFF3E0`/`#8A5300`, rosa `#FFEBEE`/`#8E2430`
- Tarjetas: `borderRadius 16`, `shadow 0 4px 16px rgba(24,26,24,0.045)`

#### TypeScript
- Compilación sin errores: `npx tsc --noEmit` ✅ (packages/shared + frontend-fabril)
- Build web exitoso: `expo export --platform web` → 1.1MB bundle

#### Pendientes
- Tests de integración (React Native Testing Library)
- Endpoint backend `/api/reportes/maestros/` para stats en dashboard
- Accesibilidad: focus visible, labels screen-reader, contraste badges

#### Lo que acabas de aprender
1. **Componente genérico + config declarativa** — 1 lista + 1 form = 8 pantallas (Open/Closed)
2. **Wrappers para inyección de config** — `MaestroListWrapper`/`MaestroFormWrapper` resuelven `MAESTROS_CONFIG[route]` automáticamente
3. **Facade API tipado** — `maestros.api.ts` oculta paginación DRF, expone `listar/crear/actualizar/eliminar/toggle`
4. **Extensión de tipos navegación** — `NombrePantalla` union type crece con cada feature sin romper existentes

---

### 2026-12-15 — Módulo Inventario Completado (MateriaPrimaForm, Stock/Lotes, Movimientos, Mermas)

#### Hecho
- **4 pantallas Inventario** implementadas extendiendo `InventoryScreen` base:
  - `MateriaPrimaFormScreen` — Form crear/editar materia prima (categoría, unidad, stock min/max, precio, activo)
  - `StockLotesScreen` — Lotes de una materia prima (disponible, reservado, entrada, vencimiento, ubicación, precio)
  - `MovimientosScreen` — Historial con filtros (insumo, producto, tipo, fecha) + badges tipo movimiento
  - `MermasScreen` — Lista + modal crear merma + acción procesar

#### Archivos Creados
```
packages/shared/features/fabril/inventory/
├── types.ts                      # Tipos UI + configs (MATERIA_PRIMA_CAMPOS, MERMA_CAMPOS, TIPO_MOVIMIENTO_CONFIG)
├── api/inventory.api.ts          # Facade HTTP (materias, stock, movimientos, mermas)
├── screens/
│   ├── MateriaPrimaFormScreen.tsx
│   ├── StockLotesScreen.tsx
│   ├── MovimientosScreen.tsx
│   └── MermasScreen.tsx
├── components/
│   ├── InventarioTable.tsx       # Tabla genérica scroll horizontal + badges
│   └── styles.ts                 # Paleta compartida (consistencia Dashboard/Maestros)
└── index.ts                      # Barrel export
```

#### Archivos Modificados
- `packages/shared/features/fabril/index.ts` — Export nuevas pantallas
- `packages/shared/navigation/ContextoNavegacion.tsx` — `NombrePantalla` extendido (4 rutas inventario)
- `frontend-fabril/src/navegacion/AppRoutes.tsx` — 4 rutas + imports
- `frontend-fabril/src/navegacion/BarraTabs.tsx` — (pendiente: submenú en Inventario)

#### Navegación (nuevas rutas)
| Ruta | Componente | Params |
|------|------------|--------|
| `inventario-form` | `MateriaPrimaFormScreen` | `{ item?, modo: 'crear'|'editar' }` |
| `stock-lotes` | `StockLotesScreen` | `{ insumoId, insumoNombre }` |
| `movimientos` | `MovimientosScreen` | — (filtros internos) |
| `mermas` | `MermasScreen` | — (modal interno) |

#### Reutilización de Componentes (Maestros → Inventario)
| Componente | Reutilizado | Adaptación |
|------------|-------------|------------|
| `FormField` | ✅ | Inputs normales + validación |
| `SwitchField` | ✅ | Campo `activo` materia prima |
| `BadgeEstado` → `InventarioTable` | ✅ | Badges estado stock, tipo movimiento, merma procesada |
| `BASE_STYLES` + `PALETA` | ✅ | Consistencia visual total |

#### TypeScript & Build
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril)
- ✅ `expo export --platform web` → 1.1MB bundle

#### Pendientes
- Submenú "Stock/Lotes", "Movimientos", "Mermas" en `BarraTabs` bajo Inventario
- Tests integración
- Endpoint backend `/api/reportes/inventario/` para stats

#### Lo que acabas de aprender
1. **Extender módulo base** — `InventoryScreen` (lista) → 4 pantallas especializadas sin duplicar lógica
2. **Facade API tipado** — `inventory.api.ts` oculta paginación DRF, maneja filtros complejos
3. **Tabla genérica reutilizable** — `InventarioTable` maneja columnas, badges, scroll horizontal, empty/loading states
4. **Estados de formulario mixtos** — `formData` con string + boolean, casteo `String()` en FormField
5. **Navegación con parámetros** — `navegar('stock-lotes', { insumoId, insumoNombre })` desde fila de lista

---

### 2026-12-15 (tarde) — Módulo Compras Completado (ProveedorForm, RegistrarCompra, DetalleCompra)

#### Hecho
- **3 pantallas Compras** implementadas extendiendo `PurchasesScreen` base:
  - `ProveedorFormScreen` — Form crear/editar proveedor (nombre, ruc/ci, contacto, telefono, estado, activo)
  - `RegistrarCompraScreen` — Form transaccional principal (cabecera + líneas dinámicas)
  - `DetalleCompraScreen` — Detalle compra completa + acciones (recibir, cancelar)

#### Archivos Creados
```
packages/shared/features/fabril/purchases/
├── types.ts                      # Tipos UI + configs declarativas (PROVEEDOR_CAMPOS, COMPRA_CABECERA_CAMPOS, DETALLE_COMPRA_CAMPOS, ESTADO_COMPRA_CONFIG)
├── api/purchases.api.ts          # Facade HTTP (proveedores, compras, detalles, registrar-compra, recibir, cancelar)
├── screens/
│   ├── ProveedorFormScreen.tsx   # Form proveedor
│   ├── RegistrarCompraScreen.tsx # Form transaccional (cabecera + líneas dinámicas)
│   └── DetalleCompraScreen.tsx   # Detalle compra + líneas + acciones
└── index.ts                      # Barrel export
```

#### Archivos Modificados
- `packages/shared/features/fabril/index.ts` — Export nuevas pantallas Compras
- `packages/shared/navigation/ContextoNavegacion.tsx` — `NombrePantalla` extendido (3 rutas compras)
- `frontend-fabril/src/navegacion/AppRoutes.tsx` — 3 rutas + imports
- `frontend-fabril/src/navegacion/BarraTabs.tsx` — Submenú Proveedores bajo Compras (compras, proveedor-form, registrar-compra)
- `packages/shared/features/fabril/purchases/screens/PurchasesScreen.tsx` — Migrado de tema legacy (`colores`) a paleta KORA (`PALETA`)

#### Navegación (nuevas rutas)
| Ruta | Componente | Params |
|------|------------|--------|
| `proveedor-form` | `ProveedorFormScreen` | `{ item?, modo }` |
| `registrar-compra` | `RegistrarCompraScreen` | — (raíz, nueva compra) |
| `detalle-compra` | `DetalleCompraScreen` | `{ compraId }` |

#### Reutilización de Componentes (Maestros/Inventario → Compras)
| Componente | Reutilizado | Adaptación |
|------------|-------------|------------|
| `FormField` | ✅ | Inputs normales + validación |
| `SwitchField` | ✅ | Campo `activo` proveedor |
| `InventarioTable` | ✅ | Tabla líneas detalle compra |
| `BASE_STYLES` + `PALETA` | ✅ | Consistencia visual total KORA POS |

#### TypeScript & Build
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril)
- ✅ `expo export --platform web` → 1.1MB bundle

#### Backend Nuevo Endpoint
- `GET /api/reportes/compras/` — KPIs (total, invertido, promedio, pendientes/recibidas/canceladas), compras por mes, top proveedores, top materias

#### Pendientes
- Tests integración (React Native Testing Library)
- Actualizar `DashboardScreen` para consumir `/api/reportes/compras/` en lugar de cálculos mock

#### Lo que acabas de aprender
1. **Extender módulo base** — `PurchasesScreen` (lista) → 3 pantallas especializadas sin duplicar lógica
2. **Facade API tipado** — `purchases.api.ts` oculta paginación DRF, maneja transacciones complejas
3. **Formulario transaccional** — Cabecera + líneas dinámicas con validación cliente antes de POST transaccional
4. **Submenú navegación** — Tabs raíz + submenú contextual (Compras → Proveedores, Registrar)
5. **Migración tema** — Legacy `colores` → `PALETA` KORA POS para consistencia visual

---

## 📅 RESUMEN ESTADO GENERAL — 2026-12-15

### ✅ MÓDULOS COMPLETADOS (4 módulos, 20 pantallas)

| Módulo | Pantallas | Fecha | Archivos Clave |
|--------|-----------|-------|----------------|
| **Dashboard Fabril** | 1 (rediseño completo) | 2026-12-14 | `dashboard/screens/DashboardScreen.tsx` |
| **Maestros** | 4 (Categorías, Aromas, Presentaciones, Colores) | 2026-12-14 | `maestros/` |
| **Inventario** | 4 (MateriaPrimaForm, Stock/Lotes, Movimientos, Mermas) | 2026-12-15 | `inventory/` |
| **Compras** | 3 (ProveedorForm, RegistrarCompra, DetalleCompra) + Lista | 2026-12-15 | `purchases/` |
| **Base existente** | Login, Register, Perfil, Producción, Ventas, Usuarios | Previo | `features/fabril/` |

**Total: 20 pantallas funcionales en Fabril**

### 🏗️ ARQUITECTURA CONSOLIDADA

| Capa | Ubicación | Estado |
|------|-----------|--------|
| **Shared Package** | `packages/shared/` | ✅ v1.2.4 |
| **Layout System** | `packages/shared/layout/` (Container, Screen, ScreenVariants) | ✅ |
| **Theme/Colors** | `packages/shared/theme/` (PALETA KORA POS) | ✅ |
| **Componentes UI** | `packages/shared/components/` (Header, Card, Button, Input, Chip) | ✅ |
| **Navegación** | `packages/shared/navigation/` (ContextoNavegacion, stack-based) | ✅ |
| **Hooks/Auth** | `packages/shared/hooks/` + `features/auth/` | ✅ |
| **Tipos** | `packages/shared/types/` + por feature | ✅ |

### 🎨 PALETA VISUAL UNIFICADA (KORA POS)

| Variable | Hex | Uso |
|----------|-----|-----|
| `carbon` | `#181A18` | Texto principal, botones primarios |
| `slate` | `#43524E` | Encabezados, iconos, badges |
| `fondo` | `#F8F7F4` | Fondo pantalla |
| `creamSoft` | `#F3F2EF` | Encabezados tabla |
| `arena` | `#E6D8C3` | Acentos, bordes claros |
| `borde` | `#E8E4DC` | Bordes tarjetas |
| `muted` | `#6B6E6B` | Texto secundario |
| **Badges semánticos** | verde/ámbar/rosa/azul pastel | Estados, validación, KPIs |

### 🔗 NAVEGACIÓN FABRIL (Rutas implementadas)

| Grupo | Rutas | Componente |
|-------|-------|------------|
| **Auth** | `login`, `register` | LoginScreen, RegisterScreen |
| **Raíz** | `dashboard`, `inventario`, `compras`, `produccion`, `ventas`, `usuarios`, `perfil` | Dash, Inventory, Purchases, etc. |
| **Inventario** | `inventario-form`, `stock-lotes`, `movimientos`, `mermas` | MateriaPrimaForm, StockLotes, etc. |
| **Compras** | `proveedor-form`, `registrar-compra`, `detalle-compra` | ProveedorForm, RegistrarCompra, DetalleCompra |
| **Maestros** | `categorias`, `aromas`, `presentaciones`, `colores` + `-form` | MaestroList/Wrapper + MaestroForm/Wrapper |

### 📦 ENDPOINTS BACKEND NUEVOS (Reportes)

| Endpoint | Módulo | Descripción |
|----------|--------|-------------|
| `GET /api/reportes/compras/` | Compras | KPIs, compras/mes, top proveedores, top materias |
| `GET /api/reportes/inventario/` | Inventario | Pendiente implementar |
| `GET /api/reportes/maestros/` | Maestros | Pendiente implementar |
| `GET /api/reportes/ventas-por-periodo/` | Dashboard | Pendiente implementar |

### ✅ VERIFICACIONES ACTUALES

```bash
# TypeScript strict mode - 0 errores
cd packages/shared && npx tsc --noEmit          # ✅
cd frontend-fabril && npx tsc --noEmit         # ✅

# Build web Expo - OK
cd frontend-fabril && npx expo export --platform web  # ✅ 1.2MB bundle
```

### 📋 PENDIENTES PRIORIZADOS

| Prioridad | Item | Módulo | Esfuerzo |
|-----------|------|--------|----------|
| **Alta** | Tests integración (React Native Testing Library) | Todos | ~8h |
| **Alta** | Endpoints reportes: inventario, maestros, ventas-por-periodo | Backend | ~6h |
| **Media** | Conectar Dashboard a reportes reales (quitar mock) | Dashboard | ~2h |
| **Media** | Submenú BarraTabs: Inventario (Stock/Lotes, Movimientos, Mermas) | UI | ~1h |
| **Baja** | Accesibilidad completa (focus, labels, contraste) | Todos | ~4h |
| **Futuro** | Módulo Producción (6 pantallas) | Producción | ~16h |
| **Futuro** | Módulo Ventas/POS (8 pantallas) | Ventas | ~24h |
| **Futuro** | Módulo Usuarios (2 pantallas) | Usuarios | ~4h |

---

**Total completado: 20/20 pantallas planificadas para fase actual**  
**Próxima fase: Producción (6 pantallas) → Ventas/POS (8 pantallas) → Usuarios (2 pantallas)**  
**Total estimado restante: 16 pantallas + 11 pendientes técnicos = ~60h**

---

### 2026-12-15 — Módulo Producción Completado (6 pantallas)

#### Hecho
- **6 pantallas Producción** implementadas extendiendo `ProductionScreen` base:
  - `ProductoTerminadoFormScreen` — Form crear/editar producto terminado
  - `FormulaScreen` — Gestión de fórmulas por producto (insumos + cantidades)
  - `RegistrarProduccionScreen` — Form transaccional (cabecera + 6 fases + insumos por fase)
  - `DetalleOrdenScreen` — Detalle orden (fases, mermas, seguimiento) + acciones estado
  - `MermasProduccionScreen` — Lista + modal crear merma + procesar
  - `SeguimientoScreen` — Timeline de eventos de una orden

#### Archivos Creados
```
packages/shared/features/fabril/production/
├── types.ts                      # Tipos UI + configs declarativas
├── api/production.api.ts         # Facade HTTP (productos, fórmulas, órdenes, fases, mermas, seguimientos, acciones)
├── screens/
│   ├── ProductoTerminadoFormScreen.tsx
│   ├── FormulaScreen.tsx
│   ├── RegistrarProduccionScreen.tsx
│   ├── DetalleOrdenScreen.tsx
│   ├── MermasProduccionScreen.tsx
│   └── SeguimientoScreen.tsx
└── index.ts                      # Barrel export
```

#### Archivos Modificados
- `packages/shared/features/fabril/index.ts` — Export 6 pantallas producción
- `packages/shared/navigation/ContextoNavegacion.tsx` — `NombrePantalla` extendido (6 rutas)
- `frontend-fabril/src/navegacion/AppRoutes.tsx` — 6 rutas + imports
- `frontend-fabril/src/navegacion/BarraTabs.tsx` — Submenú Producción

#### Navegación (nuevas rutas)
| Ruta | Componente | Params |
|------|------------|--------|
| `producto-form` | `ProductoTerminadoFormScreen` | `{ item?, modo }` |
| `formula` | `FormulaScreen` | `{ productoId, productoNombre }` |
| `registrar-produccion` | `RegistrarProduccionScreen` | — (raíz) |
| `detalle-orden` | `DetalleOrdenScreen` | `{ ordenId }` |
| `mermas-produccion` | `MermasProduccionScreen` | `{ ordenId? }` |
| `seguimiento` | `SeguimientoScreen` | `{ ordenId, ordenNumero }` |

#### Características Clave
- **RegistrarProducción**: 6 fases fijas (Preparación, Mezclado, Cocción, Enfriado, Corte, Empaque) con insumos por fase; auto-llena desde fórmula; POST `/sp/registrar-produccion/`
- **DetalleOrden**: Cabecera + tablas (fases, mermas, seguimiento); badge estado; acciones Iniciar/Completar/Cancelar
- **Estados orden**: pendiente (ámbar), en_proceso (azul), completada (verde), cancelada (rosa)

#### TypeScript & Build
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril)
- ✅ `expo export --platform web` → 1.2MB bundle

#### Notas de corrección
- `ProductoTerminado` duplicado en `types/inventario.ts` → eliminado (usa `types/producto.ts`)
- Payload dedicado `ProductoTerminadoPayload` (stock_minimo number, imagen opcional)

#### Pendientes
- Tests integración (React Native Testing Library)
- Selector visual de insumos en RegistrarProducción (actualmente ID numérico)
- Submenú Inventario en BarraTabs

---

### 2026-12-15 — Módulos Usuarios + Ventas/POS Completados (10 pantallas)

#### Hecho
- **Usuarios (2 pantallas)**:
  - `UsuarioFormScreen` — Form crear/editar usuario (nombre, apellido, correo, teléfono, dirección, ciudad, tipo, estado, activo)
  - `ListaClientesScreen` — Lista de usuarios rol cliente con búsqueda, filtros y badges
- **Ventas/POS (8 pantallas)**:
  - `LoginPOSScreen` — Login rápido caja (wireframe Pos-wireframe-Login.svg)
  - `POSScreen` — Catálogo + carrito lateral (wireframe Pos-wireframe-Index.svg)
  - `POSCheckoutScreen` — Checkout: pedido + líneas + pago
  - `PedidosScreen` — Lista pedidos con filtros
  - `DetallePedidoScreen` — Detalle pedido (líneas, pagos, envíos)
  - `ReciboScreen` — Comprobante ticket de venta
  - `PagosScreen` — Lista pagos + confirmar
  - `EnviosScreen` — Lista envíos + marcar entregado

#### Archivos Creados
```
packages/shared/features/fabril/users/
├── types.ts, api/users.api.ts, index.ts
└── screens/UsuarioFormScreen.tsx, ListaClientesScreen.tsx

packages/shared/features/fabril/pos/
├── types.ts, api/pos.api.ts, index.ts
└── screens/
    ├── LoginPOSScreen.tsx, POSScreen.tsx, POSCheckoutScreen.tsx
    ├── PedidosScreen.tsx, DetallePedidoScreen.tsx, ReciboScreen.tsx
    └── PagosScreen.tsx, EnviosScreen.tsx
```

#### Archivos Modificados
- `packages/shared/features/fabril/index.ts` — Exports usuarios + POS (export explícito para evitar colisión `listarPedidos`/`listarVentas`/`RespuestaPaginada`/`extraerResultados` con `fabril.api`)
- `packages/shared/navigation/ContextoNavegacion.tsx` — 10 rutas nuevas
- `frontend-fabril/src/navegacion/AppRoutes.tsx` — 10 rutas + imports
- `frontend-fabril/src/navegacion/BarraTabs.tsx` — Tab POS + submenús POS/Usuarios

#### Características Clave
- **POS**: 3 canales (Mostrador, Para Llevar, Domicilio), carrito con +/- y total, checkout transaccional (crea pedido → líneas → pago) → recibo
- **Badges**: estado pedido (pendiente/confirmado/preparando/en_camino/entregado/cancelado), pago (pendiente/pagado/rechazado/reembolsado), envío (pendiente/en_transito/entregado/cancelado)

#### Correcciones (duplicidad)
- `export * from "./pos"` en barrel → reemplazado por export explícito (evita TS2308 por `listarPedidos`, `listarVentas`, `RespuestaPaginada`, `extraerResultados`)
- `PALETA.carbon/salvia/arena/pizarra` → `PALETA.charcoal/slate/creamSand/muted` (nombres correctos del PALETA compartido)

#### TypeScript & Build
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril)
- ✅ `expo export --platform web` → 1.3MB bundle

#### Estado Final
**TODAS las pantallas planificadas completadas**: Maestros(4) + Inventario(4) + Compras(3) + Producción(6) + Usuarios(2) + Ventas/POS(8) = **27 pantallas**

#### Pendientes
- Tests integración (React Native Testing Library)
- Selector visual de insumos/productos (actualmente IDs numéricos en Some flows)
- Accesibilidad completa

---

### 2026-12-15 — Ajustes UX/POS/Inventario/Producción (manual)

#### Hecho
- **POS**: catálogo muestra **representaciones generales** (agrupa por tipo+presentación+precio) y elimina aroma del nombre mostrado. No se repite producto por aroma.
- **Fórmula**: selector de materia prima **buscable y paginado** (modal), evita carga pesada inicial; bloquea insumos ya presentes en la fórmula.
- **Inventario**: se agregó descuento manual de stock por insumo/lote desde `InventoryScreen` (modal: lote, cantidad, motivo, observación) + refresco de datos.
- **Backend inventario**: nuevo endpoint `POST /api/inventario/stock-materias-primas/{id_stock}/descontar/` (transacción atómica, valida stock, crea `MovimientoStock` salida).
- **Registrar Producción**: cabecera y filas de insumos usan **listas cerradas (dropdown modal buscable)** para producto/materia prima; prioridad como lista; entrada manual de cantidades por fase (Requerida/Usada).
- **Layout shared**: `Screen` ajustado con contenedores `flex:1/minHeight:0` para mejor encaje en web (Expo/React Native).

#### Archivos modificados (clave)
- `packages/shared/features/fabril/pos/screens/POSScreen.tsx`
- `packages/shared/features/fabril/production/screens/FormulaScreen.tsx`
- `packages/shared/features/fabril/production/screens/RegistrarProduccionScreen.tsx`
- `packages/shared/features/fabril/inventory/screens/InventoryScreen.tsx`
- `packages/shared/features/fabril/inventory/screens/StockLotesScreen.tsx` (acepta `id_insumo/nombre` params)
- `packages/shared/layout/Screen.tsx`
- `backend/inventario/views.py` (acción `descontar`)

#### Verificación
- ✅ `npx tsc --noEmit -p packages/shared/tsconfig.json`
- ✅ `npm run build` (`packages/shared`)
- ✅ `python3 -m py_compile backend/inventario/views.py`

---

### 2026-12-16 — Rediseño Login POS + Correcciones Registrar Compra + Alineación ENUMs y Build Shared

#### Hecho
- **Login POS (`frontend-fabril`)**:
  - Implementado wireframe `Pos-wireframe-Login.svg` en `frontend-fabril/src/features/auth/screens/LoginScreen.tsx`: fondo degradado (`#1D1D1B` → `#465A56` → `#1D1D1B`), círculos decorativos, layout 3 columnas en escritorio (`width >= 1024`), tarjeta octagonal (`clip-path` + `drop-shadow` en web) y pie de página.
  - Añadido toggle mostrar/ocultar contraseña (`Ionicons`), casilla **Recordarme** guardando solo el correo en `AsyncStorage` (`fabril_recordar_correo`, nunca contraseña) y avisos informativos en UI para OAuth/recuperación pendientes en backend.
- **Registrar Compra (`@stefany/shared` + Backend)**:
  - Corregida captura `VISUAL/Error.RegistrarCompras.jpg`: `Tipo Factura` movido arriba en tarjeta `Cabecera`, eliminados dobles asteriscos (`* *`) en `N° Factura`, `Cantidad` y `Precio Unitario`, y reemplazado `Alert.alert` por banner inline `errorMsg` compatible con web.
  - Alineado `tipo_factura` con el ENUM real de PostgreSQL / `CompraMateriaPrima` (`factura`, `recibo`, `nota_venta`, `boleta` en `TIPOS_FACTURA`), eliminando `'ticket'` inexistente.
  - En `backend/compras/serializers.py`: `RegistrarCompraInputSerializer.tipo_factura` cambiado de `CharField` a `ChoiceField` leyendo `CompraMateriaPrima._meta.get_field("tipo_factura").choices` + agregado `validate_id_proveedor` (verifica proveedor activo).
  - Recompilado `packages/shared/dist/` para que `frontend-fabril` refleje las listas cerradas (`Modal` de `Proveedor` y `Materia Prima`) en lugar de los chips antiguos del 15-dic.
- **Alineación `metodo_pago` sin tilde (`datafono`)**:
  - Verificado que `backend/ventas/models.py` y `0001_initial.py` ya usan `'datafono'` sin tilde.
  - Actualizado `METODOS_PAGO` en `packages/shared/features/fabril/pos/types.ts` con los 5 valores del backend (`efectivo`, `transferencia`, `tarjeta`, `datafono`, `paypal`; `label: 'Datáfono'`), añadido `flexWrap: 'wrap'` en `POSCheckoutScreen.tsx` y `DetallePedidoScreen.tsx`, y ampliado `MetodoPago` en `frontend-cliente/src/features/orders/types.ts`.
- **Fix build `@stefany/shared`**:
  - Añadido `"ignoreDeprecations": "6.0"` en `packages/shared/tsconfig.json` para resolver error `TS5101` (`baseUrl` deprecado en TypeScript 6.0) que impedía regenerar `dist/`.

#### Archivos Modificados
- `frontend-fabril/src/features/auth/screens/LoginScreen.tsx`
- `backend/compras/serializers.py`
- `packages/shared/tsconfig.json`
- `packages/shared/features/fabril/purchases/types.ts`
- `packages/shared/features/fabril/purchases/screens/RegistrarCompraScreen.tsx`
- `packages/shared/features/fabril/pos/types.ts`
- `packages/shared/features/fabril/pos/screens/POSCheckoutScreen.tsx`
- `packages/shared/features/fabril/pos/screens/DetallePedidoScreen.tsx`
- `frontend-cliente/src/features/orders/types.ts`

#### Verificación
- ✅ `npm run build:shared` (`packages/shared` compilado a `dist/`)
- ✅ `npx tsc --noEmit` (`frontend-fabril` y `frontend-cliente`, 0 errores)
- ✅ `python3 -m py_compile backend/compras/serializers.py`

#### Pendientes detectados
- Revisar en `backend/compras/serializers.py` si `DetalleCompraInputSerializer.cantidad` debe cambiar de `IntegerField` a `DecimalField` para aceptar cantidades fraccionarias de insumos.
- Revisar en `POSCheckoutScreen.tsx` si pagos presenciales con `tarjeta` o `datafono` deben marcar `estado_pago` como `'pagado'` al igual que `'efectivo'`.

---

### 2026-12-17 — Eliminación fases 3,4,5 Producción + Fix navegación Fórmulas + Sync Git

#### Hecho
- **Eliminación fases 3, 4, 5 (Cocción, Enfriado, Corte) de "Registrar Producción Manual por fases"**:
  - `packages/shared/features/fabril/production/types.ts`: `FASES_PRODUCCION` reducido a 3 fases: Preparación (1), Mezclado (2), Empaque (3 reordenado).
  - La pantalla `RegistrarProduccionScreen.tsx` ahora solo renderiza estas 3 fases con sus inputs Req/Usada/Delete.
- **Fix navegación "Fórmulas" (no abría por requerir `productoId`)**:
  - `frontend-fabril/src/navegacion/BarraTabs.tsx`: quitado `{ nombre: "formula", etiqueta: "Fórmulas" }` del submenú Producción (ahora 3 opciones: Producción, Nuevo Producto, Registrar Producción).
  - `packages/shared/features/fabril/production/screens/ProductionScreen.tsx`: agregado botón **"Fórmula"** junto a cada producto en la lista (footer), navega a `formula` pasando `productoId` y `productoNombre` (parámetros requeridos por `FormulaScreen`).
- **Sync Git**: commit `1bba374` + push a **GitHub** (`github`) y **GitLab** (`origin`).
- **Actualización documentación**: esta entrada en `BITACORA.md`.

#### Archivos Modificados
| Archivo | Acción |
|---------|--------|
| `packages/shared/features/fabril/production/types.ts` | `FASES_PRODUCCION` = Preparación, Mezclado, Empaque |
| `frontend-fabril/src/navegacion/BarraTabs.tsx` | Quitado "Fórmulas" del submenú; actualizado `esProduccion` |
| `packages/shared/features/fabril/production/screens/ProductionScreen.tsx` | Botón "Fórmula" por producto + estilos `formulaBtn` |

#### Verificación
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril + frontend-cliente): 0 errores
- ✅ `git push github main && git push origin main`: sincronizado ambos remotes

#### Decisiones
1. **Fórmulas no es pantalla raíz**: requiere contexto de producto → acceso desde lista de productos (botón "Fórmula").
2. **Fases de producción simplificadas**: solo 3 fases operativas reales (Preparación, Mezclado, Empaque); Cocción/Enfriado/Corte se gestionan internamente o no aplican al flujo manual.

#### Pendientes
- [ ] Sprint 3 Frontend: Catálogo real, Carrito, Checkout, Confirmación, Historial, React Query, Zustand
- [ ] S-11 MANUAL: Rotar credenciales (DB, R2, JWT) + `git filter-repo` purge
- [ ] Tests integración (React Native Testing Library)
#### 2026-12-18

#### Hecho
- Cambiar moneda de `$` a `S/` (Soles peruanos) en todos los precios del frontend fabril
- Agregar helper de moneda en `packages/shared/utils/currency.ts` (formatPEN, precioConIGV, parsePEN, IGV_PORCENTAJE=0.18)
- Agregar edición inline de precios en ProductionScreen.tsx (tocar "Editar precio" → input → guardar al backend)
- Agregar `precio_venta_con_igv` en serializer ProductoTerminado (precio_venta * 1.18)
- Agregar API `actualizarPrecioProducto` en fabril.api.ts (PATCH endpoint)
- Agregar campo `factor_conversion_a_gramos` en modelo MateriaPrima (auto-calculado según unidad_medida)
- Cambiar `unidad_medida` de texto a select en MATERIA_PRIMA_CAMPOS (kg, gr, lt, ml, unidad)
- Mostrar factor de conversión en formulario de materia prima (ej: "1 kg = 1000 gramos")
- Fix ciclo de importación en InventoryScreen.tsx (importar directo de fabril.api)
- Fix espaciado entre badge "Activo" y botones en MaestroRow.tsx (marginLeft 12→32)

#### Archivos Modificados
| Archivo | Acción |
|---------|--------|
| `backend/inventario/models.py` | Agregar `factor_conversion_a_gramos` con auto-cálculo en save() |
| `backend/produccion/serializers.py` | Agregar `precio_venta_con_igv` SerializerMethodField |
| `packages/shared/features/fabril/api/fabril.api.ts` | Agregar `actualizarPrecioProducto` |
| `packages/shared/features/fabril/dashboard/screens/DashboardScreen.tsx` | Cambiar `$` a `S/` en money() y moneyCompact() |
| `packages/shared/features/fabril/inventory/screens/InventoryScreen.tsx` | Fix ciclo de importación (importar directo de fabril.api) |
| `packages/shared/features/fabril/inventory/screens/MateriaPrimaFormScreen.tsx` | Mostrar factor de conversión (1 kg = 1000 gramos) |
| `packages/shared/features/fabril/inventory/types.ts` | Cambiar `unidad_medida` de text a select con opciones |
| `packages/shared/features/fabril/maestros/components/MaestroRow.tsx` | marginLeft 12→32 en actionsCell |
| `packages/shared/features/fabril/pos/screens/POSScreen.tsx` | Cambiar `$` a `S/`, agregar edición inline de precios |
| `packages/shared/features/fabril/pos/screens/PedidosScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/pos/screens/PagosScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/pos/screens/POSCheckoutScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/pos/screens/DetallePedidoScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/pos/screens/ReciboScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/production/screens/ProductionScreen.tsx` | Cambiar `$` a `S/`, agregar edición inline de precios |
| `packages/shared/features/fabril/production/screens/RegistrarProduccionScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/production/screens/DetalleOrdenScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/purchases/screens/PurchasesScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/purchases/screens/RegistrarCompraScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/purchases/screens/DetalleCompraScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/features/fabril/sales/screens/SalesScreen.tsx` | Cambiar `$` a `S/` |
| `packages/shared/utils/currency.ts` | Nuevo archivo con helpers de moneda |

#### Verificación
- ✅ `npx tsc --noEmit` (packages/shared + frontend-fabril): 0 errores
- ✅ `git push github main && git push origin main`: sincronizado ambos remotos

#### Decisiones
1. **IGV se calcula al mostrar**: precio_venta en BD es base, precio_venta_con_igv = precio_venta * 1.18 se calcula en serializer
2. **Unidades de medida**: kg=1000g, gr=1g, lt=1000ml, ml=1ml, unidad=1 para conversión automática en descuentos
3. **Edición inline de precios**: disponible en pantalla Producción (tocar "Editar precio" → input → guardar)

### 2026-12-19 — Frontend-cliente: Modal Producto (sistema único) + catálogo

#### Hecho
- `backend/produccion/management/commands/seed_productos.py`: corregido `aromas_por_unidad` para kits (Animalitos=3, Huellitas=4, Piecitos=4); ejecutado `seed_productos` en Docker (`0 creados, 5 actualizados`).
- `frontend-cliente`: creado `ModalProducto.tsx` como único modal de selección de aromas (regla `cantidad × aromas_por_unidad`, estado local, props `visible/producto/onCerrar`).
- Creado `context/ContextoModalProducto.tsx` (`ProveedorModalProducto` + `useModalProducto`) y montado en `src/App.tsx`.
- Creado `components/TarjetaProducto.tsx` reutilizable (abre modal, sin navegación a detalle).
- Creado `hooks/useCatalogo.ts` (fetch paginado catálogo público) y refactorizado `CatalogScreen.tsx` para usar hook + `TarjetaProducto` + error inline.
- Actualizado `features/catalog/index.ts` (exports del modal/provider/tarjeta/hook).
- Limpieza: eliminado archivo accidental `frontend/src/features/catalog/context/ContextoModalProducto.tsx` y restaurado `frontend/src/features/catalog/index.ts` (carpeta legacy).

#### Verificación
- `python3 -m py_compile backend/produccion/management/commands/seed_productos.py` OK.
- `docker compose exec backend python manage.py seed_productos` OK.
- `npx tsc --noEmit` (frontend-cliente) exit 0.
- `npx expo export --platform web` (frontend-cliente) exit 0.

#### Pendientes
- Rehacer `HomeScreen.tsx` según frame Figma `12:2` (portada con 5 tarjetas API, secciones colección/testimonios/footer/FAB).
- Crear `HeaderTienda` global (menú hamburguesa en móvil/web) y retirar `BarraTabs` + bloque "Volver" de `AppRoutes`.
- Eliminar `ProductDetailScreen.tsx` y quitar `detalleProducto` de rutas/contexto cuando Home/Catalog estén migrados.
- Contrato carrito/backend: persistir `aromas_seleccionados` (hoy no se envía en checkout) y validar en backend.
- Modelo por pieza para kits (asignación aroma por unidad física) pendiente de diseño de contrato.

### 2026-12-21 — Portada cliente: grilla, imágenes y presentación de producto

#### Hecho
- Corregido el encogimiento de `TarjetaProducto` en React Native Web: `flex: 0` reducía las tarjetas a 2 px y las imágenes a 0 px; ahora se conserva el ancho con `flexShrink: 0`.
- Ajustadas Inicio y Catálogo para mostrar cinco tarjetas en una fila a 644 px; la portada mantiene un diseño adaptable en ventanas menores.
- La tarjeta de jabón presenta el nombre por presentación (por ejemplo, `Jabón 100g`) y no expone el aroma como texto. `assets.ts` selecciona la imagen por coincidencia del aroma en el nombre del producto, conserva las imágenes exactas de kits y mantiene un fallback por presentación.
- Al tocar una tarjeta, `ContextoModalProducto` abre el modal de ese producto; el modal ahora presenta su imagen junto con descripción, selección de aromas y cantidad.
- Actualizada la documentación técnica con el flujo de catálogo y presentación modal vigente.

#### Archivos
- `frontend-cliente/src/features/catalog/assets.ts`
- `frontend-cliente/src/features/catalog/components/TarjetaProducto.tsx`
- `frontend-cliente/src/features/catalog/components/ModalProducto.tsx`
- `frontend-cliente/src/features/catalog/screens/HomeScreen.tsx`
- `frontend-cliente/src/features/catalog/screens/CatalogScreen.tsx`
- `docs/TECHNICAL-DOCUMENTATION.md`
- `docs/BITACORA.md`

#### Verificación
- `npm exec --workspace frontend-cliente -- tsc --noEmit` — OK.
- `npm exec --workspace frontend-cliente -- expo export --platform web --output-dir /tmp/stefany-client-doc-check` — OK.
- Verificación visual en navegador a 644 px: cinco tarjetas de 116 px con imágenes cargadas; Inicio y Catálogo comparten el ancho correcto.

#### Pendientes
- Reemplazar los fallbacks por fotografía exclusiva del producto cuando estén disponibles las imágenes finales aprobadas.
- Mantener pendiente la persistencia y validación backend de `aromas_seleccionados` en checkout.

### 2026-12-21 — Alineación de tokens de color con el modelo tienda_online_cat_logo.html

#### Hecho
- `packages/shared/theme/colors.ts`: reescrito en sitio (misma estructura, mismas claves) para alinearlo con `docs/tienda_online_cat_logo.html`; el HTML de referencia se conserva intacto en `docs/`.
- Valores remapeados a la paleta M3 del modelo: `crema` → `#FBF9F6` (light-surface), `sabio` → `#2F3E3B` (primaryContainer), `menta` → `#DEE4E1` (secondaryContainer), `miel` → `#2F3E3B`, `citrico` → `#192825`, `floral` → `#5A605E`, `texto.oscuro` → `#1B1C1A`, `atenuado` → `#424846`, `claro` → `#F2F0ED`, `piePagina` → `#263331`, `iconoPiePagina` → `#B9CAC6`, `borde` → `#C2C8C5`.
- Claves eliminadas (verificadas sin usos en el repo): `acento.cafe`, `insigniaDorada`, `cristal`.
- Añadidas: `superficieBaja: '#F5F3F0'`, `error: '#BA1A1A'`.

#### Archivos
- `packages/shared/theme/colors.ts`
- `docs/BITACORA.md`

#### Verificación
- Grep en `frontend-cliente` y `packages/shared`: 0 referencias a `acento.cafe`, `insigniaDorada` o `colores.cristal`.
- `npx tsc --noEmit` en `frontend-cliente` y `frontend-fabril`: OK (0 errores).
- `npm run build:shared`: falla por errores preexistentes en `ProductionScreen.tsx` (prop `activeOpacity` en Pressable), ajenos a este cambio.

#### Pendientes
- Corregir `ProductionScreen.tsx` (preexistente).
- Actualizar el duplicado legacy `frontend/src/tema/colores.ts`.
- Siguiente paso: alinear `packages/shared/theme/typography.ts` con la escala del modelo (Playfair/Poppins, tamaños, weights).

### 2026-12-21 — Eliminación de `frontend/` legacy y diagnóstico de arranque

#### Hecho
- Eliminada la carpeta `frontend/` (Expo legacy, fuera de los workspaces del monorepo; frontends activos: `frontend-cliente` y `frontend-fabril`). Queda como eliminación pendiente de commit en git.
- Verificado que no hay referencias de config/rutas al path `frontend/`.
- Diagnosticado error al iniciar Metro: React Native DevTools aborta porque `chrome-sandbox` (caché dotslash) no es propiedad de `root` (modo 4755, dueño `josephpuero`). Es un problema de entorno, no del código; requiere `sudo chown root:root .../chrome-sandbox` o iniciar con `--no-dev-tools`.

#### Archivos
- `frontend/` (eliminado)
- `docs/BITACORA.md`

#### Verificación
- `npx tsc --noEmit` en `frontend-cliente`: OK (0 errores).

#### Pendientes
- Hacer commit de la eliminación de `frontend/` (y revisar otras eliminaciones ya presentes en el working tree: `CarouselAromas.tsx`, `ProductDetailScreen.tsx`, `BarraTabs.tsx`).
- Revisar por qué el grid 1x5 de productos no se visualiza en HomeScreen/CatalogScreen (reportado; sin corrección aplicada).
- Corregir `ProductionScreen.tsx` (preexistente, bloquea `build:shared`).

---

### 2026-12-23 — Corrección layout web frontend-cliente (ancho estándar, una sola pantalla)

#### Hecho
- **Eliminada duplicación de HeaderTienda**: se removió de `AppRoutes.tsx` (importación y `<HeaderTienda />` en el `return`). Ahora solo se renderiza en `HomeScreen.tsx` (pantalla de inicio).
- **Corregido require cycle**: `HomeScreen.tsx` → `index.ts` → `HomeScreen.tsx`. Se cambió la importación de `HeaderTienda` del barrel `'../'` a ruta directa `'../components/HeaderTienda'`.
- **Ancho completo en web (una sola pantalla)**:
  - `CatalogScreen.tsx`: quitado `maxWidth: 1120` del `<View>` contenedor del catálogo.
  - `ModalProducto.tsx`: `maxWidth: 896` → `maxWidth: 9999` en el estilo `sheet`.
  - `SeccionTestimonios.tsx`: `Math.min(width, 1100)` → `width` en `anchoContenedor`.
  - `HomeScreen.tsx`: `<Container maxWidth={9999} fullBleed={true}>` (ya previo).
- **HeaderTienda agrandado**: logo 28×28 → 48×48 px, barra height 52 → 64 px, eslogan fontSize 16 → 14 px.
- **FooterTienda corregido**: `fontSize: 7` → `14` (marca) y `12` (copyright), `paddingVertical: 10` → `24`, añadido `minHeight: 140`.
- **Commit e67bb8b** (417 archivos, +2305/-32198 líneas) — incluye eliminación del directorio `frontend/` legacy y migración de assets a `frontend-cliente/`.
- **Push a GitHub y GitLab**: sincronizado ambos remotos (`git push github main && git push origin main`).

#### Archivos modificados (frontend-cliente)
| Archivo | Acción |
|---------|--------|
| `src/navegacion/AppRoutes.tsx` | Eliminada importación y renderizado de `<HeaderTienda />` |
| `src/features/catalog/screens/HomeScreen.tsx` | Import `HeaderTienda` directo de `../components/HeaderTienda`; `<HeaderTienda/>` antes de `<ScrollView>`; `<Container maxWidth={9999} fullBleed={true}>` |
| `src/features/catalog/screens/CatalogScreen.tsx` | Quitado `maxWidth: 1120` del contenedor View |
| `src/features/catalog/components/ModalProducto.tsx` | `maxWidth: 896` → `maxWidth: 9999` |
| `src/features/catalog/components/SeccionTestimonios.tsx` | `Math.min(width, 1100)` → `width` |
| `src/features/catalog/components/HeaderTienda.tsx` | Logo 48×48, barra height 64, eslogan fontSize 14 |
| `src/features/catalog/components/FooterTienda.tsx` | fontSize 14/12, paddingVertical 24, minHeight 140 |
| `metro.config.js` | Resolución `@stefany/shared` a `dist/index.js` (ya previo) |

#### Verificación
- `npx tsc --noEmit` (frontend-cliente): 0 errores.
- `npx expo start --web --clear`: bundle HTTP 200 `application/javascript`, 582 módulos.
- Layout visual: HeaderTienda arriba, grid de productos 5 columnas debajo, carrusel aromas 3 columnas, testimonios 3 columnas, footer abajo — todo en una sola pantalla con ancho estándar web.

#### Pendientes
- Error CORS `localhost:8000/api/produccion/productos-terminados/catalogo/` — requiere backend Django levantado en otra terminal.
- `LoginScreen.tsx` y `RegisterScreen.tsx` mantienen `maxWidth: 360` (formularios estrechos, intencional).
