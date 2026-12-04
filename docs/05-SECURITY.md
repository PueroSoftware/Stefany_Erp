# Seguridad — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **Baseline:** Auditoría 2026-10-19 (`Seguimiento_StefanyERP.xlsx` hoja "Seguridad")  
> **Marco:** OWASP Top 10 2021

---

## 1. Resumen de Hallazgos — **Actualizado 2026-12-03 (verificado en código)**

| Severidad | Cuenta | Estado |
|-----------|--------|--------|
| **CRÍTICA** | 5 (S-01..S-05) | 🔴 Abierto |
| **ALTA** | 3 (S-06, S-07, S-08) | 🔴 Abierto |
| **MEDIA** | 4 (S-09..S-12) | 🟡 Parcial |
| **BAJA** | 3 (S-13..S-15) | 🟢 Bajo |

> **Total:** 15 hallazgos de seguridad (S-01 a S-15) + **11 bugs funcionales/integridad** (BUG-01..BUG-11) trackeados en [08-ROADMAP.md](08-ROADMAP.md)

**Cambios vs auditoría original (2026-10-19):**
- S-01 y S-02 confirmados **CRÍTICOS y abiertos** (no "frontend preparado")
- S-03, S-04, S-05 confirmados **ALTOS y abiertos**
- Añadidos **S-06 (FormulaProductoViewSet sin permisos)**, **S-07 (Pedidos/Pagos serializers abiertos)**, **S-08 (numero_pedido/numero_orden sin generar)** como hallazgos de seguridad derivados
- Los bugs BUG-01..BUG-11 son de integridad/contrato, no puramente seguridad, pero varios permiten fraude (escribir `estado=confirmado`, `total=0.01`, `pagado` sin pagar)

---

## 2. Hallazgos Detallados

### S-01 — CRÍTICA: Escalada de privilegios vía `PUT /api/auth/me/`

| Campo | Valor |
|-------|-------|
| **OWASP** | A01:2021 – Broken Access Control |
| **Ubicación** | `backend/core/views.py` → `MeView.put()` + `backend/core/serializers.py` → `UsuarioSerializer` |
| **Descripción** | `MeView.put` usa `UsuarioSerializer` que incluye `tipo`, `estado`, `activo` en `fields`. Un cliente autenticado puede enviar `{"tipo": "fabril"}` y volverse administrador de fábrica. |
| **Impacto** | **Total:** acceso a todos los endpoints `IsFabril`, panel admin, CRUD de inventario/compras/producción/ventas/usuarios. |
| **Prueba de concepto** | ```bash\ncurl -X PUT https://api.tujabones.com/api/auth/me/ \\\n  -H "Authorization: Bearer <token_cliente>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"tipo": "fabril"}'\n# → 200 OK, ahora el cliente es fabril\n``` |
| **Remediación** | 1. Crear `PerfilSerializer` con solo campos editables por el usuario: `nombre`, `apellido`, `telefono`, `direccion`, `ciudad`.\n2. En `MeView.put`, usar `PerfilSerializer`.\n3. `tipo`, `estado`, `activo` → solo modificables por `IsFabril` vía `/api/usuarios/{id}/` (ya protegido). |
| **Estado** | 🔴 **Abierto — P0** |

---

### S-02 — CRÍTICA: Auto-registro como `fabril`

| Campo | Valor |
|-------|-------|
| **OWASP** | A01:2021 – Broken Access Control |
| **Ubicación** | `backend/core/serializers.py` → `RegisterSerializer.fields` incluye `'tipo'` |
| **Descripción** | `RegisterSerializer` expone `tipo` en `fields`. Cualquiera puede registrarse con `{"tipo": "fabril"}` y obtener rol administrador inmediato. |
| **Impacto** | Igual que S-01: escalada vertical en el registro. |
| **Prueba de concepto** | ```bash\ncurl -X POST https://api.tujabones.com/api/auth/register/ \\\n  -H "Content-Type: application/json" \\\n  -d '{"nombre":"Atacante","correo":"atk@evil.com","password":"Pass123","tipo":"fabril"}'\n# → 201 Created, usuario con tipo=fabril\n``` |
| **Remediación** | 1. Quitar `tipo` de `RegisterSerializer.fields` (hardcodear `tipo='cliente'` en `create()`).\n2. `tipo` solo asignable por `IsFabril` vía `/api/usuarios/` o admin panel. |
| **Estado** | 🔴 **Abierto — P0** |

