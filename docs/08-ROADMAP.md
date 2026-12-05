# Roadmap & Backlog Técnico — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **Fuente:** `Seguimiento_StefanyERP.xlsx` (hoja "Pendientes") + Auditoría seguridad  
> **Formato:** P-XX (funcional/contrato), S-XX (seguridad), J-XX (JWT), I-XX (infra)

---

## 1. Resumen por Prioridad — **Actualizado 2026-12-04 (Sprint 2 completado)**

| Prioridad | Cuenta | Descripción |
|-----------|--------|-------------|
| **CRÍTICA** | 0 | Todas corregidas |
| **ALTA** | 0 | Todas corregidas |
| **MEDIA** | 4 | Solo frontend (S-07, P-15, P-16, P-17) + S-11 acción pendiente |
| **BAJA** | 7 | Optimización, limpieza, documentación |

> **✅ BACKEND FABRIL + VENTAS LISTO PARA PRODUCCIÓN (2026-12-04)**
> - 29 tests pasando (22 originales + 7 nuevos: compra, producción, venta, cancelación, pagos)
> - Ciclo completo: Compra → Stock ↑ | Producción → Insumos ↓ + Producto ↑ | Pedido confirmado → Venta + DetalleVenta | Cancelación → Stock devuelto + Venta inactiva
> - Permisos: Cliente 403 en todo lo fabril; Fabril opera ciclo completo
> - Seguridad: `Pago.estado`/`Envio.estado` escribibles solo por fabril; carrito bloqueado en pedido ≠ pendiente
>
> **✅ BASE DE DATOS RADIOGRAFIADA Y MEJORADA (2026-12-04)**
> - Migraciones aplicadas: 19 totales (5 pendientes + 4 nuevas con mejoras)
> - 79 índices creados (antes 0 de negocio) para kardex, pedidos, stock, producción, ventas
> - 6 CHECK constraints a nivel BD (estados válidos en fase/merma)
> - 8 columnas GENERATED ALWAYS AS (subtotal, totales, márgenes) — filtro/orden/agregación en BD
> - `fecha_actualizacion` con `auto_now=True` (trigger implícito)
> - Fechas nullable donde corresponde (envíos, recepciones, controles de calidad)
> - `codigo_producto` / `ruc_ci` nullable+unique (evita duplicados "")
> - `docker-compose.yml` + `restart: unless-stopped` + volumen nombrado `stefany-pgdata`
> - `Erp_TiendaSoap.sql` regenerado con `pg_dump --schema-only` = radiografía exacta

---

## 2. Backlog Detallado — **Estado real verificado en código (2026-12-03)**

> **Nota:** La columna "Estado" refleja el código **real en disco**, no lo que dice la documentación anterior. Varios items marcados como "mitigado" en frontend siguen rotos en backend.

### 🔴 CRÍTICA (11) — Bloquean producción / Escalada de privilegios

