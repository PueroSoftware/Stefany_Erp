# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

---

## [No publicado] - 2026-12-02

### Añadido
- **Frontend: Fase 3 — Contratos de datos reales** (commit `db90017`)
  - `models/producto.ts`: `ProductoTerminado` con PK real `id_producto` + FKs `id_aroma`, `id_color`, `id_presentacion`
  - `models/pedido.ts`: `Pedido` (`id_pedido`, `numero_pedido`, `id_usuario`, `metodo_pago`, `estado_pago`, `subtotal`, `descuento`, `iva`, `envio`, `total`) + `Venta`
  - `models/inventario.ts`: `MateriaPrima` (`id_insumo`, `id_categoria`), `StockMateriaPrima` (`id_stock`, `id_insumo`), `Compra` (`id_compra`, `id_proveedor`), `Proveedor` (`id_proveedor`), `OrdenProduccion` (`id_orden`, `id_producto`)
  - `models/paginacion.ts`: `RespuestaPaginada<T>` + `extraerResultados()` compartido
  - `servicio/fabril.ts`: limpiado (borradas 8 interfaces locales, importa de `models/`)
  - `keyExtractor` corregidos: `Inventario.tsx:id_insumo`, `Compras.tsx:id_compra`, `Produccion.tsx:id_orden`/`id_producto`, `Ventas.tsx:id_venta`

- **Frontend+Backend: Fase 4 — Aromas ALOE-VERA y CEREZA + imágenes R2** (commits `79f5967`, `ca226a8`)
  - `produccion/management/commands/seed_aromas.py`: comando idempotente (`get_or_create` sobre `nombre` único)
  - Aromas insertados: `ALOE-VERA` (id=22), `CEREZA` (id=23)
  - Imágenes referenciales 1024x1024 estilo `e_coco.png`: `e_aloe-vera.png`, `e_cereza.png`
  - `sync_r2 --grupo esencia`: 23 archivos convertidos/subidos/registrados (22 PNG→WebP + 1 WebP tal cual)
  - `ObjectStorage` poblado con URLs públicas R2 (grupo `esencia`, `orden` alfabético)

### Corregido
- `eslint.config.js`: flat config con spread `...expoConfig` (evita "Unexpected array")
- `.gitignore`: añadido `backend/media_webp/` (generado por `sync_r2`, no versionar)

### Seguridad
- R2 bucket `tienda-soap-images` requiere **Public access** habilitado en Cloudflare Dashboard (actualmente 403 en URLs públicas)
- Pipeline `sync_r2` usa credenciales de `.env` raíz (ya configuradas: `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`)

---

## [No publicado] - 2026-12-01

### Añadido
- Documentación técnica unificada en `docs/` (arquitectura, modelo de datos, despliegue, seguridad, roadmap, pagos)
- Bitácora cronológica en `docs/bitacora/` (sep-oct-nov-dic 2026)
- ADRs para decisiones clave: navegación propia, stack Django, pasarela C#
- `.env.example` para backend y frontend
- `docs/07-PAYMENTS.md` con diseño completo de la pasarela (Django ↔ C#)
- `docs/08-ROADMAP.md` convertido desde `Seguimiento_StefanyERP.xlsx`
- **Frontend: Bloque 1 — Fundamentos (api.ts, auth.ts, ContextoAuth.tsx, app.json, .env)**
  - `BASE_URL` por plataforma (`Platform.select` + `EXPO_PUBLIC_API_URL`) — fix P-05
  - Instancia separada `refresco` para romper bucle de 401 en refresh
  - Guardado condicional de `refresh` (`if (data.refresh)`) — fix P-03/J-03
  - Normalizador `normalizarSesion` + fallback a `/auth/me/` — fix P-01/P-02/J-01/J-02
  - `aplicarSesion` centralizado en `ContextoAuth` — evita `undefined.tipo`
  - `tipo` opcional en `RegisterPayload` — prepara fix S-02
  - `app.json`: eliminado `assetBundlePatterns` (218 MB → < 1 MB), `eas.projectId` falso, `"Light"` → `"light"`
  - `.env.example.frontend` + `frontend/.env` local
  - Limpieza `src/assets`: 218 MB movidos a carpeta privada (0 imports verificados)

### Corregido
- Unificados `README.md` y `Readme.md` duplicados
- Eliminadas referencias a Express/MariaDB/PNPM en docs del frontend
- Credenciales `admin123` marcadas para rotación en `docs/05-SECURITY.md`

### Seguridad
- Documentados 15 hallazgos (S-01..S-15) con OWASP Top 10 y remediación
- Rotación de `SECRET_KEY` y credenciales R2 pendiente
- **Frontend:** Refresh sin guardar `undefined` (P-03), `tipo` opcional en registro (S-02), `aplicarSesion` con guardia (evita crash por `undefined`)

---

## [0.8.0] - 2026-11-28

### Añadido
- Despliegue de landing pública en Vercel: https://tajmeel-stefany.vercel.app
- Pipeline de CI en GitLab (SAST + Secret Detection)

### Corregido
- Configuración de CORS y `ALLOWED_HOSTS` para producción

### Seguridad
- Habilitado `SECURE_SSL_REDIRECT`, HSTS, `X-Content-Type-Options` en `settings.py`

---

## [0.7.0] - 2026-10-19

### Añadido
- Auditoría técnica completa → `Seguimiento_StefanyERP.xlsx` (22 hallazgos priorizados)
- Identificados 4 bugs críticos de contrato API (P-01..P-04)
- Identificadas 4 vulnerabilidades críticas/altas (S-01..S-05)

### Cambiado
- Backend: `FormulaProductoViewSet` sin permisos documentado como riesgo
- Backend: Descuento de stock sin `select_for_update` documentado
- Backend: `RegistrarCompraView` usa `float()` y acceso directo a `data[]`

---

## [0.6.0] - 2026-09-21

### Añadido
- **Backend completo:** 5 apps (core, inventario, compras, produccion, ventas) con ViewSets, serializers, permisos
- **Auth JWT:** login, register, refresh, `/me` con `simplejwt` + `USER_ID_FIELD=id_usuario`
- **Catálogo público:** `/api/storage/imagenes/` (ReadOnlyModelViewSet, sin token)
- **Tests:** 10/10 tests pasando (`core.tests` + `settings_test.py` SQLite in-memory)
- **Frontend Expo SDK 57:** 16 pantallas (10 cliente + 6 fabril), navegación propia, TypeScript strict
- **Git:** Monorepo sincronizado GitHub + GitLab (commit `228ddf4`)

### Corregido
- `tsc --noEmit` → 0 errores
- `git pull --allow-unrelated-histories` unificó historias divergentes

---

## [0.5.0] - 2026-08-24

### Añadido
- Estructura inicial del monorepo Django + Expo
- `docker-compose.yml` para PostgreSQL local (luego removido)
- Migraciones iniciales de todas las apps

---

## [0.4.0] - 2026-08-24

### Añadido
- Modelo `Usuario` custom (`AbstractBaseUser`, `correo` como `USERNAME_FIELD`)
- ENUMs en PostgreSQL: `metodo_pago`, `estado_pedido`, `estado_pago`, `tipo_envio`, etc.
- Trigger `set_fecha_actualizacion` en BD

---

## [0.3.0] - 2025-11-08

### Añadido
- Primer commit del proyecto (estructura base Django)

---

## [0.2.0] - 2025-11-08

### Añadido
- Configuración inicial de GitLab CI (SAST)

---

## [0.1.0] - 2025-11-08

### Añadido
- Inicialización del repositorio