---

### S-03 — ALTA: `FormulaProductoViewSet` sin permisos

| Campo | Valor |
|-------|-------|
| **OWASP** | A01:2021 – Broken Access Control |
| **Ubicación** | `backend/produccion/views.py:44` → `class FormulaProductoViewSet` |
| **Descripción** | No define `permission_classes` → hereda `DEFAULT_PERMISSION_CLASSES = [IsAuthenticatedOrReadOnly]`. **Cualquier cliente autenticado** puede `POST/PUT/DELETE` fórmulas de producción. |
| **Impacto** | Manipulación de recetas, costos, producción. |
| **Remediación** | Añadir `permission_classes = [IsFabril]` (solo fabril CRUD) o `[IsFabrilOrReadOnly]` (GET público, escritura fabril). |
| **Estado** | 🔴 **Abierto — P1** |

---

### S-04 — ALTA: Usuarios bloqueados/inactivos pueden loguearse

| Campo | Valor |
|-------|-------|
| **OWASP** | A07:2021 – Identification and Authentication Failures |
| **Ubicación** | `backend/core/models.py` → `Usuario.estado`, `Usuario.activo` no validados en autenticación |
| **Descripción** | `TokenObtainPairView` (login) no verifica `usuario.estado == 'activo'` ni `usuario.activo == True`. Una cuenta `bloqueada` o `inactivo` obtiene tokens JWT válidos. |
| **Impacto** | Cuentas deshabilitadas por fraude, mora, seguridad siguen teniendo acceso. |
| **Remediación** | 1. Crear `CustomTokenObtainPairSerializer` que herede de `TokenObtainPairSerializer` y override `validate()`:\n```python\nclass CustomTokenObtainPairSerializer(TokenObtainPairSerializer):\n    def validate(self, attrs):\n        data = super().validate(attrs)\n        user = self.user\n        if not user.activo or user.estado != 'activo':\n            raise serializers.ValidationError('Cuenta deshabilitada')\n        return data\n```\n2. Usar en `auth_urls.py`: `path('login/', TokenObtainPairView.as_view(serializer_class=CustomTokenObtainPairSerializer))` |
| **Estado** | 🔴 **Abierto — P1** |

---

### S-05 — ALTA: Sin throttling / rate limiting en auth

| Campo | Valor |
|-------|-------|
| **OWASP** | A07:2021 – Identification and Authentication Failures |
| **Ubicación** | `backend/config/settings.py` → `REST_FRAMEWORK` sin `DEFAULT_THROTTLE_CLASSES` |
| **Descripción** | Endpoints `/api/auth/login/`, `/api/auth/token/refresh/`, `/api/auth/register/` expuestos a fuerza bruta y credential stuffing sin límite. |
| **Impacto** | Enumeração de usuarios, ataques de diccionario, DoS por consumo de recursos. |
| **Remediación** | En `REST_FRAMEWORK`:\n```python\nREST_FRAMEWORK = {\n    ...,\n    "DEFAULT_THROTTLE_CLASSES": [\n        "rest_framework.throttling.ScopedRateThrottle",\n    ],\n    "DEFAULT_THROTTLE_RATES": {\n        "auth": "10/minute",      # login\n        "register": "5/minute",   # registro\n        "refresh": "20/minute",   # refresh\n        "payment": "30/minute",   # futuros pagos\n    },\n}\n```\nY en vistas: `throttle_scope = 'auth'` / `'register'` / `'refresh'`. |
| **Estado** | 🔴 **Abierto — P1** |

---

### S-06 — ALTA: `FormulaProductoViewSet` sin permisos