| ID | Área | Tipo | Descripción | Evidencia | Estado real |
|----|------|------|-------------|-----------|-------------|
| **S-01** | Backend | Seguridad | **Escalada via `PUT /api/auth/me/`** — `MeView.put` usa `UsuarioSerializer` con `tipo, estado, activo`. Cliente envía `{"tipo":"fabril"}` → 200 OK, es admin. | `core/views.py:27-32` + `serializers.py:9-21` | ✅ **Corregido 2026-12-03** (PerfilSerializer + test) |
| **S-02** | Backend | Seguridad | **Auto-registro como `fabril`** — `RegisterSerializer.fields` incluye `'tipo'`. Cualquiera POSTea `{"tipo":"fabril"}` → 201 Created con rol admin. | `core/serializers.py:30,40` | ✅ **Corregido 2026-12-03** (read_only_fields + hardcode 'cliente' + test) |
| **S-03** | Backend | Seguridad | **`FormulaProductoViewSet` sin permisos** — Hereda `IsAuthenticatedOrReadOnly`. Cliente autenticado puede CRUD fórmulas. | `produccion/views.py:44` | ✅ **Corregido 2026-12-04** (permission_classes = [IsFabril]) |
| **S-04** | Backend | Seguridad | **Usuarios bloqueados loguean** — `TokenObtainPairView` no valida `usuario.activo` ni `estado='activo'`. | `core/auth_urls.py` + modelo | ✅ **Corregido 2026-12-04** (CustomTokenObtainPairSerializer valida activo/estado) |
| **S-05** | Backend | Seguridad | **Sin throttling en auth** — `REST_FRAMEWORK` sin `DEFAULT_THROTTLE_CLASSES`. Fuerza bruta libre. | `config/settings.py` | ✅ **Corregido 2026-12-04** (ScopedRateThrottle auth/register/refresh) |
| **P-01** | Backend | Bug contrato | **Login no devuelve `usuario`** — `TokenObtainPairView` estándar: `{access, refresh}`. Frontend usa fallback `fetchMe()`. | `core/auth_urls.py` | ✅ **Corregido 2026-12-04** (CustomTokenObtainPairSerializer devuelve usuario) |
| **P-02** | Backend | Bug contrato | **Register devuelve contrato distinto** — `{message, token, usuario}` vs `{access, refresh, usuario}` del login. | `core/views.py:44-50` | ✅ **Corregido 2026-12-04** (RegisterView devuelve access/refresh/usuario) |
| **P-06** | Backend | Contrato | **Login custom necesario** — `CustomTokenObtainPairSerializer` que devuelva `usuario` + valide `activo/estado`. | `core/serializers.py` + `auth_urls.py` | ✅ **Corregido 2026-12-04** |
| **BUG-01** | Backend | Integridad | **`numero_pedido` unique con `default=""` y nadie lo genera** — El 2º pedido falla `IntegrityError`. | `ventas/models.py:10` + `views.py:37-39` | ✅ **Corregido 2026-12-03** (save() genera PED-YYYYMMDD-XXXX + migración) |
| **BUG-02** | Backend | Integridad | **`numero_orden` unique con `default=""`** — Igual que BUG-01 en producción. | `produccion/models.py:152` | ✅ **Corregido 2026-12-03** (save() genera ORD-YYYYMMDD-XXXX + migración) |
| **BUG-03** | Backend | Dinero | **`PagoSerializer` con `fields="__all__"`** — Cliente puede `POST {estado:"pagado"}` sin pagar. | `ventas/serializers.py:39-42` | ✅ **Corregido 2026-12-03** (campos explícitos + read_only estado/fecha_pago) |

---

### 🟠 ALTA (12) — Rompen contrato / exponen datos / permiten fraude

| ID | Área | Tipo | Descripción | Evidencia | Estado real |
|----|----------|------|-------------|-----------|-------------|
| **P-04** | Frontend | Bug paginación | **Catalogo asigna respuesta paginada a FlatList** — `setItems(data)` pero DRF devuelve `{count, results:[]}`. | `pantallas/Catalogo.tsx:21-22` | 🔴 Abierto |
| **P-07** | Frontend | Funcionalidad | **Carrito real con Zustand** — `items = []` hardcodeado. Sin persistencia ni acciones. | `pantallas/Carrito.tsx` | 🔴 Abierto |
| **P-08** | Frontend | Funcionalidad | **Checkout crea pedido + carrito** — `POST /ventas/pedidos/` + `/ventas/carritos/`. Recalculo en servidor. | `pantallas/Checkout.tsx` | 🔴 Abierto |
| **P-09** | Frontend | Funcionalidad | **Confirmacion e Historial placeholders** — Sin nº pedido real ni listado `/pedidos/`. | `Confirmacion.tsx`, `Historial.tsx` | 🔴 Abierto |
| **P-10** | Frontend | Arquitectura | **React Query + Zustand sin usar** — 0 imports. Sin cache/loading/error uniformes. | `package.json` | 🔴 Abierto |
| **BUG-04** | Backend | Seguridad | **`PedidoSerializer` con `fields="__all__"`** — Cliente escribe `estado, total, subtotal, stock_descontado`. | `ventas/serializers.py:13-18` | ✅ **Corregido 2026-12-03** (campos explícitos + read_only estado/total/...) |
| **BUG-05** | Backend | Validación | **`RegistrarCompraView` usa `data["..."]` directo** — `KeyError` → 500 en vez de 400. | `compras/views.py:41-45` | ✅ **Corregido 2026-12-04** (RegistrarCompraInputSerializer valida todo) |
| **BUG-06** | Backend | Dinero | **Total compra con `float()`** — `float(detalle.subtotal)` → errores redondeo. Usar `Decimal`. | `compras/views.py:57,75` | ✅ **Corregido 2026-12-04** (Decimal en total/subtotal/stock) |
| **BUG-07** | Backend | Concurrencia | **StockMateriaPrima.get() sin `get_or_create`** — `DoesNotExist` → 500 si no existe stock. | `compras/views.py:59` | ✅ **Corregido 2026-12-04** (get_or_create con defaults) |
| **BUG-08** | Backend | Concurrencia | **Descuento stock sin `select_for_update` ni validación** — Race condition sobrevenda, stock negativo. | `ventas/views.py:42-55, 94-102` | ✅ **Corregido 2026-12-04** (select_for_update + validación stock) |
| **BUG-09** | Backend | Contrato | **`RegisterSerializer` sin validadores password** — `AUTH_PASSWORD_VALIDATORS` no aplicados. | `core/serializers.py:24-42` | ✅ **Corregido 2026-12-04** (validate_password + min_length=8) |
| **BUG-10** | Backend | Catálogo | **`ProductoTerminado` sin relación a imagen** — Catálogo no puede mostrar imagen real. | `produccion/models.py:48-99` | 🔴 **Abierto** |
| **BUG-11** | Backend | Contrato | **`CarritoSerializer` con `fields="__all__"`** — Cliente puede escribir `precio_unitario`. | `ventas/serializers.py:21-25` | ✅ **Corregido 2026-12-03** (precio_unitario/descuento_unitario read_only + viewset setea precio de BD) |

