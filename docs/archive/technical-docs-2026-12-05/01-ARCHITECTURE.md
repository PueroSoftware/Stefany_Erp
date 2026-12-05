# Arquitectura del Sistema — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01

---

## 1. Visión general

```mermaid
flowchart TB
    subgraph Cliente["📱 Cliente (Expo RN / Web)"]
        FE[Frontend React Native + TypeScript]
        FE -->|Axios + JWT| API
    end

    subgraph Backend["🐍 Backend Django 6.0.8"]
        API[DRF API REST]
        AUTH[JWT Auth<br/>simplejwt]
        CORE[Core: Usuarios, R2]
        INV[Inventario]
        CMP[Compras]
        PRD[Producción]
        VTA[Ventas: Pedidos, Pagos, Envíos]
        ADM[Django Admin]
    end

    subgraph Pagos["💠 Payment Service (C#) - Propuesto"]
        PAY[ASP.NET Core API]
        PAY -->|SDK| MP[MercadoPago]
        PAY -->|SDK| PP[PayPal]
        PAY -->|SDK| ST[Stripe]
    end

    subgraph Datos["🗄️ Datos"]
        DB[(PostgreSQL<br/>TiendaSoap)]
        R2[(Cloudflare R2<br/>Imágenes)]
    end

    API --> AUTH
    API --> CORE & INV & CMP & PRD & VTA
    VTA -.->|Crear intent| PAY
    PAY -.->|Webhook HMAC| VTA
    CORE --> R2
    API --> DB
    PAY --> DB
    ADM --> DB
```

---

## 2. Monorepo

```
stefany_erp/
├── backend/                 # Django 6.0.8
│   ├── config/              # settings, urls, wsgi, asgi
│   ├── core/                # auth (JWT), usuarios, ObjectStorage (R2)
│   ├── inventario/          # materias primas, stock, movimientos
│   ├── compras/             # proveedores, compras, detalle
│   ├── produccion/          # productos terminados, formulas, ordenes
│   ├── ventas/              # pedidos, carrito, ventas, pagos, envios
│   ├── database/            # Erp_TiendaSoap.sql (dump BD)
│   ├── media_webp/          # espejo local de imágenes R2
│   ├── tests_api.py         # tests de integración API
│   └── manage.py
├── frontend/                # Expo SDK 57 + React 19 + TS
│   ├── src/
│   │   ├── pantallas/       # 16 pantallas (10 cliente + 6 fabril)
│   │   ├── navegacion/      # ContextoNavegacion + AppRoutes + BarraTabs
│   │   ├── servicio/        # api.ts, auth.ts, fabril.ts
│   │   ├── contexto/        # ContextoAuth
│   │   ├── tema/            # colores, tipografia, ThemeProvider
│   │   ├── componentes/     # Header, Card, Button, Input, Chips
│   │   ├── models/          # usuario.ts
│   │   └── hooks/           # useAuth
│   ├── assets/              # imágenes, fuentes
│   ├── app.json             # config Expo
│   ├── package.json
│   └── tsconfig.json
├── docs/                    # documentación unificada (esta carpeta)
├── .gitignore
├── .env.example             # plantilla backend
├── .env.example.frontend    # plantilla frontend
└── README.md
```

---

## 3. Backend — Apps Django

| App | Responsabilidad | Modelos clave | Permisos |
|-----|-----------------|---------------|----------|
| `core` | Auth, usuarios, storage R2 | `Usuario`, `ObjectStorage` | `IsFabril`, `IsFabrilOrReadOnly` |
| `inventario` | Materias primas, stock, mermas | `MateriaPrima`, `StockMateriaPrima`, `MovimientoStock`, `Categoria` | `IsFabril` |
| `compras` | Proveedores, compras, detalles | `Proveedor`, `Compra`, `DetalleCompra` | `IsFabril` |
| `produccion` | Productos, fórmulas, órdenes | `ProductoTerminado`, `FormulaProducto`, `OrdenProduccion`, `DetalleProduccion`, `Aroma`, `Color`, `Presentacion` | `IsFabrilOrReadOnly` (catálogo público) |
| `ventas` | E-commerce completo | `Pedido`, `Carrito`, `Venta`, `DetalleVenta`, `Pago`, `Envio`, `HistorialNavegacion` | `IsOwnerOrFabril` |