| Campo | Valor |
|-------|-------|
| **OWASP** | A01:2021 – Broken Access Control |
| **Ubicación** | `backend/produccion/views.py:44` → `class FormulaProductoViewSet` |
| **Descripción** | No define `permission_classes` → hereda `DEFAULT_PERMISSION_CLASSES = [IsAuthenticatedOrReadOnly]`. **Cualquier cliente autenticado** puede `POST/PUT/DELETE` fórmulas de producción. |
| **Impacto** | Manipulación de recetas, costos, producción. |
| **Remediación** | Añadir `permission_classes = [IsFabril]` (solo fabril CRUD) o `[IsFabrilOrReadOnly]` (GET público, escritura fabril). |
| **Estado** | 🔴 **Abierto — P1** |

---

### S-07 — ALTA: Serializers de dinero/estado con `fields="__all__"` (permite fraude)

| Campo | Valor |
|-------|-------|
| **OWASP** | A01:2021 – Broken Access Control / A04:2021 – Insecure Design |
| **Ubicación** | `backend/ventas/serializers.py:13-18` (`PedidoSerializer`), `backend/ventas/serializers.py:39-42` (`PagoSerializer`), `backend/ventas/serializers.py:21-25` (`CarritoSerializer`) |
| **Descripción** | `fields="__all__"` expone **todos** los campos del modelo como escribibles. Un cliente puede: `POST /pedidos/ {estado:"confirmado", total:"0.01"}`, `POST /pagos/ {estado:"pagado"}`, `POST /carritos/ {precio_unitario:"0.01"}`. |
| **Impacto** | Fraude total: pedidos confirmados sin stock, pagados sin pagar, precios manipulados. |
| **Remediación** | 1. Serializers explícitos con `read_only_fields = ("estado", "total", "subtotal", "iva", "envio", "stock_descontado", "estado_pago", "metodo_pago")`.\n2. `PagoSerializer`: solo `id_pedido`, `metodo_pago`, `referencia`, `monto` escribibles; `estado`, `fecha_pago` read-only.\n3. `CarritoSerializer`: `precio_unitario`, `descuento_unitario` read-only (se toman de BD al crear). |
| **Estado** | 🔴 **Abierto — P0** |

---

### S-08 — ALTA: `numero_pedido` / `numero_orden` unique con `default=""` sin generar

| Campo | Valor |
|-------|-------|
| **OWASP** | A04:2021 – Insecure Design / A09:2021 – Security Logging and Monitoring Failures |
| **Ubicación** | `backend/ventas/models.py:10` (`numero_pedido`), `backend/produccion/models.py:152` (`numero_orden`) |
| **Descripción** | Campos `CharField(unique=True, default="")` sin lógica de generación. El 2º `Pedido` o `OrdenProduccion` falla con `IntegrityError` (duplicado `""`). No hay trazabilidad ni correlativo. |
| **Impacto** | **Bloquea creación de pedidos/ordenes tras el primero**. Error 500 visible al cliente en lugar de 400 explicativo. |
| **Remediación** | 1. Quitar `default=""`.\n2. Añadir `generate_numero_pedido()` / `generate_numero_orden()` en `save()` o `pre_save` signal (formato: `PED-YYYYMMDD-XXXX`).\n3. Índice único en BD ya existe; validar en serializer `validate_numero_pedido` que no venga en el body. |
| **Estado** | 🔴 **Abierto — P1** |

---

### S-09 — MEDIA: Logout solo local (sin blacklist server-side)

| Campo | Valor |
|-------|-------|
| **OWASP** | A07:2021 – Identification and Authentication Failures |
| **Ubicación** | `frontend/src/servicio/auth.ts` → `logout()` + `settings.py` sin `token_blacklist` |
| **Descripción** | `logout()` borra tokens en `AsyncStorage` pero el refresh token sigue válido en servidor hasta expiración (7 días). Si un atacante roba el refresh, puede usarlo indefinidamente. |
| **Remediación** | 1. `INSTALLED_APPS += ['rest_framework_simplejwt.token_blacklist']`\n2. `python manage.py migrate`\n3. `SIMPLE_JWT['ROTATE_REFRESH_TOKENS'] = True`, `BLACKLIST_AFTER_ROTATION = True`\n4. Endpoint `POST /api/auth/logout/` que reciba refresh y lo añada a blacklist:\n```python\nclass LogoutView(APIView):\n    permission_classes = [IsAuthenticated]\n    def post(self, request):\n        refresh = request.data.get('refresh')\n        if refresh:\n            token = RefreshToken(refresh)\n            token.blacklist()\n        return Response(status=204)\n```\n5. Frontend: llamar a `/api/auth/logout/` con refresh antes de borrar local. |
| **Estado** | 🟡 **Parcial — P2** |