---

### 🟡 MEDIA (8) — Robustez y buenas prácticas

| ID | Área | Tipo | Descripción | Evidencia | Estado real |
|----|------|------|-------------|-----------|-------------|
| **P-15** | Frontend | UI | **Componentes compartidos sin usar** — `Header, Card, Button, Input, Chips` 0 imports. | `componentes/index.tsx` | 🟡 Parcial |
| **P-16** | Backend | Funcionalidad BD | **Pendientes BD según README** — wishlist, reseñas, cupones, notificaciones, triggers. | `database/Erp_TiendaSoap.sql` | 🟡 Parcial |
| **P-17** | Infra | CI/CD | **Pipeline GitLab solo SAST** — No ejecuta tests Django (10 tests). | `.gitlab-ci.yml` | 🟡 Parcial |
| **S-06** | Auth | Seguridad | **Logout solo local** — No blacklist server-side. Refresh robado válido 7 días. | `auth.ts:logout` + `settings.py` | ✅ **Corregido 2026-12-04** (token_blacklist + rotación + LogoutView + /auth/logout/) |
| **S-07** | Frontend | Seguridad | **Tokens en `AsyncStorage`** — Web = `localStorage` (XSS). Usar `expo-secure-store`. | `servicio/api.ts` | 🟡 Parcial (frontend) |
| **S-11** | Docs | Seguridad | **Credenciales en `.md` versionados** — `datos_sql.md:12` (`admin123`), `MemoriaEngram.md:74`. **Redactado en docs 2026-12-03**. Pendiente: rotar en proveedores + `git filter-repo` purge historial. | `git log --all --oneline -- datos_sql.md` | 🟡 **Docs redactado / Acción pendiente** |
| **S-15** | Backend | Seguridad | **`IsOwnerOrFabril` encadenamiento inseguro** — `obj.id_pedido.id_usuario_id` sin `try/except` → 500. | `core/permissions.py:40-53` | ✅ **Corregido 2026-12-04** (_owner_id defensivo try/except) |
| **BUG-11** | Backend | Contrato | **`CarritoSerializer` con `fields="__all__"`** — Cliente puede escribir `precio_unitario`. | `ventas/serializers.py:21-25` | ✅ **Corregido 2026-12-03** (precio_unitario/descuento_unitario read_only) |

---

### 🟡 MEDIA (10) — Robustez y buenas prácticas

