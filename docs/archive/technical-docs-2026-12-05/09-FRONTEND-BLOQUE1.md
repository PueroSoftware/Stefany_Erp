# Frontend - Bloque 1: Base ejecutable + Red + Auth + Catálogo aromas

> **Estado:** ✅ COMPLETO (Fase 0-4 parcial)
> **Última actualización:** 2026-12-02

---

## Resumen de fases ejecutadas

| Fase | Descripción | Estado | Commit |
|---|---|---|---|
| **Fase 0** | Base ejecutable (app.json, .gitignore, .env, SDK 57, deps limpias, eslint flat) | ✅ | e20921a |
| **Fase 1** | Capa de red robusta (`api.ts`, `auth.ts`: refresh single-flight, timeout, evento expiración) | ✅ | e20921a |
| **Fase 2** | Contexto Auth + Login/Register (sin Alert, navegan por rol, validaciones inline) | ✅ | e20921a |
| **Fase 3** | Contratos de datos reales (PKs backend en `models/`, `fabril.ts` limpio, `keyExtractor` correctos) | ✅ | db90017 |
| **Fase 4** | Aromas ALOE-VERA/CEREZA + imágenes referenciales + sync R2 | ✅ | 79f5967 |

---

## Arquitectura de red (Fase 1)

```
┌─────────────────────────────────────────────────────────────────┐
│                        api.ts (Axios)                           │
├─────────────────────────────────────────────────────────────────┤
│  BASE_URL = Platform.select({ android: "10.0.2.2:8000",       │
│                              default: "localhost:8000" })      │
│                     + EXPO_PUBLIC_API_URL                       │
│  timeout: 15000                                                 │
│  Interceptor request:  Authorization: Bearer <access>           │
│  Interceptor response 401:                                     │
│    → refresco (instancia SIN interceptores)                     │
│    → single-flight con refreshPromise                           │
│    → guarda refresh SOLO si backend lo devuelve                 │
│    → emite window.dispatchEvent('sesion-expirada')             │
└─────────────────────────────────────────────────────────────────┘
```

### Contratos normalizados en `auth.ts`

| Endpoint backend | Respuesta cruda | Normalizado frontend |
|---|---|---|
| `POST /auth/login/` | `{access, refresh}` | `LoginResponse {access, refresh, usuario}` |
| `POST /auth/register/` | `{message, token, usuario}` | `LoginResponse {access: token, refresh, usuario}` |
| `GET /auth/me/` | `Usuario` | `fetchMe(): Promise<Usuario>` |

> **Fix crítico (Fase 2):** `setTokens()` se llama **ANTES** de `fetchMe()`, si no el `/auth/me/` viaja sin Authorization → 401.

---

## Modelos de datos (Fase 3)

Nuevos archivos en `frontend/src/models/`:

```
models/
├── paginacion.ts       # RespuestaPaginada<T> + extraerResultados()
├── producto.ts         # ProductoTerminado (id_producto, id_aroma, id_color, id_presentacion...)
├── pedido.ts           # Pedido (id_pedido, numero_pedido, id_usuario, metodo_pago, estado_pago...)
└── inventario.ts       # MateriaPrima (id_insumo), StockMateriaPrima (id_stock), Compra (id_compra)...
```

**Regla:** `fields = "__all__"` en serializers DRF → el JSON usa **nombres reales de PK** (`id_insumo`, no `id`). Los `keyExtractor` de FlatList ahora usan el campo correcto.

---

## Aromas + Imágenes R2 (Fase 4)

### Pipeline implementado

```
Aroma (BD)          assets/esencia/          sync_r2              Cloudflare R2           ObjectStorage (BD)
─────────────────────────────────────────────────────────────────────────────────────────────
Aroma.nombre        e_<slug>.png          →  WebP + upload   →  esencia/e_xxx.webp  →  grupo="esencia"
(id_aroma,          (1024x1024,                                                     url_publica
 descripcion)        estilo e_coco)                                                    pública
```

### Management command: `seed_aromas`

```bash
# Dry-run
python manage.py seed_aromas --dry-run

# Real (idempotente: get_or_create sobre nombre único)
python manage.py seed_aromas

# Desde archivo JSON
python manage.py seed_aromas --file produccion/data/aromas.json
```

### Sync R2

```bash
# Solo grupo esencia (dry-run)
python manage.py sync_r2 --dry-run --grupo esencia

# Real
python manage.py sync_r2 --grupo esencia
```

### Resultado actual (2026-12-02)

| Aroma | id_aroma | Clave R2 | URL pública |
|---|---|---|---|
| ALOE-VERA | 22 | `esencia/e_aloe-vera.webp` | `https://pub-8892b0ff54a14d2e91c70f633f3d6d6a.r2.dev/esencia/e_aloe-vera.webp` |
| CEREZA | 23 | `esencia/e_cereza.webp` | `https://pub-8892b0ff54a14d2e91c70f633f3d6d6a.r2.dev/esencia/e_cereza.webp` |

> **⚠️ Pendiente:** Bucket R2 necesita **Public access** habilitado en Cloudflare Dashboard → Settings → Public access. Actualmente devuelve 403.

---

## Verificaciones automatizadas

```bash
cd frontend
npx tsc --noEmit          # TypeScript strict: 0 errores
npm run lint              # ESLint 9 flat config: 0 errors (8 warnings pre-existentes)
```

---

## Próximos pasos (Fase 4 completa → Fase 5)

1. **Catálogo real** (`Catalogo.tsx`):
   - Consumir `/produccion/productos-terminados/` (paginado DRF)
   - Unir con imágenes de `ObjectStorage` por `id_aroma`/`id_color`/`id_presentacion`
   - Filtros por grupo, aroma, presentación
   - `keyExtractor: p.id_producto`

2. **Carrito + Checkout** (Zustand persist + transacción backend)

3. **Dashboard Fabril** (listas inventario/compras/producción/ventas ya tipadas)

---

## Comandos útiles desarrollo

```bash
# Backend
cd backend
.venv/bin/python manage.py runserver 0.0.0.0:8000
.venv/bin/python manage.py seed_aromas --dry-run
.venv/bin/python manage.py sync_r2 --dry-run --grupo esencia

# Frontend
cd frontend
npx expo start --web
npx tsc --noEmit
npm run lint

# DB local (Docker)
docker run -d --name stefany-postgres \
  -e POSTGRES_DB=TiendaSoap -e POSTGRES_USER=tiendasoap -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -p 5433:5432 postgres:16-alpine
# $DB_PASSWORD se define en .env (ignorado por Git). Nunca escribir el valor aquí.
```