---

### S-07 — MEDIA: Tokens en AsyncStorage (no cifrado)

| Campo | Valor |
|-------|-------|
| **OWASP** | A02:2021 – Cryptographic Failures |
| **Ubicación** | `frontend/src/servicio/api.ts` → `AsyncStorage.setItem('access_token', ...)` |
| **Descripción** | En web, `AsyncStorage` = `localStorage` (texto plano, accesible por XSS). En nativo, `AsyncStorage` no está cifrado (root/jailbreak lo lee). |
| **Remediación** | 1. Nativo: `expo-secure-store` (`SecureStore.setItemAsync`).\n2. Web: mantener `localStorage` pero mitigar XSS (CSP, sanitización).\n3. Implementar abstracción:\n```typescript\n// servicio/secureStorage.ts\nimport * as SecureStore from 'expo-secure-store';\nimport AsyncStorage from '@react-native-async-storage/async-storage';\nconst isWeb = Platform.OS === 'web';\nexport const setToken = (k, v) => isWeb ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v);\nexport const getToken = (k) => isWeb ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k);\nexport const removeToken = (k) => isWeb ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k);\n``` |
| **Estado** | 🟡 **Parcial — P2** |

---

### S-08 — MEDIA: Credenciales en archivos versionados

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `datos_sql.md:12` → `admin / <redactado>`\n`MemoriaEngram.md:74` → `DB_PASSWORD=<redactado>`\n`MemoriaEngram_backup.md:121` → `R2_SECRET_ACCESS_KEY=<redactado>` |
| **Descripción** | Archivos `.md` trackeados en Git exponen credenciales reales de BD y R2. |
| **Impacto** | Cualquiera con acceso al repo (público en GitLab/GitHub) tiene credenciales. |
| **Remediación** | 1. **Rotar YA:** cambiar `DB_PASSWORD` en PostgreSQL, regenerar keys R2 en Cloudflare.\n2. `git filter-repo --path datos_sql.md --path MemoriaEngram.md --path MemoriaEngram_backup.md --invert-paths` (purgar historial).\n3. Nunca commitear `.env` ni secretos en `.md`. Usar `.env.example` solo plantillas. |
| **Estado** | 🔴 **Abierto — P0 (URGENTE)** |

---

### S-09 — MEDIA: `SECRET_KEY` con fallback inseguro

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `backend/config/settings.py:27` → `os.getenv("SECRET_KEY", "clave-desarrollo-no-usar-en-produccion-cambiala")` |
| **Descripción** | Si `SECRET_KEY` no está en `.env` (ej. deploy fallido), Django usa la clave por defecto **conocida públicamente**. |
| **Remediación** | Cambiar a:\n```python\nSECRET_KEY = os.environ["SECRET_KEY"]  # KeyError si falta → falla al arrancar\n``` |
| **Estado** | 🟡 **Parcial — P1** |

---

### S-10 — MEDIA: `CORS_ALLOW_ALL_ORIGINS=True` en DEBUG

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `backend/config/settings.py:138-142` |
| **Descripción** | Si `DEBUG=True` en producción (error humano), **cualquier origen** puede llamar a la API con credenciales (cookies/JWT). |
| **Remediación** | 1. Forzar `DEBUG=False` en prod (variables de entorno).\n2. `CORS_ALLOW_ALL_ORIGINS = False` siempre.\n3. `CORS_ALLOWED_ORIGINS = [o.strip() for o in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",") if o.strip()]` |
| **Estado** | 🟡 **Parcial — P1** |

---