| ID | Área | Tipo | Descripción | Evidencia | Estado |
|----|------|------|-------------|-----------|--------|
| **P-11** | Backend | Validación | **`RegistrarCompraView` sin serializer** — `data['id_proveedor']` / `data['detalles']` directo → `KeyError=500` en vez de `400`. | `compras/views.py:38-48` | ✅ **Corregido 2026-12-04** (RegistrarCompraInputSerializer) |
| **P-12** | Backend | Dinero | **Total compra con `float()`** — `float(detalle.subtotal)` → errores redondeo. Usar `Decimal`. | `compras/views.py:57,75` | ✅ **Corregido 2026-12-04** (Decimal) |
| **P-13** | Backend | Concurrencia | **Descuento stock sin `select_for_update`** — Race condition sobrevenda. `ventas/views.py:42-55, 88-102`. | `grep select_for_update` → 0 | ✅ **Corregido 2026-12-04** (select_for_update) |
| **P-14** | Backend | Contrato | **`RegisterSerializer` sin validadores password** — `AUTH_PASSWORD_VALIDATORS` no aplicados. Claves débiles permitidas. | `core/serializers.py` | ✅ **Corregido 2026-12-04** (validate_password + min_length=8) |
| **P-15** | Frontend | UI | **Componentes compartidos sin usar** — `Header, Card, Button, Input, Chips` creados pero 0 imports. Estilos repetidos. | `componentes/index.tsx` | 🟡 Parcial |
| **P-16** | Backend | Funcionalidad BD | **Pendientes BD según README** — wishlist, reseñas, cupones, promociones, notificaciones, `sp_registrar_compra`, triggers ecommerce. | `database/Erp_TiendaSoap.sql` | 🟡 Parcial |
| **P-17** | Infra | CI/CD | **Pipeline GitLab solo SAST** — No ejecuta tests Django (10 tests). | `.gitlab-ci.yml` | 🟡 Parcial |
| **S-06** | Auth | Seguridad | **Logout solo local** — No blacklist server-side. Refresh robado válido 7 días. `token_blacklist` no instalado. | `auth.ts:logout` + `settings.py` | ✅ **Corregido 2026-12-04** (token_blacklist + rotación + LogoutView) |
| **S-07** | Frontend | Seguridad | **Tokens en `AsyncStorage`** — Web = `localStorage` (XSS). Nativo = sin cifrar. Usar `expo-secure-store`. | `servicio/api.ts` | 🟡 Parcial |
| **S-08** | Docs | Seguridad | **Credenciales en `.md` versionados** — `datos_sql.md:12` (`admin123`), `MemoriaEngram.md:74` (`DB_PASSWORD=admin123`). **Rotar YA + purge git**. | `git log --all --oneline -- datos_sql.md` | 🔴 Abierto |

---

### 🟢 BAJA (7) — Optimización y limpieza

| ID | Área | Tipo | Descripción | Evidencia | Estado |
|----|------|------|-------------|-----------|--------|
| **P-18** | Infra | Repos | **Repos GitHub/GitLab públicos** — Pasar a Private en settings web. | GitHub/GitLab settings | 🟢 Bajo |
| **P-19** | Frontend | Assets | **`banner.svg` 6.5 MB** — Optimizar / convertir a WebP. | `src/assets/Etiquetas/Banner.svg` | 🟢 Bajo |
| **P-20** | Docs | Documentación | **`README.md` y `Readme.md` duplicados** — Unificar + `.env.example`. | `ls *.md` | 🟢 Bajo |
| **P-21** | Backend | Seeds | **Falta cargar datos maestros en prod** — aromas/colores/presentaciones existen en migración `0004_seed_catalogos.py`. | `produccion/migrations/0004_seed_catalogos.py` | 🟢 Parcial |
| **S-09** | Backend | Seguridad | **`SECRET_KEY` con fallback** — `os.getenv("SECRET_KEY", "clave-desarrollo...")`. En prod debe fallar si falta. | `config/settings.py:27` | 🟢 Bajo |
| **S-10** | Backend | Seguridad | **`CORS_ALLOW_ALL_ORIGINS=True` si DEBUG** — Riesgo si `DEBUG=True` en prod. | `config/settings.py:138-142` | 🟢 Bajo |
| **S-11** | Backend | Seguridad | **Cabeceras seguridad ausentes** — `SECURE_SSL_REDIRECT`, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, cookies seguras. | `config/settings.py` | 🟢 Bajo |
| **S-12** | Infra | Seguridad | **`.env` con secretos reales en raíz** — `gitignored` pero riesgo subida accidental. `DEBUG=True`, keys R2 reales. | `.env` (raíz) | 🟢 Bajo |
| **S-13** | Backend | Seguridad | **`ALLOWED_HOSTS` incluye `10.0.2.2`** — Emulador Android, no prod. | `config/settings.py:32` | 🟢 Bajo |
| **S-14** | Backend | Seguridad | **PII en `/api/usuarios/`** — `correo, telefono, direccion` expuestos a fabril sin límite extra. | `core/serializers.py` + `UsuarioViewSet` | 🟢 Bajo |
| **S-15** | Backend | Seguridad | **`IsOwnerOrFabril` encadenamiento inseguro** — `obj.id_pedido.id_usuario_id` sin `try/except` → 500 si FK rota. | `core/permissions.py:40-53` | 🟢 Bajo |

