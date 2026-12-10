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