### S-11 — MEDIA: Cabeceras de seguridad ausentes

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `backend/config/settings.py` |
| **Faltantes** | `SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS`, `SECURE_HSTS_INCLUDE_SUBDOMAINS`, `SECURE_HSTS_PRELOAD`, `SECURE_CONTENT_TYPE_NOSNIFF`, `SECURE_REFERRER_POLICY`, `X_FRAME_OPTIONS`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `CSRF_TRUSTED_ORIGINS`, `Permissions-Policy` |
| **Remediación** | Ver sección 3.4 de [04-DEPLOYMENT.md](04-DEPLOYMENT.md#34-settingspy--cambios-para-producción). |
| **Estado** | 🟡 **Parcial — P1** |

---

### S-12 — MEDIA: `.env` con secretos reales en raíz (gitignored pero riesgo)

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `.env` (raíz, `.gitignore` correcto) |
| **Descripción** | `.env` existe con `DEBUG=True` y keys R2 reales. Riesgo de subida accidental (`git add .` descuidado). |
| **Remediación** | 1. Mantener `.gitignore`.\n2. Usar `git-secrets` o `pre-commit` hook que bloquee commits con patrones de secretos.\n3. En CI, escanear con `trufflehog` / `gitlab secret detection` (ya configurado). |
| **Estado** | 🟡 **Parcial — P2** |

---

### S-13 — BAJA: `ALLOWED_HOSTS` incluye emulador

| Campo | Valor |
|-------|-------|
| **OWASP** | A05:2021 – Security Misconfiguration |
| **Ubicación** | `backend/config/settings.py:32` → `ALLOWED_HOSTS = ["localhost", "127.0.0.1", "10.0.2.2"]` |
| **Descripción** | `10.0.2.2` es loopback del emulador Android. No debería estar en producción. |
| **Remediación** | `ALLOWED_HOSTS = [h.strip() for h in os.getenv("ALLOWED_HOSTS", "").split(",") if h.strip()]` |
| **Estado** | 🟢 **Bajo — P3** |

---

### S-14 — BAJA: Exposición de PII en `/api/usuarios/`

| Campo | Valor |
|-------|-------|
| **OWASP** | A01/A04:2021 |
| **Ubicación** | `core/serializers.py` → `UsuarioSerializer` expone `correo`, `telefono`, `direccion`, `ciudad`\n`core/views.py` → `UsuarioViewSet` lista TODOS sin paginación extra |
| **Descripción** | Rol `fabril` ve todos los usuarios con datos personales completos. Sin límite de paginación (usa default 20). |
| **Remediación** | 1. Serializer `UsuarioListSerializer` con menos campos para listado.\n2. `UsuarioDetailSerializer` completo para retrieve.\n3. Verificar paginación funciona (default 20 OK). |
| **Estado** | 🟢 **Bajo — P3** |

---

### S-15 — BAJA: `IsOwnerOrFabril` encadenamiento inseguro

| Campo | Valor |
|-------|-------|
| **OWASP** | A04:2021 – Insecure Design |
| **Ubicación** | `core/permissions.py:40-53` → `_owner_id()` accede `obj.id_pedido.id_usuario_id` sin `try/except` |
| **Descripción** | Si la FK `id_pedido` es `None` o relación rota, lanza `AttributeError` → 500 en lugar de 403/404. |
| **Remediación** | ```python\ndef _owner_id(self, obj):\n    try:\n        if getattr(obj, "id_usuario_id", None):\n            return obj.id_usuario_id\n        if getattr(obj, "id_pedido_id", None):\n            return obj.id_pedido.id_usuario_id\n        if getattr(obj, "id_venta_id", None):\n            return obj.id_venta.id_pedido.id_usuario_id\n    except (AttributeError, ObjectDoesNotExist):\n        pass\n    return None\n``` |
| **Estado** | 🟢 **Bajo — P3** |

---

## 3. Plan de Remediación Priorizado — **Actualizado con nueva numeración S-01..S-18**

| Sprint | Hallazgos | Esfuerzo |
|--------|-----------|----------|
| **Sprint 0 (Hoy — P0)** | S-01, S-02 (escalada/registro), **S-07 (serializers fraude)**, **S-08 (numeración)**, S-08-old → S-11 (credenciales + purge git), S-09 (SECRET_KEY fallback) | 6h ✅ **COMPLETADO** |
| **Sprint 1 (P1 — Auth/Acceso)** | S-03, S-04, S-05, **S-06 (FormulaProducto)**, S-10, S-11 | 8h ✅ **COMPLETADO** |
| **Sprint 2 (P2 — Tokens/Stock)** | S-09 (logout+blacklist), S-10 (secure store), S-12 | 6h ✅ **COMPLETADO (backend)** |
| **Sprint 3 (P3 — Config hardening)** | S-13, S-14, S-15, S-16, S-17, S-18 | 3h 🟡 Pendiente (S-11 rotación manual + frontend) |

> **Nota:** S-07 y S-08 son **nuevos hallazgos críticos** descubiertos al verificar el código real (no estaban en auditoría 2026-10-19). S-07 permite fraude total (escribir estado/total/precio). S-08 bloquea pedidos tras el primero.

---

## 4. Checklist de Hardening (Pre-Producción) — **Actualizado 2026-12-04 (Backend COMPLETADO)**

### Sprint 0 (P0 — Críticos) ✅ COMPLETADO
- [x] `RegisterSerializer` sin `tipo` escribible → `read_only_fields=("tipo",)` + hardcode `'cliente'` (S-02)
- [x] `MeView.put` usa `PerfilSerializer` (solo `nombre, apellido, telefono, direccion, ciudad`) (S-01)
- [x] **`PedidoSerializer`, `PagoSerializer`, `CarritoSerializer` con campos explícitos + `read_only_fields` dinero/estado** (S-07)
- [x] **`numero_pedido` / `numero_orden`: quitar `default=""` + generar correlativo en `save()`** (S-08)
- [x] `SECRET_KEY` sin fallback (`os.environ["SECRET_KEY"]`) (S-09)

### Sprint 1 (P1 — Auth/Acceso) ✅ COMPLETADO
- [x] `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` desde env
- [x] `CORS_ALLOW_ALL_ORIGINS=False` siempre
- [x] Throttling: `auth` 10/min, `register` 5/min, `refresh` 20/min (S-05)
- [x] `FormulaProductoViewSet` con `permission_classes = [IsFabril]` (S-06 → S-03)
- [x] `CustomTokenObtainPairSerializer` valida `usuario.activo` y `estado='activo'` (S-04)
- [x] Login devuelve `{access, refresh, usuario}` + claim `tipo` en JWT (P-01/P-06)
- [x] Register devuelve `{access, refresh, usuario}` contrato unificado (P-02)

### Sprint 2 (P2 — Tokens/Stock) ✅ COMPLETADO (backend)
- [x] `ROTATE_REFRESH_TOKENS=True`, `BLACKLIST_AFTER_ROTATION=True`, `token_blacklist` app (S-06)
- [x] Logout endpoint con blacklist `/auth/logout/` (S-06)
- [x] `select_for_update()` en descuento stock (pedido + venta) — evita sobrevenda (BUG-08)
- [x] `StockMateriaPrima.get_or_create()` + `Decimal` en compras (BUG-06, BUG-07)

### Sprint 3 (P3 — Config hardening) 🟡 PENDIENTE
- [ ] `SECURE_SSL_REDIRECT=True`, HSTS, `X_FRAME_OPTIONS=DENY`, cookies seguras (S-13)
- [ ] `IsOwnerOrFabril` defensivo (`try/except`) ✅ COMPLETADO (S-15)
- [ ] CSP básico en Django (`django-csp` o middleware custom)
- [ ] Rate limiting en nginx/Render (capa extra)
- [ ] Logs JSON estructurados + alertas en errores 5xx / auth fallidos
- [ ] Backup BD automatizado (Neon + pg_dump semanal a R2)
- [ ] Plan de respuesta a incidentes (runbook)
- [ ] `ProductoTerminado.id_imagen` FK a `ObjectStorage` para catálogo real (BUG-10)
- [ ] **Rotar credenciales** (DB, R2, JWT secret) + `git filter-repo` purge (S-11) — **ACCIÓN MANUAL REQUERIDA**
- [ ] Frontend: `expo-secure-store` en nativo, abstracción storage (S-10)

---

## 5. Referencias

- [OWASP Top 10 2021](https://owasp.org/Top10/)
- [Django Security Checklist](https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/)
- [DRF Throttling](https://www.django-rest-framework.org/api-guide/throttling/)
- [SimpleJWT Token Blacklist](https://django-rest-framework-simplejwt.readthedocs.io/en/latest/blacklist_app.html)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)