---

## 3. JWT / Auth (J-XX)

| ID | Ítem | Estado | Hallazgo | Solución |
|----|------|--------|----------|----------|
| **J-01** | Emisión login | 🟡 Parcial | `TokenObtainPairView` estándar sin `usuario` | `CustomTokenObtainPairSerializer` |
| **J-02** | Registro | 🟡 Parcial | `{message, token, usuario}` vs `{access, refresh, usuario}` | Devolver trio estándar |
| **J-03** | Refresh | 🟡 **Frontend mitigado** | Sin rotación (`ROTATE_REFRESH_TOKENS=False`), frontend guarda `undefined` | Activar rotación + blacklist (backend) + fix frontend ✅ |
| **J-04** | `USER_ID_FIELD` | ✅ Listo | `id_usuario` configurado | Mantener |
| **J-05** | Vida tokens | ✅ Listo | Access 1h, Refresh 7d | Considerar access 15min + rotación |
| **J-06** | Endpoint `/me` | 🔴 Abierto | PUT permite `tipo/estado/activo` (S-01) | `PerfilSerializer` restringido |
| **J-07** | Revocación/logout | 🔴 Abierto | Sin blacklist, solo local | `token_blacklist` + endpoint logout |
| **J-08** | Validación cuenta activa | 🔴 Abierto | No verifica `estado/activo` en login | Validar en serializer login |
| **J-09** | Rate limiting auth | 🔴 Abierto | Sin throttling (S-05) | `ScopedRateThrottle` |
| **J-10** | Almacenamiento token | 🟡 Parcial | `AsyncStorage` (no cifrado) | `expo-secure-store` nativo (Sprint 2) |
| **J-11** | Interceptores | ✅ **Corregido 2026-12-01** | Bearer + retry 401 con refresh | Instancia `refresco` separada + `if (data.refresh)` |
| **J-12** | CORS credenciales | 🟡 Parcial | Depende `DEBUG=True` | Lista explícita en prod |

---

## 4. Endpoints — Mapa Frontend ↔ Backend

| Frontend llama a | Backend real | ¿Coincide? | Observación |
|------------------|--------------|------------|-------------|
| `POST /auth/login/` | `POST /api/auth/login/` | ✅ ruta | 🟡 **Frontend mitigado** (fallback `fetchMe()`) |
| `POST /auth/register/` | `POST /api/auth/register/` | ✅ ruta | 🟡 **Frontend mitigado** (`normalizarSesion`) |
| `POST /auth/token/refresh/` | `POST /api/auth/token/refresh/` | ✅ | ✅ **Corregido frontend** (instancia `refresco` + `if (data.refresh)`) |
| `GET/PUT /auth/me/` | `GET/PUT /api/auth/me/` | ✅ | ❌ PUT demasiado permisivo (S-01) |
| `GET /storage/imagenes/` | `GET /api/storage/imagenes/` | ✅ ruta | ❌ paginada vs array (P-04) |
| `GET /ventas/pedidos/` | `GET /api/ventas/pedidos/` | ✅ | OK (aislado por dueño) |
| `POST /ventas/pedidos/` | `POST /api/ventas/pedidos/` | ✅ | Pendiente implementar (P-08) |
| `POST /ventas/carritos/` | `POST /api/ventas/carritos/` | ✅ | Pendiente implementar (P-07) |
| `POST /sp/registrar-compra/` | `POST /api/compras/sp/registrar-compra/` | ✅ | Falta validación (P-11) |
| (no usado) | `POST /api/payments/intents` | 🆕 | C# Payment Service (ADR-0003) |
| (no usado) | `POST /internal/pedidos/{id}/pagar` | 🆕 | Callback C# → Django (HMAC) |

---

## 5. Plan de Sprints (Sugerido)

