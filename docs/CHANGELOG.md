# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

---

## [No publicado] - 2026-12-04

### Corregido (Sprint 2 — Backend bugs + hardening + ciclo fabril/ventas completo)
- **S-13**: `ALLOWED_HOSTS` desde variable de entorno (quita `10.0.2.2` hardcodeado)
- **S-14**: `UsuarioListSerializer` sin PII (`telefono`, `direccion`, `ciudad`) + `get_serializer_class` en `UsuarioViewSet`
- **S-15**: `IsOwnerOrFabril._owner_id` defensivo con `try/except` (evita 500 en FK rota)
- **S-06**: `token_blacklist` app + `ROTATE_REFRESH_TOKENS=True` + `BLACKLIST_AFTER_ROTATION=True` + `LogoutView` + endpoint `/auth/logout/`
- **BUG-08**: `select_for_update()` en `PedidoViewSet.perform_update` y `VentaViewSet.perform_create` + validación stock suficiente antes de descontar
- **BUG-05/06/07**: `RegistrarCompraView` con `RegistrarCompraInputSerializer` (validación 400), `Decimal` en totales, `get_or_create` en `StockMateriaPrima` **con `fecha_vencimiento` y `lote`**
- **BUG-09**: `RegisterSerializer` con `validate_password()` (aplica `AUTH_PASSWORD_VALIDATORS`) + `min_length=8`

### Añadido — Backend Fabril + Ventas listo para producción
- **Ciclo compra**: `POST /api/compras/sp/registrar-compra/` — crea stock si no existe (con `fecha_vencimiento` obligatorio), suma cantidad, `MovimientoStock(tipo=entrada, motivo=compra)`
- **Ciclo producción**: `POST /api/produccion/sp/registrar-produccion/` — atómico con `select_for_update` FIFO en `StockMateriaPrima`, descuenta insumos + `MovimientoStock(salida, produccion)`, incrementa `ProductoTerminado.stock_disponible` + `MovimientoStock(entrada, produccion, id_producto)`, actualiza `OrdenProduccion.cantidad_producida/estado`, crea `DetalleProduccion` + `SeguimientoProduccion`
- **Ciclo venta**: Confirmar pedido (`PATCH estado=confirmado`) → descuenta stock + crea `Venta` + `DetalleVenta` en misma transacción, totales sincronizados
- **Cancelación**: `PATCH estado=cancelado` → devuelve stock (una sola vez, flag `stock_devuelto`), marca `Venta.activo=False`
- **Permisos**: `VentaViewSet`/`DetalleVentaViewSet` escritura solo `IsFabril`; `PagoViewSet`/`EnvioViewSet` escritura solo fabril; `CarritoViewSet` bloqueado si pedido ≠ `pendiente`
- **Serializers cerrados**: `VentaSerializer`/`DetalleVentaSerializer` — precios y costos `read_only` (desde BD), `cantidad` min=1
- **Migraciones**: `inventario/0003` (MovimientoStock.id_producto nullable + FK, id_insumo nullable, CheckConstraint uno solo), `ventas/0004` (Pedido.stock_devuelto)

### Seguridad
- Throttling `ScopedRateThrottle` activo: `auth` 10/min, `register` 5/min, `refresh` 20/min, `payment` 30/min
- Login/register contratos unificados: `{access, refresh, usuario}` + claim `tipo` en access token
- `CustomTokenObtainPairSerializer` valida `usuario.activo` y `estado='activo'`
- `FormulaProductoViewSet` con `permission_classes = [IsFabril]`

### Tests
- Suite completa: **29/29 OK** (`core.tests` + `tests_api`) con SQLite in-memory (`--settings=config.settings_test`)
- 7 tests nuevos: `test_compra_suma_stock`, `test_produccion_consume_insumos_y_suma_producto`, `test_produccion_cliente_403`, `test_confirmar_pedido_crea_venta`, `test_cliente_no_puede_crear_venta`, `test_fabril_puede_confirmar_pago`, `test_no_editar_carrito_confirmado`

### Documentación
- `docs/08-ROADMAP.md`: Backend Fabril+Ventas marcado ✅ listo para producción
- `docs/05-SECURITY.md`: Actualizado con estado real

---

## [No publicado] - 2026-12-04 (tarde) — Base de Datos radiografiada y mejorada