### Patrones usados
- **ViewSets + Router:** CRUD automático (`ModelViewSet` + `DefaultRouter`)
- **Serializers:** `ModelSerializer` con `read_only_fields` para campos de servidor
- **Permisos por objeto:** `IsOwnerOrFabril.has_object_permission` resuelve dueño via FK chain
- **Transacciones:** `transaction.atomic()` en descuento de stock (pedido confirmado, venta creada)
- **Validación servidor:** precios, totales, stock recalculados en backend (nunca se confía en frontend)

---

## 4. Frontend — Arquitectura Expo

### Capas
```
src/
├── pantallas/         # Componentes de página (Smart Components)
│   ├── Login.tsx
│   ├── Catalogo.tsx
│   ├── Carrito.tsx    # ← Placeholder (items = [])
│   ├── Checkout.tsx   # ← Placeholder (botón sin onPress)
│   └── ...
├── navegacion/        # Router propio (sin React Navigation)
│   ├── ContextoNavegacion.tsx  # Context + pila + hooks
│   ├── AppRoutes.tsx           # Resuelve pantalla por rol
│   └── BarraTabs.tsx           # Tabs inferiores
├── servicio/          # API Layer
│   ├── api.ts         # Axios + interceptores (Bearer, refresh 401)
│   ├── auth.ts        # login, register, fetchMe, logout
│   └── fabril.ts      # listar* para pantallas fabriles
├── contexto/          # Estado global React Context
│   └── ContextoAuth.tsx  # usuario, tipo, isAuthenticated, login/logout
├── tema/              # Design Tokens
│   ├── colores.ts     # Paleta (verde sabio, crema, miel, etc.)
│   ├── tipografia.ts  # Fuentes (Manuscrita + System), tamaños, pesos
│   └── ThemeProvider.tsx  # Context para consumir tokens
├── componentes/       # UI Primitives (no usados aún)
│   └── index.tsx      # Header, Card, ButtonPrimary, Input, Chips
├── models/            # Tipos TypeScript
│   └── usuario.ts
└── hooks/             # Re-exports
    └── useAuth.ts
```

### Flujo de datos (ej. Catálogo)
```
Usuario abre CatalogoScreen
    ↓
useEffect → fetchCatalogo()
    ↓
api.get('/storage/imagenes/?grupo=esencia')
    ↓
Interceptador añade Authorization: Bearer <token>
    ↓
Django ObjectStorageViewSet (IsFabrilOrReadOnly → GET público)
    ↓
Respuesta paginada {count, results: [...]}
    ↓
⚠️ BUG: setItems(data) en vez de setItems(data.results)
    ↓
FlatList renderiza 23 items (emoji 🧼, sin imagen real)
```

---

## 5. Autenticación & Autorización

### JWT (SimpleJWT)
| Config | Valor |
|--------|-------|
| `ACCESS_TOKEN_LIFETIME` | 1 hora |
| `REFRESH_TOKEN_LIFETIME` | 7 días |
| `USER_ID_FIELD` | `id_usuario` (PK custom) |
| `AUTH_HEADER_TYPES` | `Bearer` |
| `ROTATE_REFRESH_TOKENS` | `False` ⚠️ |
| `BLACKLIST_AFTER_ROTATION` | `False` ⚠️ |

### Endpoints auth
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login/` | `TokenObtainPairView` → `{access, refresh}` ⚠️ sin `usuario` |
| POST | `/api/auth/register/` | `RegisterView` → `{message, token, usuario}` ⚠️ contrato distinto |
| POST | `/api/auth/token/refresh/` | `TokenRefreshView` |
| GET/PUT | `/api/auth/me/` | `MeView` — perfil usuario autenticado |

### Roles
| Rol | `tipo` | Permisos |
|-----|--------|----------|
| `cliente` | `cliente` | Solo sus datos (`IsOwnerOrFabril`), catálogo público, carrito, pedidos |
| `fabril` | `fabril` | Todo (`IsFabril`), admin panel, CRUD todas las apps |

---

## 6. Base de Datos — PostgreSQL

- **Nombre:** `TiendaSoap`
- **Esquema:** `backend/database/Erp_TiendaSoap.sql` (24 tablas, 23 ENUMs, 1 trigger)
- **Migraciones Django:** también existen → **doble fuente de verdad** ⚠️
- **Conexión:** `dj-database-url` (instalado, no usado en `settings.py`)
- **Pooling:** `CONN_MAX_AGE` no configurado ⚠️

### ENUMs principales
```sql
metodo_pago: efectivo | transferencia | paypal | tarjeta | datafono
estado_pedido: pendiente | confirmado | en_proceso | listo | enviado | entregado | cancelado
estado_pago: confirmado | pendiente | fallido | reembolsado
tipo_envio: retiro | domicilio | correo | mensajeria
estado_envio: pendiente | enviado | entregado | cancelado | devuelto
```

---

## 7. Almacenamiento de Imágenes — Cloudflare R2

- **Bucket:** `tienda-soap-images`
- **Public URL:** `https://pub-xxx.r2.dev/`
- **Gestión:** `core.management.commands.sync_r2` (sincroniza `backend/media_webp/` → R2 → `ObjectStorage`)
- **API pública:** `GET /api/storage/imagenes/?grupo=esencia` (paginado, sin token)
- **Modelo:** `ObjectStorage` (clave_r2, url_publica, grupo, orden, tipo_contenido, tamano_bytes)