### Sprint 0 — **Fundamentos Críticos** (1-2 días) — *Bloquean todo*
| Tarea | IDs | Responsable | Estado |
|-------|-----|-------------|--------|
| Rotar credenciales filtradas + `git filter-repo` purge | S-08 | DevOps | 🔴 Pendiente |
| `CustomTokenObtainPairSerializer` + `PerfilSerializer` + `RegisterSerializer` sin `tipo` | P-01, P-02, P-06, S-01, S-02 | Backend | 🔴 Pendiente |
| `ROTATE_REFRESH_TOKENS=True` + `BLACKLIST_AFTER_ROTATION=True` + `token_blacklist` | P-03, J-03, S-06 | Backend | 🟡 Frontend listo (mitigado) |
| `FormulaProductoViewSet` + `IsFabril` | S-03 | Backend | 🔴 Pendiente |
| Login valida `activo` + `estado='activo'` | S-04, J-08 | Backend | 🔴 Pendiente |
| Throttling `auth` 10/min, `register` 5/min, `refresh` 20/min | S-05, J-09 | Backend | 🔴 Pendiente |
| `SECRET_KEY` sin fallback | S-09 | Backend | 🔴 Pendiente |
| `CORS_ALLOW_ALL_ORIGINS=False` siempre | S-10 | Backend | 🔴 Pendiente |
| **Frontend Bloque 1: Fundamentos** (api.ts, auth.ts, ContextoAuth, app.json, .env) | P-03, P-05, J-03, S-02 (parcial) | Frontend | ✅ **Completado 2026-12-01** |

### Sprint 1 — **Contratos API + Carrito/Checkout** (3-5 días)
| Tarea | IDs | Responsable | Estado |
|-------|-----|-------------|--------|
| `BASE_URL` desde `EXPO_PUBLIC_API_URL` + detección plataforma | P-05 | Frontend | ✅ **Completado 2026-12-01** |
| Catalogo usa `data.results` + render `<Image uri={url_publica}>` | P-04 | Frontend | 🔴 Pendiente |
| Carrito real con Zustand (persist) + actions add/remove/update/clear | P-07 | Frontend | 🔴 Pendiente |
| Checkout: crear `Pedido` + `Carrito` en Django (recalcula precios) | P-08 | Frontend + Backend | 🔴 Pendiente |
| Confirmacion muestra nº pedido + Historial lista `/pedidos/` | P-09 | Frontend | 🔴 Pendiente |
| `RegistrarCompraView` con serializer + `Decimal` | P-11, P-12 | Backend | 🔴 Pendiente |
| `select_for_update()` en descuento stock (pedido + venta) | P-13 | Backend | 🔴 Pendiente |
| `RegisterSerializer` validadores password | P-14 | Backend | 🔴 Pendiente |
| React Query para cache (queries + mutations) | P-10 | Frontend | 🔴 Pendiente |

### Sprint 2 — **Seguridad + Calidad** (2-3 días)
| Tarea | IDs | Responsable |
|-------|-----|-------------|
| Cabeceras seguridad: `SECURE_SSL_REDIRECT`, HSTS, `X_FRAME_OPTIONS=DENY`, cookies seguras, CSP | S-11 | Backend |
| `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` desde env | S-10, S-13 | Backend/DevOps |
| `IsOwnerOrFabril` defensivo (`try/except`) | S-15 | Backend |
| `expo-secure-store` en nativo + abstracción storage | S-07 | Frontend |
| Logout endpoint + blacklist refresh | J-07, S-06 | Backend + Frontend |
| Componentes compartidos: migrar pantallas a `Header, Card, Button, Input, Chips` | P-15 | Frontend |
| `.env.example` (backend) + `.env.example.frontend` | P-20 | Docs |
| Unificar `README.md` / `Readme.md` | P-20 | Docs |