### Corregido — Integridad y rendimiento de BD
- **D1**: `codigo_producto` / `ruc_ci` → `null=True, blank=True, unique=True` (evita `""` duplicado)
- **D1**: Fechas que "mentían" → `null=True, blank=True` en `envio.fecha_envio/entrega`, `orden_produccion.fecha_inicio/fin`, `detalle_fase.fecha_inicio/fin`, `seguimiento.fecha_fin_real/control_calidad`, `compra.fecha_recepcion`, `merma_stock.fecha_procesamiento`, `stock_materia_prima.fecha_vencimiento`
- **D2**: 6 `CHECK` constraints a nivel BD (`ck_detalle_fase_estado`, `ck_merma_tipo`, `ck_merma_motivo`, `ck_movimiento_stock_uno_solo`)
- **D2**: **79 índices** creados (kardex, pedidos por estado/fecha, stock por vencimiento/estado, producción, ventas, envíos, pagos)
- **D3**: **8 `GeneratedField` persistidos** (PostgreSQL): `detalle_compra.subtotal`, `stock_materia_prima.cantidad_total`, `producto_terminado.stock_total/margen_ganancia`, `carrito.subtotal`, `detalle_venta.subtotal/ganancia_bruta/margen_porcentaje` — filtrables/ordenables/agregables en BD
- **D4**: `fecha_actualizacion = auto_now=True` en `ProductoTerminado` (actualiza en cada `save()`)
- `docker-compose.yml` reproducible + `restart: unless-stopped` + volumen nombrado `stefany-pgdata`
- `.env.example` para onboarding sin secretos

### Migraciones nuevas
- `compras.0002`: `DetalleCompra.subtotal` (GeneratedField), `fecha_recepcion` nullable, `Proveedor.ruc_ci` nullable
- `ventas.0005`: `Carrito.subtotal`, `DetalleVenta.ganancia_bruta/margen_porcentaje/subtotal` (GeneratedFields), fechas nullable en `Envio`, índices en `Pedido/Envio/Pago/Venta`
- `inventario.0004`: `StockMateriaPrima.cantidad_total` (GeneratedField), fechas nullable, índices en `MovimientoStock/StockMateriaPrima`
- `produccion.0006`: `ProductoTerminado.stock_total/margen_ganancia` (GeneratedFields), `fecha_actualizacion=auto_now`, fechas nullable, índices, CHECK constraints en `DetalleFaseProduccion/MermaProduccion`

### Tests
- Suite completa: **29/29 OK** (SQLite in-memory + PostgreSQL real verificado)

### Documentación
- `docs/08-ROADMAP.md`: BD marcada ✅ radiografiada
- `backend/database/Erp_TiendaSoap.sql`: **Regenerado con `pg_dump --schema-only`** = radiografía exacta de la BD real (2726 líneas, 79 índices, 6 CHECK, 8 GENERATED)

---

## [No publicado] - 2026-12-03

### Documentación
- **Auditoría real de bugs en código** — Verificados 22 issues (11 seguridad S-01..S-08 + 11 funcionales BUG-01..BUG-11) contra archivos reales, no contra docs anteriores
- `docs/08-ROADMAP.md`: Tabla de backlog reescrita con **estado real** (quitados "Frontend mitigado" falsos, añadidos BUG-01..BUG-11)
- `docs/05-SECURITY.md`: 3 hallazgos **nuevos críticos** añadidos (S-06 FormulaProducto, S-07 serializers fraude, S-08 numeración) + renumeración S-09..S-18 + plan de sprints actualizado + checklist hardening por sprints

### Seguridad (nuevos hallazgos confirmados en código)
- **S-06 ALTA**: `FormulaProductoViewSet` sin permisos → cliente CRUD fórmulas
- **S-07 ALTA**: `PedidoSerializer`/`PagoSerializer`/`CarritoSerializer` con `fields="__all__"` → fraude total (escribir `estado=confirmado`, `total=0.01`, `pagado` sin pagar)
- **S-08 ALTA**: `numero_pedido`/`numero_orden` unique con `default=""` → 2º pedido falla IntegrityError

### Corregido (Sprint 0 — P0)
- **S-01**: Escalada vía `PUT /auth/me/` → `PerfilSerializer` (solo `nombre, apellido, telefono, direccion, ciudad`) + test regresión
- **S-02**: Auto-registro como `fabril` → `RegisterSerializer.read_only_fields=("tipo",)` + hardcode `tipo="cliente"` + test regresión
- **S-07** (ex-BUG-03, BUG-04, BUG-11): Serializers `Pedido`, `Pago`, `Carrito` con campos explícitos + `read_only_fields` en dinero/estado/precio
- **S-08** (ex-BUG-01, BUG-02): `numero_pedido` / `numero_orden` generados en `save()` (formato `PED-YYYYMMDD-XXXX`, `ORD-YYYYMMDD-XXXX`) + migraciones
- **S-09**: `SECRET_KEY` sin fallback en producción (`DEBUG=False` → `KeyError` si falta); tests usan `settings_test.py` con fallback seguro
- **S-11**: Credenciales filtradas (`admin123`, `DB_PASSWORD`, `R2_SECRET`) **redactadas en docs** (`<redactado>`); pendiente rotación en proveedores + `git filter-repo` purge

### Tests
- Suite completa: **20/20 OK** (`core.tests` + `tests_api`) con SQLite in-memory (`--settings=config.settings_test`)
- 5 tests de regresión añadidos: escalada S-01, registro S-02, campos protegidos, precio carrito, pago fraudulento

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