---

## 8. Frontend Web — Landing Page (Proyecto Separado)

> **NO es el frontend del ERP.** Es la web pública de la marca.

- **Repo:** `github.com/PueroSoftware/Tajmeel_Stefany`
- **Deploy:** Vercel → `https://tajmeel-stefany.vercel.app`
- **Tech:** HTML estático + Bootstrap 5.2.3 + JS vanilla
- **Páginas:** index, about, vcard1-4, galeria, Contacto, gracias
- **Problemas:** tienda externa (DNS muerto), formulario Netlify en Vercel (405), 7-19 MB assets

---

## 9. Comunicación Frontend ↔ Backend

```
┌─────────────┐     HTTPS + JWT      ┌─────────────┐
│   Expo App  │ ────────────────────► │  Django API │
│  (Axios)    │ ◄──────────────────── │  (DRF)      │
└─────────────┘   JSON Response      └─────────────┘
```

### Contrato actual (con bugs)
| Frontend llama a | Backend expone | Coincide? | Bug |
|------------------|----------------|-----------|-----|
| `POST /auth/login/` | `POST /api/auth/login/` | ✅ ruta | ❌ falta `usuario` en response |
| `POST /auth/register/` | `POST /api/auth/register/` | ✅ ruta | ❌ `{token}` vs `{access,refresh}` |
| `GET /storage/imagenes/` | `GET /api/storage/imagenes/` | ✅ ruta | ❌ paginada vs array |
| `GET /ventas/pedidos/` | `GET /api/ventas/pedidos/` | ✅ | OK (aislado por dueño) |

---

## 10. Despliegue (Objetivo)

| Componente | Plataforma | Estado |
|------------|------------|--------|
| Backend Django | Render (Docker) + Neon PostgreSQL | 📋 Planificado |
| Payment Service C# | Render Free (Docker) / Oracle Always Free | 📋 Propuesto (ADR-0003) |
| Frontend Expo Web | Vercel (static export) | 📋 Planificado |
| Frontend Expo Mobile | EAS Build → Play Store / App Store | 📋 Futuro |
| Imágenes | Cloudflare R2 | ✅ Funcional |
| BD PostgreSQL | Neon Free Tier (1 GB/proyecto, 20 GB total) | 📋 Planificado |

---

## 11. Decisiones Arquitectónicas (ADRs)

| ADR | Título | Estado |
|-----|--------|--------|
| [ADR-0001](adr/0001-navegacion-propia.md) | Navegación propia sin React Navigation | Aceptado |
| [ADR-0002](adr/0002-django-vs-express.md) | Django + PostgreSQL (no Express + MariaDB) | Aceptado |
| [ADR-0003](adr/0003-pasarela-csharp.md) | Pasarela de pago como microservicio C# | Propuesto |

---

## 12. Riesgos técnicos conocidos

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Doble fuente de verdad BD (SQL + migraciones) | Inconsistencia schema | Elegir migraciones Django como source of truth; no cargar `.sql` |
| Contratos API rotos (P-01..P-04) | Frontend no funciona | Fix prioritario antes de cualquier deploy |
| Escalada privilegios (S-01, S-02) | Seguridad crítica | Parchear `MeView.put` y `RegisterSerializer` YA |
| Sin throttling (S-05) | Fuerza bruta | Añadir `ScopedRateThrottle` en `REST_FRAMEWORK` |
| `BASE_URL` hardcodeada | Web/iOS no conectan | Variable `EXPO_PUBLIC_API_URL` + detección plataforma |
| Carrito/Checkout placeholders | No hay e-commerce | Implementar Zustand + POST `/pedidos/` + `/carritos/` |