### Sprint 3 — **Pasarela de Pagos (C#)** (1-2 semanas)
| Tarea | IDs | Responsable |
|-------|-----|-------------|
| Repo `stefany-payments-csharp` / `dotnet new webapi -n Payments.Api` | ADR-0003 | Backend (C#) |
| EF Core + Npgsql → Neon (schema `payments`) | ADR-0003 | Backend (C#) |
| `PaymentIntentController` + `MercadoPagoClient` (sandbox) | 07-PAYMENTS.md | Backend (C#) |
| Webhook `/api/webhooks/mercadopago/` HMAC + idempotencia | 07-PAYMENTS.md | Backend (C#) |
| Endpoint interno `POST /internal/pedidos/{id}/pagar` (HMAC) | 07-PAYMENTS.md | Backend (Django) |
| Migración Django: campos `provider, provider_payment_id, idempotency_key, payload_webhook, fecha_confirmacion` en `Pago` | 07-PAYMENTS.md | Backend (Django) |
| `PaymentService.crear_intent(pedido)` en Django | 07-PAYMENTS.md | Backend (Django) |
| Deploy C# en Render Free (Docker) + variables | 04-DEPLOYMENT.md | DevOps |
| Frontend: `servicio/pagos.ts` + `CheckoutScreen` redirección | 07-PAYMENTS.md | Frontend |
| Tests integración + E2E sandbox | 06-TESTING.md | QA |

### Sprint 4 — **Infra + Deploy + Docs** (1 semana)
| Tarea | IDs | Responsable |
|-------|-----|-------------|
| Backend deploy Render (Docker + Gunicorn + Whitenoise) | 04-DEPLOYMENT.md | DevOps |
| Neon PostgreSQL (Free) + `DATABASE_URL` pooled | 04-DEPLOYMENT.md | DevOps |
| Frontend deploy Vercel (static export) | 04-DEPLOYMENT.md | DevOps |
| GitHub Actions CI (backend test + frontend lint/typecheck/build + Playwright) | P-17 | DevOps |
| `drf-spectacular` → `/api/schema/` + `/api/docs/` | 03-API.md | Backend |
| `pg_dump` semanal → R2 (GitHub Action) | 04-DEPLOYMENT.md | DevOps |
| Documentación completa: `03-API.md`, `01-ARCHITECTURE.md`, `02-DATA-MODEL.md` | Docs | Tech Writer |
| Runbook incidentes + alertas (Sentry, Render) | 05-SECURITY.md | DevOps |

---

## 6. Métricas de Éxito (Definition of Done)

| Métrica | Objetivo |
|---------|----------|
| **Tests backend** | 10/10 pasando + ≥ 80% cobertura nuevos endpoints |
| **Tests frontend** | 0 errores TypeScript + ≥ 70% cobertura componentes |
| **E2E crítico** | Login → Catálogo → Carrito → Checkout → Confirmación (100% Playwright) |
| **Seguridad** | 0 hallazgos CRÍTICOS/ALTOS abiertos (S-01..S-05 cerrados) |
| **Contratos API** | 0 mismatches frontend ↔ backend (P-01..P-04, P-08 cerrados) |
| **Despliegue** | Backend Render 200 OK, Frontend Vercel 200 OK, Health check `/api/health/` OK |
| **Documentación** | `docs/` completa, `CHANGELOG.md` actualizado, ADRs registrados |

---

## 7. Referencias Cruzadas

| Documento | Contenido |
|-----------|-----------|
| [01-ARCHITECTURE.md](01-ARCHITECTURE.md) | Arquitectura completa, apps, flujos |
| [02-DATA-MODEL.md](02-DATA-MODEL.md) | ERD, diccionario 24 tablas, ENUMs |
| [03-API.md](03-API.md) | Endpoints, contratos, ejemplos (pendiente OpenAPI) |
| [04-DEPLOYMENT.md](04-DEPLOYMENT.md) | Render + Neon + Vercel + Docker + CI/CD |
| [05-SECURITY.md](05-SECURITY.md) | 15 hallazgos S-01..S-15 con OWASP y remediación |
| [06-TESTING.md](06-TESTING.md) | Pirámide, pytest, RTL, Playwright, Detox, CI |
| [07-PAYMENTS.md](07-PAYMENTS.md) | Diseño pasarela Django ↔ C#, MercadoPago, idempotencia |
| [adr/0001](adr/0001-navegacion-propia.md) | Navegación propia vs React Navigation |
| [adr/0002](adr/0002-django-vs-express.md) | Stack Django vs Express |
| [adr/0003](adr/0003-pasarela-csharp.md) | Microservicio C# para pagos |
| `Seguimiento_StefanyERP.xlsx` | Auditoría original (hojas: Resumen, Estado, Pendientes, Seguridad, Auth_JWT, Endpoints) |

---

## 8. Changelog del Roadmap

| Fecha | Cambio |
|-------|--------|
| 2026-12-01 | Creado desde `Seguimiento_StefanyERP.xlsx` + auditoría 2026-10-19 + revisión landing 2026-11-28 |
| 2026-12-01 (tarde) | Actualizado tras **Bloque 1 Frontend**: P-03 ✅, P-05 ✅, J-11 ✅, J-03 mitigado, P-01/P-02 mitigados en frontend, S-02 preparado |