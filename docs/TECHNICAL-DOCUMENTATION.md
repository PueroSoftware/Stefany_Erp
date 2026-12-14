# Documentación Técnica Consolidada — ERP TiendaSoap

> **Versión:** 0.9.0 | **Fecha:** 2026-12-05  
> **Fuente:** Consolidación de todos los docs técnicos previos (01-ARCHITECTURE, 02-DATA-MODEL, 03-API, 04-DEPLOYMENT, 05-SECURITY, 06-TESTING, 07-PAYMENTS, 08-ROADMAP, 09-FRONTEND-BLOQUE1, CHANGELOG, README, ADRs)  
> **Estado:** ✅ Backend fabril+ventas + BD radiografiada listos para producción | Frontend Bloque 1 completado  
> **Stack:** Django 6.0.8 + DRF 3.17 + PostgreSQL 16 (Docker) + Expo SDK 57 + React Native 0.81 + TypeScript 5.x

---

## Índice

1. [Arquitectura del Sistema](#1-arquitectura-del-sistema)
2. [Monorepo y Estructura](#2-monorepo-y-estructura)
3. [Backend — Apps Django](#3-backend--apps-django)
4. [Frontend — Arquitectura Expo](#4-frontend--arquitectura-expo)
5. [Autenticación y Autorización](#5-autenticación-y-autorización)
6. [Base de Datos — PostgreSQL](#6-base-de-datos--postgresql)
7. [Almacenamiento de Imágenes — Cloudflare R2](#7-almacenamiento-de-imágenes--cloudflare-r2)
8. [API — Referencia de Endpoints](#8-api--referencia-de-endpoints)
9. [Despliegue — Render + Neon + Vercel](#9-despliegue--render--neon--vercel)
10. [Seguridad — Hallazgos y Remediación](#10-seguridad--hallazgos-y-remediación)
11. [Testing — Estrategia y Cobertura](#11-testing--estrategia-y-cobertura)
12. [Pasarela de Pagos — Django ↔ C#](#12-pasarela-de-pagos--django--c)
13. [Roadmap y Estado Actual](#13-roadmap-y-estado-actual)
14. [Frontend — Bloque 1: Fundamentos](#14-frontend--bloque-1-fundamentos)
15. [Decisiones Arquitectónicas (ADRs)](#15-decisiones-arquitectónicas-adrs)
16. [Changelog](#16-changelog)
17. [Comandos de Desarrollo](#17-comandos-de-desarrollo)

---

## 1. Arquitectura del Sistema

```mermaid
flowchart TB
    subgraph Cliente["📱 Cliente (Expo RN / Web)"]
        FE[Frontend React Native + TypeScript]
        FE -->|Axios + JWT| API
    end

    subgraph Backend["🐍 Backend Django 6.0.8"]
        API[DRF API REST]
        AUTH[JWT Auth<br/>simplejwt + blacklist]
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

## 2. Monorepo y Estructura

```
stefany_erp/
├── backend/                 # Django 6.0.8
│   ├── config/              # settings, urls, wsgi, asgi
│   ├── core/                # auth (JWT), usuarios, ObjectStorage (R2)
│   ├── inventario/          # materias primas, stock, movimientos
│   ├── compras/             # proveedores, compras, detalle
│   ├── produccion/          # productos terminados, formulas, ordenes
│   ├── ventas/              # pedidos, carrito, ventas, pagos, envios
│   ├── database/            # Erp_TiendaSoap.sql (dump BD pg_dump --schema-only)
│   ├── media_webp/          # espejo local de imágenes R2
│   ├── tests_api.py         # 29 tests integración API
│   └── manage.py
├── frontend/                # Expo SDK 57 + React 19 + TS
│   ├── src/
│   │   ├── pantallas/       # 16 pantallas (10 cliente + 6 fabril)
│   │   ├── navegacion/      # ContextoNavegacion + AppRoutes + BarraTabs
│   │   ├── servicio/        # api.ts, auth.ts, fabril.ts, pagos.ts
│   │   ├── contexto/        # ContextoAuth
│   │   ├── tema/            # colores, tipografia, ThemeProvider
│   │   ├── componentes/     # Header, Card, Button, Input, Chips
│   │   ├── models/          # usuario.ts, paginacion.ts, producto.ts, pedido.ts, inventario.ts
│   │   └── hooks/           # useAuth
│   ├── assets/              # imágenes, fuentes
│   ├── app.json             # config Expo
│   ├── package.json
│   └── tsconfig.json
├── docs/                    # documentación unificada
│   ├── TECHNICAL-DOCUMENTATION.md  # ← ESTE ARCHIVO (fuente única)
│   ├── bitacora/            # registro cronológico mensual (NO técnico)
│   ├── archive/             # histórico (ApuntesDocentes_Back.md, MemoriaEngram.md, etc.)
│   └── adr/                 # ADR-0001..0003
├── docker-compose.yml       # PostgreSQL 16 + volumen nombrado + restart unless-stopped
├── .env.example             # plantilla backend
├── .env.example.frontend    # plantilla frontend
├── .gitignore
└── README.md                # índice + quickstart
```

### Archivos de configuración clave

| Archivo | Propósito |
|---------|-----------|
| `docker-compose.yml` | Levanta PostgreSQL 16 reproducible (`stefany-postgres`, puerto 5433, volumen `stefany-pgdata`) |
| `.env.example` | Plantilla variables backend (SECRET_KEY, DB_*, R2_*, CORS, JWT) |
| `.env.example.frontend` | Plantilla variables frontend (`EXPO_PUBLIC_API_URL`) |
| `backend/database/Erp_TiendaSoap.sql` | **Radiografía exacta** de la BD real (generada con `pg_dump --schema-only`, 2726 líneas, 39 tablas, 144 índices, 6 CHECK, 8 GENERATED) |

---

## 3. Backend — Apps Django

### 3.1 Resumen de apps

| App | Responsabilidad | Modelos clave | Permisos |
|-----|-----------------|---------------|----------|
| `core` | Auth, usuarios, storage R2 | `Usuario`, `ObjectStorage` | `IsFabril`, `IsFabrilOrReadOnly` |
| `inventario` | Materias primas, stock, mermas | `MateriaPrima`, `StockMateriaPrima`, `MovimientoStock`, `Categoria` | `IsFabril` |
| `compras` | Proveedores, compras, detalles | `Proveedor`, `Compra`, `DetalleCompra` | `IsFabril` |
| `produccion` | Productos, fórmulas, órdenes | `ProductoTerminado`, `FormulaProducto`, `OrdenProduccion`, `DetalleProduccion`, `Aroma`, `Color`, `Presentacion` | `IsFabrilOrReadOnly` (catálogo público) |
| `ventas` | E-commerce completo | `Pedido`, `Carrito`, `Venta`, `DetalleVenta`, `Pago`, `Envio`, `HistorialNavegacion` | `IsOwnerOrFabril` |

### 3.2 Patrones usados

- **ViewSets + Router:** CRUD automático (`ModelViewSet` + `DefaultRouter`)
- **Serializers:** `ModelSerializer` con `read_only_fields` para campos de servidor
- **Permisos por objeto:** `IsOwnerOrFabril.has_object_permission` resuelve dueño via FK chain
- **Transacciones:** `transaction.atomic()` + `select_for_update()` en descuento de stock (pedido confirmado, venta creada)
- **Validación servidor:** precios, totales, stock recalculados en backend (nunca se confía en frontend)
- **GeneratedField:** 8 columnas persistidas en PostgreSQL (subtotales, márgenes, totales) — filtrables/ordenables en BD
- **CHECK constraints:** 6 restricciones a nivel BD (estados válidos, movimiento_stock uno solo)
- **Índices:** 79 índices de negocio (kardex, pedidos, stock, producción, ventas, envíos, pagos)

### 3.3 Migraciones aplicadas (19 totales)

| App | Migraciones | Descripción clave |
|-----|-------------|-------------------|
| `core` | 0001..0002 | Usuario custom, ObjectStorage |
| `inventario` | 0001..0004 | Materias primas, stock, movimientos, merma, **D1-D4: generated fields, fechas nullable, índices** |
| `compras` | 0001..0002 | Proveedores, compras, **D1-D4: DetalleCompra.subtotal GENERATED, ruc_ci nullable+unique, fecha_recepcion nullable** |
| `produccion` | 0001..0006 | Productos, fórmulas, órdenes, fases, merma, seguimiento, **D1-D4: generated fields, auto_now, fechas nullable, índices, CHECK constraints** |
| `ventas` | 0001..0005 | Pedidos, carrito, ventas, pagos, envíos, **D1-D4: generated fields, fechas nullable, índices, stock_devuelto** |
| `token_blacklist` | 0001..0013 | SimpleJWT blacklist (rotación + logout server-side) |

---

## 4. Frontend — Arquitectura Expo

### 4.1 Capas

```
src/
├── pantallas/         # Componentes de página (Smart Components)
│   ├── Login.tsx
│   ├── Register.tsx
│   ├── Inicio.tsx          # Hero + CarouselAromas + CTA → catalogo
│   ├── Catalogo.tsx        # Grid 2 cols: productos reales (GET /produccion/productos-terminados/catalogo/)
│   ├── DetalleProducto.tsx # Parámetros + contador cantidad + grilla aromas (cantidad × aromas_por_unidad)
│   ├── Carrito.tsx         # Zustand store real: +/-, 🗑, total, checkout
│   ├── Checkout.tsx        # POST /ventas/pedidos/ + líneas carrito
│   ├── Confirmacion.tsx    # GET pedido por numero_pedido, resumen + items + totales
│   ├── Pago.tsx            # Declaración pago (transferencia/efectivo/tarjeta) → POST /ventas/pagos/
│   ├── Entrega.tsx         # Tracking/envío (GET /ventas/envios/)
│   ├── Historial.tsx       # GET /ventas/pedidos/ paginado, estado badge, total
│   ├── Perfil.tsx
│   ├── PantallaFabril.tsx
│   ├── InventarioScreen.tsx
│   ├── ComprasScreen.tsx
│   ├── ProduccionScreen.tsx
│   ├── VentasScreen.tsx
│   └── UsuariosScreen.tsx
├── navegacion/        # Router propio (sin React Navigation)
│   ├── ContextoNavegacion.tsx  # Context + pila + hooks (navegar, reemplazar, volver)
│   ├── AppRoutes.tsx           # Resuelve pantalla por rol (cliente/fabril)
│   └── BarraTabs.tsx           # Tabs inferiores (Inicio, Catalogo, Carrito, Historial, Perfil)
├── servicio/          # API Layer
│   ├── api.ts         # Axios + interceptores (Bearer, refresh 401 single-flight, timeout 15s)
│   ├── auth.ts        # login, register, fetchMe, logout, normalizarSesion
│   ├── fabril.ts      # listar* para pantallas fabriles (tipado estricto)
│   └── pagos.ts       # (pendiente) crearCheckout, consultarEstado
├── contexto/          # Estado global React Context
│   ├── ContextoAuth.tsx  # usuario, tipo, isAuthenticated, login/logout, fetchMe
│   └── CarritoStore.ts   # Zustand + AsyncStorage persistente (carrito comercial)
├── tema/              # Design Tokens
│   ├── colores.ts     # Paleta (verde sabio #6B8E5C, crema #F5F0E1, miel #D4A843, etc.)
│   ├── tipografia.ts  # Fuentes (Manuscrita: 'Satisfy' + System), tamaños, pesos
│   └── ThemeProvider.tsx  # Context para consumir tokens
├── componentes/       # UI Primitives
│   ├── index.tsx      # Header, Card, ButtonPrimary, Input, Chips
│   └── imagenProducto.ts # Mapa producto → require() asset local (p_100gr.png, etc.)
├── models/            # Tipos TypeScript (contratos backend reales)
│   ├── usuario.ts
│   ├── paginacion.ts       # RespuestaPaginada<T> + extraerResultados()
│   ├── producto.ts         # ProductoCatalogo, ItemCarrito, Aroma, CatalogoResponse, ProductoTerminado
│   ├── pedido.ts           # Pedido (id_pedido, numero_pedido, id_usuario, metodo_pago, estado_pago...)
│   └── inventario.ts       # MateriaPrima (id_insumo), StockMateriaPrima (id_stock), Compra (id_compra)...
└── hooks/             # Re-exports
    └── useAuth.ts
```

### 4.2 Flujo de datos (ej. Catálogo Comercial)

```
Usuario abre CatalogoScreen (cliente logueado)
    ↓
useEffect → fetchCatalogo(page=1)
    ↓
api.get('/produccion/productos-terminados/catalogo/?page=1')
    ↓
Interceptador añade Authorization: Bearer <token> (si hay sesión)
    ↓
Django ProductoTerminadoViewSet.catalogo (IsFabrilOrReadOnly → GET público)
    ↓
Queryset: .select_related("peso","color").prefetch_related("aromas_permitidos__id_aroma").filter(activo=True)
    ↓
Serializer: ProductoCatalogoSerializer (sin precio_costo, sin stock_reservado)
    ↓
Respuesta paginada {count, next, previous, results: ProductoCatalogo[]}
    ↓
setProductos(data.results)
    ↓
FlatList grid 2 cols: Image source={imagenProducto(item)} + nombre + chips tipo/peso + precio verde
    ↓
Tap → navegar("detalleProducto", { producto: item })
```

### 4.3 Navegación (custom, sin React Navigation)

```typescript
// ContextoNavegacion.tsx — API
interface NavegacionContext {
  pantalla: string;
  parametros: Record<string, any>;
  pila: { pantalla: string; parametros?: any }[];
  navegar: (pantalla: string, parametros?: any) => void;
  reemplazar: (pantalla: string, parametros?: any) => void;
  volver: () => void;
  reset: () => void;
}

// AppRoutes.tsx — Resuelve por rol
const routesCliente = { catalogo, detalleProducto, carrito, checkout, confirmacion, historial, perfil };
const routesFabril = { inventario, compras, produccion, ventas, usuarios, dashboard };
```

---

## 5. Autenticación y Autorización

### 5.1 JWT (SimpleJWT) — Configuración Producción

| Config | Valor |
|--------|-------|
| `ACCESS_TOKEN_LIFETIME` | 15 min (producción) / 1h (dev) |
| `REFRESH_TOKEN_LIFETIME` | 7 días |
| `USER_ID_FIELD` | `id_usuario` (PK custom) |
| `AUTH_HEADER_TYPES` | `Bearer` |
| `ROTATE_REFRESH_TOKENS` | `True` |
| `BLACKLIST_AFTER_ROTATION` | `True` |

### 5.2 Endpoints Auth

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/login/` | `CustomTokenObtainPairView` → `{access, refresh, usuario}` | No |
| POST | `/api/auth/register/` | `RegisterView` → `{access, refresh, usuario}` (tipo hardcodeado 'cliente') | No |
| POST | `/api/auth/token/refresh/` | `TokenRefreshView` (rota refresh si configurado) | No |
| GET | `/api/auth/me/` | Perfil usuario actual | Sí |
| PUT | `/api/auth/me/` | Actualizar perfil (`PerfilSerializer`: solo nombre, apellido, telefono, direccion, ciudad) | Sí |
| POST | `/api/auth/logout/` | Blacklist refresh token (`LogoutView`) | Sí |

### 5.3 Roles y Permisos

| Rol | `tipo` | Permisos |
|-----|--------|----------|
| `cliente` | `cliente` | Solo sus datos (`IsOwnerOrFabril`), catálogo público, carrito, pedidos |
| `fabril` | `fabril` | Todo (`IsFabril`), admin panel, CRUD todas las apps |

### 5.4 Matriz de Permisos (Resumen)

| Endpoint | Cliente | Fabril |
|----------|---------|--------|
| `POST /pedidos/`, `/carritos/` | ✅ (propios) | ✅ |
| `PATCH /pedidos/{id}/ estado=confirmado` | ❌ 403 | ✅ |
| `POST /produccion/sp/registrar-produccion/` | ❌ 403 | ✅ |
| `POST /compras/sp/registrar-compra/` | ❌ 403 | ✅ |
| `POST /ventas/ventas/`, `POST /ventas/detalleventa/` | ❌ 403 | ✅ |
| `PATCH /pagos/{id}/ estado=confirmado` | ❌ 403 | ✅ |
| `PATCH /envios/{id}/` | ❌ 403 | ✅ |
| `GET /storage/imagenes/` (público) | ✅ | ✅ |

---

## 6. Base de Datos — PostgreSQL

### 6.1 Estado Actual (Radiografía Real)

| Métrica | Valor |
|---------|-------|
| Motor | PostgreSQL 16 (Docker) |
| Base de datos | `TiendaSoap` |
| Tablas | **39** (incluye `django_*`, `token_blacklist`, catálogos `aroma/color/presentacion`, `objectstorage`) |
| Migraciones Django | **19** aplicadas (todas `[X]`) |
| CHECK constraints | **6** (`ck_movimiento_stock_uno_solo`, `ck_detalle_fase_estado`, `ck_merma_tipo`, `ck_merma_motivo`, únicas implícitas) |
| Índices | **144** (79 de negocio + 65 automáticos PK/FK) |
| Columnas `GENERATED ALWAYS AS (STORED)` | **8** |
| Tablas con `auto_now=True` | 1 (`ProductoTerminado.fecha_actualizacion`) |

### 6.2 Columnas GENERATED ALWAYS AS (STORED) — 8 total

| Tabla | Columna | Expresión | Tipo | Uso |
|-------|---------|-----------|------|-----|
| `detalle_compra` | `subtotal` | `cantidad * precio_unitario` | `numeric(10,2)` | Filtro/agregación en BD |
| `stock_materia_prima` | `cantidad_total` | `cantidad_disponible + cantidad_reservada` | `numeric(10,2)` | Alertas de stock |
| `producto_terminado` | `stock_total` | `stock_disponible + stock_reservado` | `integer` | Dashboard stock |
| `producto_terminado` | `margen_ganancia` | `CASE WHEN precio_costo>0 THEN (precio_venta-precio_costo)*100/precio_costo ELSE 0 END` | `numeric(5,2)` | Rentabilidad |
| `carrito` | `subtotal` | `cantidad * (precio_unitario - descuento_unitario)` | `numeric(10,2)` | Totales pedido |
| `detalle_venta` | `subtotal` | `cantidad * (precio_unitario - descuento_unitario)` | `numeric(10,2)` | Contabilidad |
| `detalle_venta` | `ganancia_bruta` | `(precio_unitario - descuento_unitario) - costo_unitario` | `numeric(10,2)` | Margen unitario |
| `detalle_venta` | `margen_porcentaje` | `CASE WHEN costo_unitario>0 THEN ((precio_unitario-descuento_unitario-costo_unitario)*100/costo_unitario) ELSE 0 END` | `numeric(5,2)` | Rentabilidad venta |

> **Ventaja:** Se pueden filtrar, ordenar y agregar **directamente en SQL** (`WHERE subtotal > 100`, `ORDER BY margen_porcentaje DESC`, `SUM(subtotal)`). En Django: `DetalleVenta.objects.filter(subtotal__gt=100)` funciona nativo.

### 6.3 CHECK Constraints a Nivel BD (6 total)

| Constraint | Tabla | Regla |
|------------|-------|-------|
| `ck_movimiento_stock_uno_solo` | `movimiento_stock` | Exactamente uno de `id_insumo` / `id_producto` no nulo |
| `ck_detalle_fase_estado` | `detalle_fase_produccion` | `estado` ∈ (pendiente, en_proceso, completada, pausada, cancelada) |
| `ck_merma_tipo` | `merma_produccion` | `tipo_merma` ∈ (insumo, producto, material_empaque) |
| `ck_merma_motivo` | `merma_produccion` | `motivo` ∈ (calidad, exceso, derrame, caducidad, defecto, mal_manejo) |
| `uq_stock_insumo_lote` | `stock_materia_prima` | Unique(`id_insumo`, `lote`) — implícito CHECK de unicidad |
| `uq_*` (varios) | Múltiples | Unique constraints en PKs, FKs, campos únicos |

### 6.4 Índices de Rendimiento (79 de negocio + 65 automáticos = 144 total)

| Módulo | Índices clave |
|--------|---------------|
| **inventario** | `movimiento_stock(tipo_movimiento,motivo)`, `(referencia_tabla,referencia_id)`, `fecha_movimiento`; `stock_materia_prima(fecha_vencimiento)`, `estado` |
| **compras** | `compra_materia_prima(fecha_compra)`, `id_proveedor`, `estado`; `detalle_compra(id_compra)`, `id_insumo`, `lote` |
| **produccion** | `orden_produccion(estado)`, `fecha_programada`; `detalle_fase_produccion(estado)`, `(fecha_inicio,fecha_fin)`; `merma_produccion(fecha_registro)`, `(tipo_merma,motivo)`; `producto_terminado(stock_disponible)`, `activo`, `tipo`; `seguimiento_produccion(lote_produccion)`, `estado_actual` |
| **ventas** | `pedido(estado)`, `fecha_pedido`, `estado_pago`; `envio(estado)`, `fecha_envio`; `pago(estado)`, `fecha_pago`; `venta(fecha_venta)`, `tipo_venta`, `vendedor` |

> Sin estos índices, listados y reportes harían *sequential scan* desde el primer volumen real.

### 6.5 ENUMs / Choices (en modelos Django, no ENUM nativos PG)

> La BD **no usa ENUM nativos** (eliminados para flexibilidad). Las restricciones de dominio están en:
> - **Django**: `CharField(choices=...)` + validación en serializers/forms
> - **BD**: `CHECK` constraints donde aplica (fases, mermas, movimiento_stock)

| Campo | Modelo | Valores válidos | Validación BD |
|-------|--------|-----------------|---------------|
| `tipo_usuario` | `Usuario.tipo` | cliente, fabril | — |
| `estado_usuario` | `Usuario.estado` | activo, inactivo, bloqueado | — |
| `estado_pedido` | `Pedido.estado` | pendiente, confirmado, en_proceso, listo, enviado, entregado, cancelado | — |
| `metodo_pago` | `Pedido.metodo_pago`, `Pago.metodo_pago` | efectivo, transferencia, paypal, tarjeta, datafono | — |
| `estado_pago_pedido` | `Pedido.estado_pago` | pendiente, pagado, parcial, fallido, reembolsado | — |
| `estado_pago` | `Pago.estado` | confirmado, pendiente, fallido, reembolsado | — |
| `tipo_venta` | `Venta.tipo_venta` | online, presencial, whatsapp, instagram | — |
| `tipo_envio` | `Envio.tipo_envio` | retiro, domicilio, correo, mensajeria | — |
| `estado_envio` | `Envio.estado` | pendiente, enviado, entregado, cancelado, devuelto | — |
| `tipo_movimiento` | `MovimientoStock.tipo_movimiento` | entrada, salida, ajuste, transferencia | — |
| `motivo_movimiento` | `MovimientoStock.motivo` | compra, produccion, venta, ajuste, perdida, devolucion, inicial, alerta | — |
| `estado_stock` | `StockMateriaPrima.estado` | disponible, agotado, vencido, reservado | — |
| `estado_compra` | `CompraMateriaPrima.estado` | pendiente, recibida, cancelada, parcial | — |
| `estado_orden` | `OrdenProduccion.estado` | planificada, en_proceso, completada, cancelada, pausada | — |
| `prioridad_orden` | `OrdenProduccion.prioridad` | baja, normal, alta, urgente | — |
| `estado_fase` | `DetalleFaseProduccion.estado` | pendiente, en_proceso, completada, pausada, cancelada | **CHECK `ck_detalle_fase_estado`** |
| `tipo_merma` | `MermaProduccion.tipo_merma` | insumo, producto, material_empaque | **CHECK `ck_merma_tipo`** |
| `motivo_merma` | `MermaProduccion.motivo` | calidad, exceso, derrame, caducidad, defecto, mal_manejo | **CHECK `ck_merma_motivo`** |
| `tipo_categoria` | `CategoriaMateria.tipo` | base, aroma, color, aditivo, molde, empaque | — |
| `unidad_medida` | `MateriaPrima.unidad_medida` | kg, gr, ml, lt, unidad | — |

### 6.6 Diccionario de Tablas (39 tablas)

#### 6.6.1 Auth & Usuarios (`core`)
| Tabla | PK | Descripción |
|-------|----|-------------|
| `usuario` | `id_usuario` | Usuario custom (AbstractBaseUser), `correo` = USERNAME_FIELD, `tipo` (cliente/fabril), `estado` (activo/inactivo/bloqueado), `activo`, `is_staff`, `is_superuser` + groups/permissions |
| `objectstorage` | `id_archivo` | Catálogo imágenes R2: `clave_r2` (unique), `url_publica`, `grupo`, `orden`, `tipo_contenido`, `tamano_bytes`, `activo` |

#### 6.6.2 Inventario (`inventario`)
| Tabla | PK | Descripción |
|-------|----|-------------|
| `categoria_materia` | `id_categoria` | Clasificación materias primas: `nombre`, `descripcion`, `tipo` (base/aroma/color/aditivo/molde/empaque), `activo` — unique(`nombre`,`tipo`) |
| `materia_prima` | `id_insumo` | Insumos: `nombre`, `id_categoria` FK, `unidad_medida` (kg/gr/ml/lt/unidad), `stock_minimo`, `stock_maximo`, `precio_promedio`, `observaciones`, `fecha_creacion`, `activo` |
| `stock_materia_prima` | `id_stock` | **Lotes de stock**: `id_insumo` FK, `lote`, `cantidad_disponible`, `cantidad_reservada`, `cantidad_total` **(GENERATED)**, `fecha_entrada`, `fecha_vencimiento` (nullable), `precio_compra`, `ubicacion`, `estado` (disponible/agotado/vencido/reservado), `activo` — unique(`id_insumo`,`lote`), índices en `fecha_vencimiento`, `estado` |
| `movimiento_stock` | `id_movimiento` | **Kardex unificado** (insumos + productos): `id_insumo` FK (nullable), `id_producto` FK (nullable), `tipo_movimiento` (entrada/salida/ajuste/transferencia), `cantidad`, `stock_anterior`, `stock_nuevo`, `fecha_movimiento`, `motivo` (compra/produccion/venta/ajuste/perdida/devolucion/inicial/alerta), `referencia_id`, `referencia_tabla`, `observaciones`, `usuario_registro` — CHECK `ck_movimiento_stock_uno_solo` (exactamente uno de id_insumo/id_producto), índices en `(tipo_movimiento,motivo)`, `(referencia_tabla,referencia_id)`, `fecha_movimiento` |
| `merma_stock` | `id_merma_stock` | Mermas de stock detectadas: `id_insumo` FK, `cantidad`, `fecha_vencimiento` (nullable), `fecha_deteccion`, `motivo`, `responsable`, `observaciones`, `procesado`, `fecha_procesamiento` (nullable) |

#### 6.6.3 Compras (`compras`)
| Tabla | PK | Descripción |
|-------|----|-------------|
| `proveedor` | `id_proveedor` | `nombre`, `ruc_ci` (unique, nullable), `contacto`, `telefono`, `email`, `direccion`, `fecha_registro`, `estado` (activo/inactivo), `activo` |
| `compra_materia_prima` | `id_compra` | `id_proveedor` FK, `numero_factura` (unique), `tipo_factura` (factura/recibo/nota_venta/boleta), `fecha_compra`, `fecha_recepcion` (nullable), `subtotal`, `iva`, `descuento`, `total`, `estado` (pendiente/recibida/cancelada/parcial), `observaciones`, `documento_url`, `fecha_registro` |
| `detalle_compra` | `id_detalle_compra` | `id_compra` FK, `id_insumo` FK, `cantidad`, `precio_unitario`, `subtotal` **(GENERATED = cantidad * precio_unitario)**, `lote`, `fecha_vencimiento`, `observaciones` |

#### 6.6.4 Producción (`produccion`)
| Tabla | PK | Descripción |
|-------|----|-------------|
| `aroma` | `id_aroma` | Catálogo aromas (seed migración 0004): `nombre` (unique), `descripcion`, `activo` — 23 registrados |
| `color` | `id_color` | Catálogo colores: `nombre` (unique), `activo` — 15 registrados |
| `presentacion` | `id_presentacion` | Catálogo presentaciones/peso: `nombre` (unique), `descripcion`, `activo` — 6 registrados |
| `producto_terminado` | `id_producto` | `codigo_producto` (unique, nullable), `nombre`, `descripcion`, `id_aroma` FK, `id_color` FK, `id_presentacion` FK, `tipo` (jabon/kit/promocion/muestra), `stock_disponible`, `stock_reservado`, `stock_minimo`, `stock_maximo`, `precio_costo`, `precio_venta`, `calificacion_promedio`, `total_resenas`, `activo`, `fecha_creacion`, `fecha_actualizacion` **(auto_now=True)** — **`stock_total` GENERATED, `margen_ganancia` GENERATED**, índices en `stock_disponible`, `activo`, `tipo` |
| `formula_producto` | `id_formula` | Receta: `id_producto` FK, `id_insumo` FK, `cantidad` (DECIMAL 10,4), `unidad`, `orden`, `observaciones`, `activo` — unique(`id_producto`,`id_insumo`) |
| `orden_produccion` | `id_orden` | `numero_orden` (unique, editable=False, formato ORD-YYYYMMDD-XXXX), `id_producto` FK, `cantidad_producir`, `cantidad_producida`, `fecha_programada`, `fecha_inicio` (nullable), `fecha_fin` (nullable), `estado` (planificada/en_proceso/completada/cancelada/pausada), `prioridad` (baja/normal/alta/urgente), `responsable`, `observaciones`, `costo_total`, `costo_unitario`, `activo` — índices en `estado`, `fecha_programada` |
| `detalle_produccion` | `id_detalle_produccion` | Consumo real por orden: `id_orden` FK, `id_insumo` FK, `cantidad_requerida`, `cantidad_usada`, `lote_usado`, `costo_insumo`, `observaciones` |
| `fase_produccion` | `id_fase` | Definición de fases: `nombre` (unique), `descripcion`, `orden_secuencia` (unique), `tiempo_estimado_minutos`, `requiere_control_calidad`, `requiere_insumos_especificos`, `activo` |
| `detalle_fase_produccion` | `id_detalle_fase` | Instancia de fase en orden: `id_orden_produccion` FK, `id_fase` FK, `fecha_inicio` (nullable), `fecha_fin` (nullable), `responsable`, `estado` (pendiente/en_proceso/completada/pausada/cancelada) — **CHECK `ck_detalle_fase_estado`**, índices en `estado`, `(fecha_inicio,fecha_fin)` |
| `merma_produccion` | `id_merma` | Mermas en producción: `id_orden_produccion` FK, `id_insumo` FK (nullable), `id_producto` FK (nullable), `tipo_merma` (insumo/producto/material_empaque) — **CHECK `ck_merma_tipo`**, `cantidad_perdida`, `unidad`, `motivo` (calidad/exceso/derrame/caducidad/defecto/mal_manejo) — **CHECK `ck_merma_motivo`**, `valor_perdido`, `porcentaje_perdida`, `fecha_registro`, `registrado_por`, `observaciones` — índices en `fecha_registro`, `(tipo_merma,motivo)` |
| `seguimiento_produccion` | `id_seguimiento` | Tracking 1:1 con orden: `id_orden_produccion` OneToOne, `id_producto` FK, `lote_produccion`, `numero_orden`, `fecha_inicio`, `fecha_fin_estimada`, `fecha_fin_real` (nullable), `estado_actual`, `fase_actual`, `porcentaje_avance`, `responsable_actual`, `observaciones_continuas`, `tiempo_total_estimado_minutos`, `tiempo_total_real_minutos`, `eficiencia_porcentaje`, `cumplimiento_plazo`, `calidad_aprobada`, `fecha_control_calidad` (nullable), `inspector_calidad`, `observaciones_calidad` — unique(`id_orden_produccion`) |

#### 6.6.5 Ventas / E-commerce (`ventas`)
| Tabla | PK | Descripción |
|-------|----|-------------|
| `pedido` | `id_pedido` | `numero_pedido` (unique, editable=False, formato PED-YYYYMMDD-XXXX), `id_usuario` FK, `fecha_pedido`, `estado` (pendiente/confirmado/en_proceso/listo/enviado/entregado/cancelado), `metodo_pago` (efectivo/transferencia/paypal/tarjeta/datafono), `estado_pago` (pendiente/pagado/parcial/fallido/reembolsado), `subtotal`, `descuento`, `iva`, `envio`, `total`, `observaciones`, `direccion_envio`, `contacto_envio`, `activo`, `stock_descontado`, `stock_devuelto` — índices en `estado`, `fecha_pedido`, `estado_pago` |
| `carrito` | `id_carrito` | Items del pedido: `id_pedido` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario`, `subtotal` **(GENERATED = cantidad*(precio_unitario-descuento_unitario))** — unique(`id_pedido`,`id_producto`) |
| `venta` | `id_venta` | Libro de ventas: `id_pedido` OneToOne, `fecha_venta`, `total_venta`, `tipo_venta` (online/presencial/whatsapp/instagram), `vendedor`, `canal_venta`, `observaciones`, `activo` — índices en `fecha_venta`, `tipo_venta`, `vendedor` |
| `detalle_venta` | `id_detalle_venta` | Línea de venta: `id_venta` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario`, `costo_unitario`, `subtotal` **(GENERATED)**, `ganancia_bruta` **(GENERATED)**, `margen_porcentaje` **(GENERATED)** |
| `pago` | `id_pago` | Pago declarado/confirmado: `id_pedido` FK, `fecha_pago`, `metodo_pago`, `referencia`, `monto`, `estado` (confirmado/pendiente/fallido/reembolsado), `comprobante_url`, `observaciones` — índices en `estado`, `fecha_pago` |
| `envio` | `id_envio` | Envío/logística: `id_pedido` FK, `direccion`, `ciudad`, `telefono_contacto`, `tipo_envio` (retiro/domicilio/correo/mensajeria), `costo_envio`, `fecha_envio` (nullable), `fecha_entrega_estimada` (nullable), `fecha_entrega_real` (nullable), `estado` (pendiente/enviado/entregado/cancelado/devuelto), `tracking_number`, `observaciones` — índices en `estado`, `fecha_envio` |
| `historial_navegacion` | `id_historial` | Analytics: `id_usuario` FK, `id_producto` FK, `sesion_id`, `fecha_visita` — índices en `id_usuario`, `id_producto`, `sesion_id` |

### 6.7 Cómo regenerar la radiografía (`.sql`)

```bash
cd backend
# 1. Asegurar BD arriba y migraciones aplicadas
docker compose up -d postgres
.venv/bin/python manage.py migrate

# 2. Generar schema-only dump
docker exec stefany-postgres pg_dump -U tiendasoap --schema-only TiendaSoap \
  > database/Erp_TiendaSoap.sql

# 3. Verificar métricas clave
grep -c 'CREATE INDEX' database/Erp_TiendaSoap.sql      # → 79
grep -c 'CHECK' database/Erp_TiendaSoap.sql             # → 6
grep -c 'GENERATED ALWAYS AS' database/Erp_TiendaSoap.sql # → 8
```

---

## 7. Almacenamiento de Imágenes — Cloudflare R2

- **Bucket:** `tienda-soap-images`
- **Public URL:** `https://pub-xxx.r2.dev/`
- **Gestión:** `core.management.commands.sync_r2` (sincroniza `backend/media_webp/` → R2 → `ObjectStorage`)
- **API pública:** `GET /api/storage/imagenes/?grupo=esencia` (paginado, sin token)
- **Modelo:** `ObjectStorage` (clave_r2, url_publica, grupo, orden, tipo_contenido, tamano_bytes)
- **CORS:** permitir `https://tujabones.vercel.app`, `https://stefany-erp.onrender.com`

---

## 8. API — Referencia de Endpoints

> **Base URL:** `https://stefany-erp.onrender.com/api` (producción)  
> **Autenticación:** JWT Bearer Token (`Authorization: Bearer <access>`)  
> **Formato:** JSON | **Paginación:** PageNumberPagination (page_size=20)

### 8.1 Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/auth/login/` | Login → `{access, refresh, usuario}` | No |
| POST | `/auth/register/` | Registro → `{access, refresh, usuario}` (tipo hardcodeado 'cliente') | No |
| POST | `/auth/token/refresh/` | Refresh access token | No |
| GET | `/auth/me/` | Perfil usuario actual | Sí |
| PUT | `/auth/me/` | Actualizar perfil (solo nombre, apellido, telefono, direccion, ciudad) | Sí |
| POST | `/auth/logout/` | Blacklist refresh token | Sí |

### 8.2 Catálogo Público (Imágenes R2)

| Método | Endpoint | Descripción | Auth | Parámetros |
|--------|----------|-------------|------|------------|
| GET | `/storage/imagenes/` | Lista imágenes (paginado) | No | `?grupo=esencia&page=1` |
| GET | `/storage/imagenes/{id}/` | Detalle imagen | No | — |

### 8.3 Inventario (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/inventario/categorias/` | CRUD categorías |
| GET/POST | `/inventario/materias-primas/` | CRUD materias primas |
| GET | `/inventario/stock-materias-primas/` | Stock por lote |
| GET | `/inventario/movimientos-stock/` | Historial movimientos |

### 8.4 Compras (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/compras/proveedores/` | CRUD proveedores |
| GET/POST | `/compras/compras/` | CRUD compras |
| GET | `/compras/detalles-compra/` | Detalles de compra |
| POST | `/compras/sp/registrar-compra/` | Registrar compra transaccional |

### 8.5 Producción (Fabril + Catálogo Público)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/produccion/productos-terminados/catalogo/` | **Catálogo público paginado** (Productos activos con precio, stock, aromas permitidos, peso, color) | No (GET) |
| GET | `/produccion/productos-terminados/` | Catálogo público (filtros admin) | No (GET) |
| GET/POST | `/produccion/productos-terminados/` | CRUD productos | Fabril |
| GET/POST | `/produccion/formulas-producto/` | CRUD fórmulas | Fabril |
| GET/POST | `/produccion/ordenes-produccion/` | CRUD órdenes | Fabril |
| GET | `/produccion/detalles-produccion/` | Detalles | Fabril |
| GET | `/produccion/aromas/` | Catálogo aromas (25 items) | No |
| GET | `/produccion/colores/` | Catálogo colores | No |
| GET | `/produccion/presentaciones/` | Catálogo presentaciones | No |

**Catálogo Público `/catalogo/` (GET):**
```
Response: { count, next, previous, results: ProductoCatalogo[] }
ProductoCatalogo: { id_producto, codigo_producto, nombre, descripcion, tipo, peso, color, precio_venta, stock_disponible, aromas_por_unidad, aromas: [{id, nombre}] }
```
- Solo productos `activo=true`
- `select_related("peso","color")` + `prefetch_related("aromas_permitidos__id_aroma")` (sin N+1)
- Paginación 20/page

**Filtros ProductoTerminado (GET `/produccion/productos-terminados/`):**
```
?search=lavanda&id_aroma=1&id_color=2&id_presentacion=3&activo=true&ordering=-fecha_registro
```

### 8.6 Ventas / E-commerce (Cliente + Fabril)

#### Permisos
- **Cliente:** Solo SUS pedidos/carritos/ventas/pagos/envíos (`IsOwnerOrFabril`)
- **Fabril:** Ve TODO

#### Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/ventas/pedidos/` | Listar/Crear pedidos (cliente crea; fabril ve todos) |
| GET/PUT/PATCH/DELETE | `/ventas/pedidos/{id}/` | Detalle/Actualizar/Eliminar |
| POST | `/ventas/pedidos/{id}/checkout/` | Crear intención de pago (integración C#) |
| GET/POST | `/ventas/carritos/` | Items del pedido (cliente añade líneas a su pedido pendiente) |
| GET/POST | `/ventas/ventas/` | Ventas confirmadas (fabril) |
| GET | `/ventas/detalles-venta/` | Detalles de venta |
| GET/POST | `/ventas/pagos/` | **Pagos declarados por cliente** (transferencia/efectivo/tarjeta) → estado `pendiente` |
| GET/POST | `/ventas/envios/` | **Envíos/logística** (tracking, fechas, dirección) — fabril crea/actualiza |
| GET | `/ventas/historial-navegacion/` | Historial usuario (analytics) |

#### Pago (Declaración por Cliente)

**Request:**
```json
POST /api/ventas/pagos/
{
  "id_pedido": 123,
  "metodo_pago": "transferencia",
  "referencia": "TRX123456789",
  "monto": "150.00",
  "comprobante_url": "https://...",
  "observaciones": ""
}
```

**Response 201:**
```json
{
  "id_pago": 10,
  "id_pedido": 123,
  "fecha_pago": "2026-12-01T14:30:00Z",
  "metodo_pago": "transferencia",
  "referencia": "TRX123456789",
  "monto": "150.00",
  "estado": "pendiente",
  "comprobante_url": "https://...",
  "observaciones": ""
}
```
- `estado` siempre `pendiente` al crear (cliente declara, fabril confirma).
- Fabril `PATCH /ventas/pagos/{id}/` con `estado=confirmado` → sincroniza `Pedido.estado_pago='pagado'`.

#### Envío (Tracking y Entrega)

**Request (Fabril crea):**
```json
POST /api/ventas/envios/
{
  "id_pedido": 123,
  "direccion": "Calle Falsa 123",
  "ciudad": "Quito",
  "telefono_contacto": "0999999999",
  "tipo_envio": "domicilio",
  "costo_envio": "5.00",
  "fecha_entrega_estimada": "2026-12-05",
  "tracking_number": "TRK123456789",
  "observaciones": "Entregar en horario oficina"
}
```

**Response 201:**
```json
{
  "id_envio": 5,
  "id_pedido": 123,
  "direccion": "Calle Falsa 123",
  "ciudad": "Quito",
  "telefono_contacto": "0999999999",
  "tipo_envio": "domicilio",
  "costo_envio": "5.00",
  "fecha_envio": "2026-12-01",
  "fecha_entrega_estimada": "2026-12-05",
  "fecha_entrega_real": null,
  "estado": "pendiente",
  "tracking_number": "TRK123456789",
  "observaciones": "Entregar en horario oficina"
}
```
- `estado` flow: `pendiente` → `enviado` → `entregado` (o `cancelado`/`devuelto`).
- `EnvioViewSet` requiere `filterset_fields = ["id_pedido"]` para que `GET /envios/?id_pedido=123` funcione.

#### Pedido (Crear)

**Request:**
```json
POST /api/ventas/pedidos/
{
  "metodo_pago": "tarjeta",
  "direccion_envio": "Calle Falsa 123, Quito",
  "contacto_envio": "0999999999",
  "observaciones": "Entregar en horario de oficina"
}
```

**Response 201:**
```json
{
  "id_pedido": 123,
  "numero_pedido": "PED-20261201-001",
  "fecha_pedido": "2026-12-01T14:30:00Z",
  "estado": "pendiente",
  "metodo_pago": "tarjeta",
  "estado_pago": "pendiente",
  "subtotal": "50.00",
  "descuento": "0.00",
  "iva": "0.00",
  "envio": "0.00",
  "total": "50.00",
  "direccion_envio": "Calle Falsa 123, Quito",
  "contacto_envio": "0999999999",
  "observaciones": "Entregar en horario de oficina",
  "activo": true,
  "stock_descontado": false,
  "id_usuario": 1
}
```

#### Carrito (Agregar items)

**Request:**
```json
POST /api/ventas/carritos/
{
  "id_pedido": 123,
  "id_producto": 1,
  "cantidad": 2
  // precio_unitario y descuento_unitario los toma el servidor del producto
}
```

#### Checkout (Nuevo — Integración Pagos)

**Request:**
```json
POST /api/ventas/pedidos/123/checkout/
Idempotency-Key: a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Response 201:**
```json
{
  "intent_id": "pay_abc123",
  "checkout_url": "https://checkout.mercadopago.com/...",
  "proveedor": "mercadopago",
  "expires_at": "2026-12-01T15:30:00Z"
}
```

### 8.7 Usuarios (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/usuarios/` | Listar/Crear usuarios |
| GET/PUT/PATCH/DELETE | `/usuarios/{id}/` | CRUD completo |

### 8.8 Health Check

```http
GET /api/health/
```

**Response 200:**
```json
{
  "status": "healthy",
  "database": "ok",
  "version": "0.9.0"
}
```

### 8.9 Paginación y Filtros

**Paginación (PageNumberPagination, page_size=20):**
```json
{
  "count": 150,
  "next": "https://api.tudominio.com/api/ventas/pedidos/?page=2",
  "previous": null,
  "results": [...]
}
```

**Filtros (django-filter):**
```
?search=lavanda           # búsqueda textual
?ordering=-fecha_pedido   # orden (prefijo - = descendente)
?estado=pendiente         # filtro exacto
?estado_pago=pagado       # filtro exacto
?fecha_pedido_after=2026-11-01  # rango fechas
?fecha_pedido_before=2026-12-01
```

---

## 9. Despliegue — Render + Neon + Vercel

### 9.1 Arquitectura de Despliegue

```mermaid
flowchart LR
    subgraph Dev["💻 Desarrollo Local"]
        DL[Django runserver :8000]
        FL[Expo start --web :8081]
        DBL[(PostgreSQL local - Docker)]
    end

    subgraph Staging["🧪 Staging (Render)"]
        DS[Django + Gunicorn]
        FS[Expo static export]
        DBS[(Neon Postgres)]
        R2[Cloudflare R2]
    end

    subgraph Prod["🚀 Producción"]
        DP[Django + Gunicorn]
        FP[Expo static export]
        DBP[(Neon Postgres)]
        R2[Cloudflare R2]
        CDN[Vercel Edge]
    end

    Dev -->|push main| Staging
    Staging -->|promote| Prod
```

### 9.2 Variables de Entorno

#### Backend (`.env`)

```bash
# Django
SECRET_KEY=django-insecure-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
DEBUG=False
ALLOWED_HOSTS=stefany-erp.onrender.com,api.tujabones.com,localhost,127.0.0.1
CSRF_TRUSTED_ORIGINS=https://stefany-erp.onrender.com,https://api.tujabones.com

# Base de Datos (Neon - pooled connection)
DATABASE_URL=postgresql://user:pass@ep-xxx-pooler.us-east-1.aws.neon.tech/TiendaSoap?sslmode=require&channel_binding=require

# JWT
SIMPLE_JWT_ACCESS_LIFETIME_MINUTES=15
SIMPLE_JWT_REFRESH_LIFETIME_DAYS=7
SIMPLE_JWT_ROTATE_REFRESH_TOKENS=True
SIMPLE_JWT_BLACKLIST_AFTER_ROTATION=True

# CORS
CORS_ALLOWED_ORIGINS=https://tujabones.vercel.app,https://stefany-erp.onrender.com

# Cloudflare R2
R2_ACCOUNT_ID=xxxx
R2_ENDPOINT=https://xxxx.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=xxxx
R2_SECRET_ACCESS_KEY=xxxx
R2_BUCKET=tienda-soap-images
R2_PUBLIC_BASE_URL=https://pub-xxx.r2.dev

# Logging
LOG_LEVEL=INFO
```

#### Frontend (`.env`)

```bash
EXPO_PUBLIC_API_URL=https://stefany-erp.onrender.com/api
```

> **Plantillas:** Ver `.env.example` (backend) y `.env.example.frontend` (frontend) en la raíz del repo.

### 9.3 Backend — Render (Docker)

**Dockerfile** (`backend/Dockerfile`):
```dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY . .

RUN python manage.py collectstatic --noinput --settings=config.settings

RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/api/health/ || exit 1

CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "60"]
```

**requirements.txt** (añadir):
```txt
gunicorn==23.0.0
whitenoise==6.9.0
dj-database-url==3.1.2
psycopg2-binary==2.9.12
```

**render.yaml** (en raíz del repo):
```yaml
services:
  - type: web
    name: stefany-erp-api
    runtime: docker
    dockerfilePath: ./backend/Dockerfile
    dockerContext: ./backend
    envVars:
      - key: SECRET_KEY
        generateValue: true
      - key: DEBUG
        value: "False"
      - key: ALLOWED_HOSTS
        value: "stefany-erp.onrender.com"
      - key: DATABASE_URL
        fromDatabase:
          name: tienda-soap-db
          property: connectionString
      - key: CORS_ALLOWED_ORIGINS
        value: "https://tujabones.vercel.app"
      - key: R2_ACCOUNT_ID
        sync: false
      - key: R2_ENDPOINT
        sync: false
      - key: R2_ACCESS_KEY_ID
        sync: false
      - key: R2_SECRET_ACCESS_KEY
        sync: false
      - key: R2_BUCKET
        value: tienda-soap-images
      - key: R2_PUBLIC_BASE_URL
        value: https://pub-xxx.r2.dev
    healthCheckPath: /api/health/
    autoDeploy: true

databases:
  - name: tienda-soap-db
    databaseName: TiendaSoap
    user: tienda_soap_user
    plan: free  # Neon free tier
    region: oregon
```

### 9.4 Frontend — Vercel (Expo Web Static Export)

**app.json** (frontend):
```json
{
  "expo": {
    "name": "Tienda Jabones",
    "slug": "tienda-jabones-frontend",
    "version": "1.0.0",
    "orientation": "portrait",
    "web": {
      "output": "static",
      "bundler": "metro"
    },
    "extra": {
      "eas": {
        "projectId": "TU_PROJECT_ID_REAL"
      }
    }
  }
}
```

**Build Static Export:**
```bash
cd frontend
npm install
npx expo export --platform web --output-dir dist
# Genera frontend/dist/ con index.html + assets
```

**vercel.json** (en `frontend/`):
```json
{
  "buildCommand": "npm run build:web",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/api/(.*)", "destination": "https://stefany-erp.onrender.com/api/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

**package.json scripts:**
```json
{
  "scripts": {
    "build:web": "npx expo export --platform web --output-dir dist",
    "start:web": "npx expo start --web",
    "preview": "npx serve dist"
  }
}
```

### 9.5 Base de Datos — Neon (PostgreSQL Serverless)

- **Free Tier:** 1 GB storage, 100 CU-hours/mes, scale-to-zero 5 min
- **Connection String:** Usar **pooled** (puerto 6543) para serverless; desactivar prepared statements
- **Backups:** Neon Instant Restore (6h Free) + Snapshots manuales + `pg_dump` semanal a R2 (GitHub Action)

### 9.6 CI/CD — GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend-test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_DB: TiendaSoap
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - name: Install deps
        run: |
          cd backend
          pip install -r requirements.txt
      - name: Run tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/TiendaSoap
        run: |
          cd backend
          python manage.py test --settings=config.settings_test --verbosity=2

  frontend-lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - run: cd frontend && npm ci
      - run: cd frontend && npm run lint
      - run: cd frontend && npm run typecheck

  frontend-build:
    needs: frontend-lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - run: cd frontend && npm ci && npm run build:web
      - uses: actions/upload-artifact@v4
        with:
          name: frontend-dist
          path: frontend/dist
```

---

## 10. Seguridad — Hallazgos y Remediación

> **Baseline:** Auditoría 2026-10-19 + verificación en código 2026-12-03/04  
> **Marco:** OWASP Top 10 2021

### 10.1 Resumen de Hallazgos (S-01..S-15)

| Severidad | Cuenta | Estado (2026-12-04) |
|-----------|--------|---------------------|
| **CRÍTICA** | 5 (S-01..S-05) | ✅ **Todas corregidas** |
| **ALTA** | 3 (S-06, S-07, S-08) | ✅ **Todas corregidas** |
| **MEDIA** | 4 (S-09..S-12) | 🟡 Parcial (backend OK, frontend pendiente S-10, acción manual S-11) |
| **BAJA** | 3 (S-13..S-15) | 🟢 Bajo |

### 10.2 Hallazgos Corregidos (Backend)

#### S-01 — CRÍTICA: Escalada vía `PUT /api/auth/me/`
- **Problema:** `MeView.put` usaba `UsuarioSerializer` con `tipo, estado, activo` escribibles.
- **Fix:** `PerfilSerializer` con solo `nombre, apellido, telefono, direccion, ciudad` + test.

#### S-02 — CRÍTICA: Auto-registro como `fabril`
- **Problema:** `RegisterSerializer` exponía `tipo` en `fields`.
- **Fix:** `read_only_fields=("tipo",)` + hardcode `'cliente'` en `create()` + test.

#### S-03 — ALTA: `FormulaProductoViewSet` sin permisos
- **Fix:** `permission_classes = [IsFabril]`.

#### S-04 — ALTA: Usuarios bloqueados/inactivos loguean
- **Fix:** `CustomTokenObtainPairSerializer.validate()` verifica `user.activo` y `user.estado == 'activo'`.

#### S-05 — ALTA: Sin throttling en auth
- **Fix:** `ScopedRateThrottle` con `auth: 10/min`, `register: 5/min`, `refresh: 20/min`, `payment: 30/min`.

#### S-06 — ALTA: Logout solo local (sin blacklist)
- **Fix:** `token_blacklist` app + `ROTATE_REFRESH_TOKENS=True` + `BLACKLIST_AFTER_ROTATION=True` + `LogoutView` + `/auth/logout/`.

#### S-07 — ALTA: Serializers con `fields="__all__"` (fraude)
- **Fix:** `PedidoSerializer`, `PagoSerializer`, `CarritoSerializer` con campos explícitos + `read_only_fields` en dinero/estado.

#### S-08 — ALTA: `numero_pedido` / `numero_orden` con `default=""` sin generar
- **Fix:** Quitar `default=""` + generar correlativo en `save()` (formato `PED-YYYYMMDD-XXXX`, `ORD-YYYYMMDD-XXXX`).

#### S-09 — MEDIA: `SECRET_KEY` con fallback inseguro
- **Fix:** `SECRET_KEY = os.environ["SECRET_KEY"]` (KeyError si falta).

#### S-10 — MEDIA: `CORS_ALLOW_ALL_ORIGINS=True` en DEBUG
- **Fix:** `CORS_ALLOW_ALL_ORIGINS = False` siempre + `CORS_ALLOWED_ORIGINS` desde env.

#### S-11 — MEDIA: Credenciales en archivos versionados
- **Estado:** Docs redactados en 2026-12-03. **PENDIENTE ACCIÓN MANUAL:** Rotar `DB_PASSWORD` en PostgreSQL, regenerar keys R2 en Cloudflare, `git filter-repo --path datos_sql.md --path MemoriaEngram.md --path MemoriaEngram_backup.md --invert-paths`.

#### S-12 — MEDIA: Cabeceras de seguridad ausentes
- **Fix:** `SECURE_SSL_REDIRECT=True`, `SECURE_HSTS_SECONDS=31536000`, `SECURE_HSTS_INCLUDE_SUBDOMAINS=True`, `SECURE_HSTS_PRELOAD=True`, `SECURE_CONTENT_TYPE_NOSNIFF=True`, `SECURE_REFERRER_POLICY="strict-origin-when-cross-origin"`, `X_FRAME_OPTIONS="DENY"`, `SESSION_COOKIE_SECURE=True`, `CSRF_COOKIE_SECURE=True`, `CSRF_TRUSTED_ORIGINS` desde env.

#### S-15 — BAJA: `IsOwnerOrFabril` encadenamiento inseguro
- **Fix:** `_owner_id` defensivo con `try/except`.

### 10.3 Pendientes (Frontend / Acción Manual)

| ID | Tarea | Responsable |
|----|-------|-------------|
| S-10 | `expo-secure-store` en nativo + abstracción storage | Frontend |
| S-11 | Rotar credenciales (DB, R2, JWT secret) + `git filter-repo` purge | DevOps (manual) |
| S-13 | `ALLOWED_HOSTS` desde env (quitar `10.0.2.2`) | Backend/DevOps |
| S-14 | `UsuarioListSerializer` sin PII + paginación | Backend |

---

## 11. Testing — Estrategia y Cobertura

### 11.1 Pirámide de Testing

```
        /\
       /  \     E2E (Playwright / Detox) — 5-10 tests críticos
      /____\
     /      \   Integración (API + BD) — 20-30 tests
    /________\
   /          \ Unitario (modelos, serializers, services) — 50-100 tests
  /____________\
```

### 11.2 Estado Actual (Backend)

- **Suite:** `backend/tests_api.py` — **29 tests pasando** (22 originales + 7 nuevos: compra, producción, venta, cancelación, pagos)
- **Configuración:** SQLite in-memory (`settings_test.py`), migraciones desactivadas, password hasher MD5
- **Ejecutar:**
```bash
cd backend
.venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test
# → 29/29 OK
```

### 11.3 Cobertura Objetivo

| Capa | Objetivo | Herramienta |
|------|----------|-------------|
| Backend unit/integration | **≥ 80%** | `pytest-cov` + `coverage report` |
| Frontend unit | **≥ 70%** | `jest --coverage` |
| E2E critical paths | **100%** (login, catálogo, carrito, checkout, perfil) | Playwright / Detox |
| Contratos API | **100%** endpoints públicos | `drf-spectacular` + `schemathesis` |

### 11.4 Tests Críticos Existentes

| Test | Qué verifica |
|------|--------------|
| `test_confirmar_pedido_descuenta_stock_una_vez` | Stock -1 solo primera vez (idempotente) |
| `test_aislamiento_dueno_pedidos` | Cliente A no ve pedidos de B |
| `test_permisos_fabril_vs_cliente` | Fabril ve todo, cliente solo suyo |
| `test_registro_usuario` | Crea usuario + tokens + tipo='cliente' |
| `test_login_rechaza_usuario_bloqueado` | S-04 validado |
| `test_login_rechaza_usuario_inactivo` | S-04 validado |
| `test_no_puedo_escalar_a_fabril_por_me` | S-01 validado |

### 11.5 Gaps de Cobertura (Próximos)

- Auth: logout + blacklist, refresh rotation
- Ventas: crear pedido + carrito, confirmar con `select_for_update`, pagos (webhook mock), envíos
- Compras: `RegistrarCompraView` validación serializer, `Decimal`, `get_or_create` stock
- Producción: órdenes, consumir stock materia prima, generar producto terminado
- Inventario: movimientos, alertas stock mínimo, vencimientos

---

## 12. Pasarela de Pagos — Django ↔ C#

> **ADR:** [ADR-0003](adr/0003-pasarela-csharp.md) — Microservicio C# (ASP.NET Core)  
> **Prerrequisitos:** Fixes P-01..P-04, S-01, S-02 (ver Roadmap)

### 12.1 Arquitectura

```mermaid
flowchart TB
    subgraph FE["📱 Frontend (Expo)"]
        FE1[Carrito] --> FE2[Checkout]
        FE2 --> FE3[Selección método]
        FE3 --> FE4[Botón Pagar]
    end

    subgraph DJ["🐍 Django (ventas)"]
        DJ1[POST /pedidos/] --> DJ2[Recalcula total]
        DJ2 --> DJ3[Crea Pedido + Pago(pendiente)]
        DJ3 --> DJ4[POST /internal/payments/intents]
    end

    subgraph CS["💠 C# Payment API"]
        CS1[Crear Intent] --> CS2[SDK Proveedor]
        CS2 --> CS3[checkout_url / client_secret]
        CS3 --> CS4[Webhook HMAC]
        CS4 --> CS5[Valida firma + idempotencia]
        CS5 --> CS6[POST /internal/pedidos/{id}/pagar]
    end

    subgraph PG["💳 Proveedores"]
        PG1[MercadoPago]
        PG2[PayPal]
        PG3[Stripe]
    end

    FE4 --> DJ1
    DJ4 --> CS1
    CS3 --> FE4
    FE4 -.->|Redirección / SDK| PG1 & PG2 & PG3
    PG1 & PG2 & PG3 --> CS4
    CS6 --> DJ3
```

### 12.2 Contratos de API

#### Django → C# (Crear intención de pago)
```http
POST /api/payments/intents
Authorization: Bearer <service-token>
Content-Type: application/json
Idempotency-Key: <uuid-v4>

{
  "pedido_id": 123,
  "monto": "150.00",
  "moneda": "USD",
  "metodo_preferido": "tarjeta",
  "return_url": "https://tujabones.vercel.app/checkout/resultado?pedido=123",
  "webhook_url": "https://payments.tujabones.com/api/webhooks/{provider}"
}
```

**Respuesta 201:**
```json
{
  "intent_id": "pay_abc123",
  "checkout_url": "https://checkout.mercadopago.com/...",
  "proveedor": "mercadopago",
  "expires_at": "2026-12-01T15:30:00Z"
}
```

#### C# → Django (Confirmación interna)
```http
POST /api/internal/pedidos/123/pagar
Authorization: HMAC-SHA256 <shared-secret>
Content-Type: application/json
Idempotency-Key: <mismo-del-intent>

{
  "intent_id": "pay_abc123",
  "provider_payment_id": "123456789",
  "estado": "approved",
  "monto": "150.00",
  "moneda": "USD",
  "metodo_pago": "tarjeta",
  "fecha_confirmacion": "2026-12-01T14:23:12Z",
  "payload_webhook": { ... }
}
```

### 12.3 Modelo de Datos (C# + Django)

**C# — `payment_intent`:**
```sql
CREATE TABLE payment_intent (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pedido_id       INTEGER NOT NULL,
    monto           DECIMAL(10,2) NOT NULL,
    moneda          CHAR(3) NOT NULL DEFAULT 'USD',
    proveedor       VARCHAR(20) NOT NULL,
    provider_intent_id VARCHAR(100) UNIQUE,
    idempotency_key UUID NOT NULL UNIQUE,
    checkout_url    TEXT,
    client_secret   TEXT,
    estado          VARCHAR(20) DEFAULT 'pending',
    expires_at      TIMESTAMPTZ,
    creado_en       TIMESTAMPTZ DEFAULT NOW(),
    actualizado_en  TIMESTAMPTZ DEFAULT NOW()
);
```

**C# — `payment_event` (Auditoría inmutable):**
```sql
CREATE TABLE payment_event (
    id                  BIGSERIAL PRIMARY KEY,
    intent_id           UUID REFERENCES payment_intent(id),
    provider_payment_id VARCHAR(100) NOT NULL UNIQUE,
    tipo_evento         VARCHAR(50) NOT NULL,
    estado_proveedor    VARCHAR(50) NOT NULL,
    payload_json        JSONB NOT NULL,
    firma_valida        BOOLEAN NOT NULL,
    procesado_en        TIMESTAMPTZ DEFAULT NOW()
);
```

**Django — Cambios en `Pago`:**
```python
provider = models.CharField(max_length=20, choices=[...], blank=True, default="")
provider_payment_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
idempotency_key = models.UUIDField(null=True, blank=True)
estado_provider = models.CharField(max_length=50, blank=True, default="")
payload_webhook = models.JSONField(null=True, blank=True)
fecha_confirmacion = models.DateTimeField(null=True, blank=True)
```

### 12.4 Idempotencia y Concurrencia

| Punto | Clave | Garantía |
|-------|-------|----------|
| **Django → C#** | `Idempotency-Key` (UUID por intento) | `payment_intent.idempotency_key UNIQUE` |
| **Proveedor → C#** | `provider_payment_id` | `payment_event.provider_payment_id UNIQUE` |
| **C# → Django** | `Idempotency-Key` + HMAC | Django verifica HMAC + procesa una sola vez |
| **Stock** | `select_for_update()` | `PedidoViewSet.perform_update` + `VentaViewSet.perform_create` con `select_for_update(nowait=True)` |

### 12.5 Proveedores Soportados

| Proveedor | Checkout | Webhook | SDK C# | Notas |
|-----------|----------|---------|--------|-------|
| **MercadoPago** | Hosted (redirect) | `payment.updated` | `MercadoPago.SDK` | ✅ LatAm, cuotas, PIX |
| **PayPal** | Smart Buttons / Hosted | `PAYMENT.CAPTURE.COMPLETED` | `PayPalCheckoutSdk` | ✅ Internacional |
| **Stripe** | Stripe.js Elements / Hosted | `payment_intent.succeeded` | `Stripe.net` | ✅ Mejor DX, 3DS automático |

**Recomendación inicial:** **MercadoPago** (mercado local, checkout hosted simple, webhook HMAC estándar).

### 12.6 Checklist de Implementación

#### Fase 0 — Prerrequisitos (Bloquean todo)
- [ ] P-01: Login devuelve `usuario` ✅
- [ ] P-02: Register devuelve `{access, refresh, usuario}` ✅
- [ ] P-03: Refresh rotation + blacklist activados ✅
- [ ] P-04: Catalogo usa `data.results`
- [ ] S-01: `MeView.put` usa `PerfilSerializer` ✅
- [ ] S-02: `RegisterSerializer` sin `tipo` ✅
- [ ] S-03: `FormulaProductoViewSet` con `IsFabril` ✅
- [ ] S-04: Login valida `usuario.activo` y `estado='activo'` ✅
- [ ] S-05: Throttling `auth` 10/min, `register` 5/min ✅
- [ ] Carrito real con Zustand + persistencia
- [ ] Checkout crea `Pedido` + `Carrito` en Django (recalcula precios)

#### Fase 1 — C# Payment Service (MVP: MercadoPago)
- [ ] Repo `stefany-payments-csharp` / `dotnet new webapi -n Payments.Api`
- [ ] EF Core + Npgsql → Neon (schema `payments`)
- [ ] `PaymentIntentController` + `MercadoPagoClient`
- [ ] Webhook endpoint `/api/webhooks/mercadopago/` con HMAC
- [ ] Idempotencia: `provider_payment_id UNIQUE` + `idempotency_key`
- [ ] Endpoint interno `POST /internal/pedidos/{id}/pagar` (HMAC Django)
- [ ] Tests unitarios + integración (mock MP)
- [ ] Deploy Render Free (Docker) + variables de entorno

#### Fase 2 — Integración Django
- [ ] `PaymentService.crear_intent(pedido)` → llama a C#
- [ ] `PedidoViewSet.checkout` action personalizada
- [ ] Endpoint interno `/internal/pedidos/{id}/pagar` (verify HMAC + actualiza)
- [ ] `select_for_update()` en descuento de stock
- [ ] Migración: campos nuevos en `Pago`

#### Fase 3 — Frontend
- [ ] `servicio/pagos.ts`: `crearCheckout()`, `consultarEstado()`
- [ ] `CheckoutScreen`: selector método, botón → redirección `checkout_url`
- [ ] `ConfirmacionScreen`: polling `GET /pedidos/{id}/` hasta `estado_pago=pagado`

---

## 13. Roadmap y Estado Actual

> **Actualizado:** 2026-12-05 (post-consolidación)

### 13.1 Resumen por Prioridad

| Prioridad | Cuenta | Descripción |
|-----------|--------|-------------|
| **CRÍTICA** | 0 | Todas corregidas |
| **ALTA** | 0 | Todas corregidas |
| **MEDIA** | 4 | Solo frontend (S-10, P-15, P-16, P-17) + S-11 acción pendiente |
| **BAJA** | 7 | Optimización, limpieza, documentación |

### 13.2 Estado por Área

| Área | Estado | Detalle |
|------|--------|---------|
| **Backend Auth** | ✅ Producción | JWT rotation + blacklist, login/register/me/logout, throttling, validación cuenta activa |
| **Backend Permisos** | ✅ Producción | `IsFabril`, `IsFabrilOrReadOnly`, `IsOwnerOrFabril` (defensivo), `FormulaProductoViewSet` protegido |
| **Backend Ventas** | ✅ Producción | Ciclo completo: Pedido → Carrito → Confirmado (stock -1 atómico) → Venta + DetalleVenta | Cancelación (stock +1 una vez) → Venta inactiva |
| **Backend Compras** | ✅ Producción | `RegistrarCompraView` con serializer, `Decimal`, `get_or_create` stock, movimiento stock |
| **Backend Producción** | ✅ Producción | Órdenes, consumo FIFO insumos, entrada producto terminado, mermas, fases, seguimiento |
| **Base de Datos** | ✅ Radiografiada | 39 tablas, 144 índices, 6 CHECK, 8 GENERATED, 19 migraciones, `pg_dump` radiografía exacta |
| **Infra** | ✅ Reproducible | `docker-compose.yml`, `.env.example`, Neon PostgreSQL, Render, Vercel, GitHub Actions CI |
| **Frontend Bloque 1** | ✅ Completado | app.json, .env, red robusta (api.ts), auth real, modelos tipados, aromas + R2 |
| **Frontend Bloque 2** | 🔴 Pendiente | Catálogo real, Carrito (Zustand), Checkout, Confirmación, Historial, React Query |

### 13.3 Próximos Sprints

| Sprint | Foco | Tareas clave |
|--------|------|--------------|
| **Sprint 3 (Frontend Bloque 2)** | E-commerce real | P-04 Catalogo `data.results` + imágenes R2; P-07 Carrito Zustand persist; P-08 Checkout POST `/pedidos/` + `/carritos/`; P-09 Confirmacion + Historial; P-10 React Query + Zustand |
| **Sprint 4 (Seguridad Frontend)** | Hardening | S-10 `expo-secure-store`; S-11 rotar credenciales + purge git (manual); P-15 componentes compartidos; P-17 GitHub Actions CI completo |
| **Sprint 5 (Pasarela Pagos)** | C# MVP | ADR-0003: Repo C#, MercadoPago sandbox, webhook HMAC, idempotencia, integración Django, deploy Render Free |
| **Sprint 6 (Deploy + Docs)** | Producción | Backend Render + Neon, Frontend Vercel, `drf-spectacular` OpenAPI, runbook incidentes |

---

## 14. Frontend — Bloque 1: Fundamentos

> **Estado:** ✅ COMPLETO (Fase 0-4)  
> **Última actualización:** 2026-12-02  
> **Commit:** `e20921a` (base), `db90017` (modelos), `79f5967` (aromas R2)

### 14.1 Fases Ejecutadas

| Fase | Descripción | Estado | Commit |
|------|-------------|--------|--------|
| **Fase 0** | Base ejecutable (app.json, .gitignore, .env, SDK 57, deps limpias, eslint flat) | ✅ | e20921a |
| **Fase 1** | Capa de red robusta (`api.ts`, `auth.ts`: refresh single-flight, timeout 15s, evento expiración) | ✅ | e20921a |
| **Fase 2** | Contexto Auth + Login/Register (sin Alert, navegan por rol, validaciones inline) | ✅ | e20921a |
| **Fase 3** | Contratos de datos reales (PKs backend en `models/`, `fabril.ts` limpio, `keyExtractor` correctos) | ✅ | db90017 |
| **Fase 4** | Aromas ALOE-VERA/CEREZA + imágenes referenciales + sync R2 | ✅ | 79f5967 |

### 14.2 Arquitectura de Red (Fase 1)

```typescript
// api.ts — Puntos clave
BASE_URL = Platform.select({ 
  android: "10.0.2.2:8000", 
  default: "localhost:8000" 
}) + EXPO_PUBLIC_API_URL

timeout: 15000

Interceptor request:  Authorization: Bearer <access>

Interceptor response 401:
  → refresco (instancia SIN interceptores)
  → single-flight con refreshPromise
  → guarda refresh SOLO si backend lo devuelve (fix crítico)
  → emite window.dispatchEvent('sesion-expirada')
```

### 14.3 Contratos Normalizados en `auth.ts`

| Endpoint backend | Respuesta cruda | Normalizado frontend |
|------------------|-----------------|----------------------|
| `POST /auth/login/` | `{access, refresh}` | `LoginResponse {access, refresh, usuario}` |
| `POST /auth/register/` | `{message, token, usuario}` | `LoginResponse {access: token, refresh, usuario}` |
| `GET /auth/me/` | `Usuario` | `fetchMe(): Promise<Usuario>` |

> **Fix crítico (Fase 2):** `setTokens()` se llama **ANTES** de `fetchMe()`, si no el `/auth/me/` viaja sin Authorization → 401.

### 14.4 Modelos de Datos (Fase 3)

Nuevos archivos en `frontend/src/models/`:

```
models/
├── paginacion.ts       # RespuestaPaginada<T> + extraerResultados()
├── producto.ts         # ProductoTerminado (id_producto, id_aroma, id_color, id_presentacion...)
├── pedido.ts           # Pedido (id_pedido, numero_pedido, id_usuario, metodo_pago, estado_pago...)
└── inventario.ts       # MateriaPrima (id_insumo), StockMateriaPrima (id_stock), Compra (id_compra)...
```

**Regla:** `fields = "__all__"` en serializers DRF → el JSON usa **nombres reales de PK** (`id_insumo`, no `id`). Los `keyExtractor` de FlatList ahora usan el campo correcto.

### 14.5 Aromas + Imágenes R2 (Fase 4)

**Pipeline implementado:**
```
Aroma (BD)          assets/esencia/          sync_r2              Cloudflare R2           ObjectStorage (BD)
─────────────────────────────────────────────────────────────────────────────────────────────
Aroma.nombre        e_<slug>.png          →  WebP + upload   →  esencia/e_xxx.webp  →  grupo="esencia"
(id_aroma,          (1024x1024,                                                     url_publica
 descripcion)        estilo e_coco)                                                    pública
```

**Management commands:**
```bash
# Seed aromas (idempotente: get_or_create sobre nombre único)
python manage.py seed_aromas --dry-run
python manage.py seed_aromas
python manage.py seed_aromas --file produccion/data/aromas.json

# Sync R2
python manage.py sync_r2 --dry-run --grupo esencia
python manage.py sync_r2 --grupo esencia
```

**Resultado actual:**
| Aroma | id_aroma | Clave R2 | URL pública |
|-------|----------|----------|-------------|
| ALOE-VERA | 22 | `esencia/e_aloe-vera.webp` | `https://pub-xxx.r2.dev/esencia/e_aloe-vera.webp` |
| CEREZA | 23 | `esencia/e_cereza.webp` | `https://pub-xxx.r2.dev/esencia/e_cereza.webp` |

> **⚠️ Pendiente:** Bucket R2 necesita **Public access** habilitado en Cloudflare Dashboard → Settings → Public access. Actualmente devuelve 403.

### 14.6 Verificaciones Automatizadas

```bash
cd frontend
npx tsc --noEmit          # TypeScript strict: 0 errores
npm run lint              # ESLint 9 flat config: 0 errors (8 warnings pre-existentes)
```

---

## 15. Decisiones Arquitectónicas (ADRs)

| ADR | Título | Estado | Archivo |
|-----|--------|--------|---------|
| **ADR-0001** | Navegación propia sin React Navigation | Aceptado | `docs/adr/0001-navegacion-propia.md` |
| **ADR-0002** | Django + PostgreSQL (no Express + MariaDB) | Aceptado | `docs/adr/0002-django-vs-express.md` |
| **ADR-0003** | Pasarela de pago como microservicio C# | Propuesto | `docs/adr/0003-pasarela-csharp.md` |

### ADR-0001 — Navegación propia
- **Contexto:** React Navigation añade 200KB+ bundle, complejidad nativa, deep linking frágil en Expo Web.
- **Decisión:** Contexto React + pila array + hooks (`navegar`, `reemplazar`, `volver`, `reset`).
- **Consecuencias:** Bundle menor, control total, funciona idéntico Web/Nativo, requiere mantenimiento propio.

### ADR-0002 — Django + PostgreSQL
- **Contexto:** Evaluado Express + MariaDB vs Django + PostgreSQL.
- **Decisión:** Django (DRF, admin, auth, migraciones, ORM maduro) + PostgreSQL (JSONB, GENERATED, CHECK, índices parciales, robustez transaccional).
- **Consecuencias:** Productividad backend alta, admin gratis, migraciones versionadas, PostgreSQL features avanzadas.

### ADR-0003 — Pasarela C#
- **Contexto:** Pagos multi-proveedor (MercadoPago, PayPal, Stripe) con SDKs oficiales .NET, webhook HMAC, idempotencia, aislamiento PCI-DSS.
- **Decisión:** Microservicio ASP.NET Core 8 + EF Core + Npgsql (Neon schema `payments`), deploy Render Free (Docker).
- **Consecuencias:** Complejidad operativa +1 servicio, pero SDKs nativos, tipado fuerte, aislamiento seguridad, escalable.

---

## 16. Changelog

> Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) + [SemVer](https://semver.org/lang/es/)

## [0.9.1] - 2026-12-05 — Consolidación bitácora + Backend listo producción + Docs actualizadas

### Corregido — Documentación
- **Bitácora unificada**: 6 archivos mensuales → 1 solo `BITACORA.md` (32 KB) organizado por mes y día; eliminado `docs/bitacora/` + `docs/archive/` + directorios legacy vacíos (`api/`, `deployment/`, `payments/`, `security/`, `testing/`).
- **Fuente única técnica**: `TECHNICAL-DOCUMENTATION.md` (74 KB) mantiene todo lo técnico; `README.md` actualizado con estructura final (4 ítems: `TECHNICAL-DOCUMENTATION.md`, `README.md`, `BITACORA.md`, `adr/`).
- **ADRs preservados**: 3 decisiones arquitectónicas append-only (`adr/0001..0003`).

### Corregido — Backend (Django) — Listo para producción (código de negocio)
- **Auth JWT completo**: login/register/me/logout, rotation + blacklist (S-06), throttling (S-05), validación cuenta activa/bloqueada (S-04).
- **Permisos endurecidos**: `IsFabril`, `IsOwnerOrFabril` defensivo (S-15), `FormulaProductoViewSet` protegido (S-03).
- **Serializers seguros**: campos explícitos + `read_only_fields` en dinero/estado (S-07); `numero_pedido/numero_orden` generados correlativos (S-08).
- **Flujo fabril+ventas (A1+B1+C1)**: compras/producción/ventas con `transaction.atomic()` + `select_for_update()`; stock descuenta/devuelve 1 vez; cancelación idempotente.
- **Tests**: 29/29 OK (SQLite in-memory, `settings_test.py`).
- **Settings prod-ready**: `SECRET_KEY` obligatorio sin fallback, `ALLOWED_HOSTS`/`CORS_ALLOWED_ORIGINS` por env, HSTS/SSL headers (S-12).

### Corregido — Base de Datos (PostgreSQL) — Lista para producción
- 39 tablas, 19 migraciones aplicadas, 144 índices (79 negocio), 6 CHECK, 8 `GeneratedField` STORED, `fecha_actualizacion` con `auto_now=True`.
- Radiografía exacta regenerada: `backend/database/Erp_TiendaSoap.sql` (`pg_dump --schema-only`).
- Docker reproducible: `docker-compose.yml` (volumen `stefany-pgdata`, `restart: unless-stopped`, healthcheck).
- Backup previo: `backend/database/backups/TiendaSoap_20261204_204939.dump` (local, sin commit).

### Pendientes antes de exponer a internet (ops, no lógica)
- **S-11 (MANUAL, crítico)**: Rotar credenciales filtradas históricamente (DB password, R2 keys, `SECRET_KEY`) + `git filter-repo` purge.
- `.env` real de producción (no ejemplo), WSGI/ASGI (gunicorn/uvicorn), `collectstatic`, logging/monitorización, backups automáticos, CI con tests.

---

## [1.0.0] - 2026-12-10 — Fase 2 Frontend Comercial Completa: Inicio → Catálogo → Detalle → Carrito → Checkout → Confirmación → Pago → Entrega → Historial

### Agregado — Frontend Comercial (Expo + React Native Web + TypeScript)
- **Pantallas nuevas (9)**: `Inicio`, `Catalogo`, `DetalleProducto`, `Carrito`, `Checkout`, `Confirmacion`, `Pago`, `Entrega`, `Historial` (todas funcionales, typecheck OK, build web OK).
- **Navegación**: Tab **Inicio** (primera) + Catalogo, Carrito, Historial, Perfil; `NombrePantalla` + `inicio`, `detalleProducto`, `pago`, `entrega`.
- **Tipos** (`models/producto.ts`): `ProductoCatalogo`, `ItemCarrito`, `Aroma`, `CatalogoResponse` alineados con `ProductoCatalogoSerializer`.
- **Catálogo real**: `GET /api/produccion/productos-terminados/catalogo/` paginado 20, grid 2 cols con imagen (`imagenProducto`), nombre, chips tipo/peso, precio verde.
- **DetalleProducto**: Parámetros fijos (Peso/Base/Duración) + contador cantidad + regla `requeridos = cantidad × aromas_por_unidad` + grilla aromas con `+/-` + validación "Distribución completa" + "Añadir al carrito".
- **CarritoStore (Zustand + AsyncStorage)**: merge por clave `id_producto|aromas[]`, `+/-`, quitar, `totalItems()`, `totalPrecio()`, persistente.
- **Carrito**: lista real con `+/-`, 🗑, resumen, total, "Continuar al pago".
- **Checkout**: `POST /ventas/pedidos/` (metadatos) + `POST /ventas/carritos/` por línea (precio server-side); navega a `confirmacion` con `numero_pedido`.
- **Confirmación**: `GET /ventas/pedidos/?numero_pedido=` → resumen completo (items, subtotal/descuento/IVA/envío/total, estado badge, método/estado pago).
- **Pago**: Declaración `transferencia`/`efectivo`/`tarjeta` → `POST /ventas/pagos/` (estado `pendiente`); fabril confirma → `estado_pago='pagado'`.
- **Entrega**: `GET /ventas/envios/?id_pedido__numero_pedido=` → tracking, fechas, dirección, estado badge.
- **Historial**: `GET /ventas/pedidos/` paginado 20, estado badge coloreado, total, método pago.

### Agregado — Tipos y Contratos
- `models/producto.ts`: `ProductoCatalogo`, `ItemCarrito`, `Aroma`, `CatalogoResponse`, `ProductoTerminado` legacy.
- `models/pedido.ts`: `Pedido`, `Venta` (existentes).
- `models/paginacion.ts`: `RespuestaPaginada<T>`, `extraerResultados()`.
- `servicio/api.ts`: Axios interceptores (Bearer + refresh single-flight + `sesion-expirada`).
- `servicio/auth.ts`: `login`, `register`, `fetchMe`, `logout`, `normalizarSesion` (tolerante a contratos backend variables).

### Agregado — Navegación y UI
- `ContextoNavegacion.tsx`: pila array (`navegar` empuja, `reemplazar` resetea, `volver` saca); `NombrePantalla` + 4 nuevas.
- `AppRoutes.tsx`: mapa por rol (`PANTALLAS_CLIENTE`/`PANTALLAS_FABRIL`); resuelve componente por `pantalla` actual.
- `BarraTabs.tsx`: 5 tabs cliente (`inicio`, `catalogo`, `carrito`, `historial`, `perfil`); `ES_RAIZ_CLIENTE` auto.
- `componentes/imagenProducto.ts`: mapa `nombre/peso` → `require()` assets (`p_100gr.png`, `p_75gr.png`, `p_animalitos.png`, `p_huellitas.png`, `p_piecitos.png`).
- `contexto/CarritoStore.ts`: Zustand + `persist` + `AsyncStorage`; merge por clave `id_producto|aromas[]`.

### Agregado — Backend (ya existía, ahora consumido)
- `GET /api/produccion/productos-terminados/catalogo/`: paginado 20, `ProductoCatalogoSerializer` (sin `precio_costo`, `stock_reservado`), `aromas_por_unidad`, `aromas[]`.
- `GET /api/produccion/aromas/`: 25 aromas para grilla selección.
- `POST /api/ventas/pedidos/` + `POST /api/ventas/carritos/`: pedido nace `pendiente`/`estado_pago=pendiente`; líneas van a `/carritos/` (precio server-side).
- `POST /api/ventas/pagos/`: cliente declara pago (`transferencia`/`efectivo`/`tarjeta`) → estado `pendiente`; fabril `PATCH` confirma → `Pedido.estado_pago='pagado'`.
- `GET /api/ventas/envios/?id_pedido=`: tracking, fechas, dirección, estado (requiere `filterset_fields=["id_pedido"]` en `EnvioViewSet`).
- `GET /api/ventas/pedidos/`: paginado, filtra por owner (`IsOwnerOrFabril`).

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle, assets incluidos)
```

### Pendientes (Post 1.0.0)
- [ ] **Imágenes Opción B**: `ProductoTerminado.imagen` FK + `sync_r2` + `imagen_url` en serializer.
- [ ] **Backend aromas en carrito**: `Carrito.aromas_seleccionados` (JSONField) + validación `len(aromas) == cantidad * aromas_por_unidad` + `aromas ⊆ producto.aromas_permitidos`.
- [ ] **Confirmación por `id_pedido`**: navegar con `id_pedido` + `GET /pedidos/{id}/` + serializer nested `carrito`.
- [ ] **`EnvioViewSet.filterset_fields = ["id_pedido"]`** para que `/envios/?id_pedido=` funcione.
- [ ] **Register pide `direccion`/`ciudad`** → `ContextoAuth.register` los envía.
- [ ] **React Query** para cache/loading/error en catálogo, historial, confirmación.
- [ ] **S-11 MANUAL**: Rotar credenciales filtradas + `git filter-repo` purge.

---

## [1.1.0] - 2026-12-11 — Fase 3: Reestructuración Arquitectónica Frontend (Layout System + Feature-based)

### Agregado — Layout System Compartido (`shared/layout/`)
- **`Container` (Wrapper Pattern)**: Contenedor responsive con `maxWidth` configurable (default 1100px), padding responsive por breakpoint (mobile 16px / tablet 24px / desktop 32px), centrado automático via `alignSelf: center` en RN web. Factory Methods: `screen`, `wide`, `narrow`, `full`.
- **`Screen` (Composite Pattern)**: Componente base de pantalla que compone `StatusBar` + `SafeAreaView` + `Container` + `floatingContent` opcional. Factory Methods: `content` (1100px), `form` (520px), `dashboard` (1400px), `full` (sin límite), `modal` (sin SafeArea).
- **Principios POO aplicados**: Single Responsibility (layout horizontal vs vertical), Open/Closed (props extensibles), Composite (trata primitivas y contenedores uniformemente), Factory Method (variantes semánticas), Encapsulación (lógica breakpoint privada).

### Refactor — Pantallas Críticas con Layout System
- **`Inicio.tsx`**: Usa `ScreenVariants.content` (maxWidth 1100 centrado). Hero tipografía ajustada (32px, lineHeight 40), subtítulo fluido (sin `maxWidth: 320` fijo). CTA navegable (`TouchableOpacity` + `useNavegacion`).
- **`Catalogo.tsx`**: Usa `ScreenVariants.content`. Elimina padding manual del contenedor (lo maneja `Container`). Tarjetas con sombra sutil (`shadowOpacity: 0.08`, `elevation: 2`) en vez de border. Grid 2 cols contenido en container centrado → **fix "todo agrandado en web"**.

### Estructura Feature-based Creada (Migración Incremental)
```
src/features/
  auth/          (screens, context, api, types)          ← ContextoAuth → aquí
  catalog/       (screens, components, hooks, api, assets)← Inicio, Catalogo, DetalleProducto, CarouselAromas, imagenProducto
  cart/          (screens, store, api, types)             ← CarritoStore, Carrito, Checkout, Confirmacion
  orders/        (screens, api)                           ← Pago, Entrega, Historial
  profile/       (screens)                                ← Perfil
  fabril/        (dashboard, inventory, purchases,        ← Dashboard, Inventario, Compras, Produccion, Ventas, Usuarios
                  production, sales, users, api)
```

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
```

### Decisiones
1. **Migración incremental**: Fase 1 = layout system + pantallas críticas. Fases siguientes = mover una feature a la vez, verificar `tsc`/build, commitear.
2. **POO en comentarios obligatorio**: cada componente documenta patrón, responsabilidades, principios SOLID. Código auto-explicativo para onboarding.
3. **`maxWidth: 1100` default**: ancho lectura óptimo (~75 chars/línea), centrado nativo RN web sin media queries.
4. **No tocar backend**: esta fase solo frontend structure + layout.

### Pendientes (Fase 3 continuada)
- [x] Mover `ContextoAuth` → `features/auth/context/AuthContext.tsx` + actualizar imports.
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Mover `servicio/api.ts` → `shared/api/client.ts` + interceptors.
- [x] Mover `servicio/auth.ts` → `features/auth/api/auth.api.ts`.
- [ ] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [ ] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para nueva estructura.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

---

## [1.1.2] - 2026-12-11 — Fase 3: Migración Feature Cart Completa (Store + API + Screens)

### Agregado — Feature Cart (`features/cart/`)
- **`types.ts`**: Tipos dominio cart (`ItemCarrito`, `CarritoState`, `claveItem`, `CheckoutPayload`, `PedidoCreado`). Single Source of Truth. `claveItem = \`${id_producto}|${aromas_ordenados}\`` encapsula merge key.
- **`store/cart.store.ts`** (Store Pattern + Persist Middleware): Zustand store persistente (AsyncStorage). Acciones: `agregarItem` (merge por clave), `quitarItem`, `actualizarCantidad` (cantidad≤0 → borra), `vaciar`, `totalItems()`, `totalPrecio()`. Selectores conveniencia: `useCarritoItems`, `useCarritoTotalItems`, `useCarritoTotalPrecio`, `useCarritoActions`. Factory `createCartStore` separada (testabilidad). Persist config: `name="carrito-store"`, `partialize` solo `items`.
- **`api/checkout.api.ts`** (Facade Pattern): Capa HTTP pura. `crearPedido` (POST `/ventas/pedidos/` metadatos), `addLineaCarrito` (POST `/ventas/carritos/` líneas, precio server-side), `checkoutCompleto` orquesta ambos. Tipado estricto.
- **`screens/CartScreen.tsx`**: UI carrito `ScreenVariants.content`, lista +/−/🗑, resumen, navega checkout.
- **`screens/CheckoutScreen.tsx`**: UI checkout dirección/método pago/resumen, `checkoutCompleto`, vacía carrito, navega confirmación con `numero_pedido`.
- **`screens/ConfirmationScreen.tsx`**: UI confirmación fetch `GET /ventas/pedidos/?numero_pedido=`, resumen completo (items, totales, badges estado), botones "Seguir comprando"/"Ver historial".
- **`index.ts`**: Barrel export limpio.

### Refactor — Consumidores actualizados
- **`AppRoutes.tsx`**: `CartScreen`, `CheckoutScreen`, `ConfirmationScreen` importados desde `features/cart`.

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **Checkout real Django**: Pedido nace `estado=pendiente`/`estado_pago=pendiente` (cabecera `/pedidos/`); líneas van a `/carritos/` (precio lo fija servidor). `checkoutCompleto` orquesta secuencia.
2. **Merge por clave compuesta**: `claveItem = \`${id}|${aromas.sort()}\`` evita duplicados mismo producto+aromas; suma cantidades.
3. **`partialize` en persist**: Solo `items` se guarda en AsyncStorage (acciones/selectores son funciones, no serializables).
4. **Factory `createCartStore`**: Separada del `create()` para testabilidad y claridad (Factory Pattern).
5. **Selectores de conveniencia exportados**: DRY en componentes; `useCarritoItems()` vs selector inline.

### Pendientes actualizados (Fase 3 continuada)
- [ ] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [ ] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para nueva estructura completa.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

---

## [1.1.1] - 2026-12-11 — Fase 3: Migración Feature Auth Completa (Context + API + Screens)

### Agregado — Feature Auth (`features/auth/`)
- **`types.ts`**: Tipos compartidos dominio auth (`LoginPayload`, `RegisterPayload`, `LoginResponse`, `AuthState`, `RespuestaAuthCruda`). Single Source of Truth para contratos frontend ↔ backend.
- **`api/auth.api.ts`** (Facade Pattern): Capa HTTP pura sin estado. Funciones: `login`, `register`, `fetchMe`, `logout`, `refreshSession`, `updateProfile`. Normaliza `access`/`token` (compatibilidad backend). Single Responsibility: SOLO comunicación HTTP + normalización.
- **`context/AuthContext.tsx`** (Context Pattern): Provider + Custom Hooks (`useAuth`, `useIsFabril`, `useIsAuthenticated`). Estado: `usuario`, `tipo`, `isAuthenticated`, `loading`. Acciones: `login`, `register`, `logout`, `checkSession`. Punto único mutación `aplicarSesion`. Escucha evento `sesion-expirada` del interceptor HTTP. POO: Single Responsibility, Open/Closed, Encapsulation.
- **`screens/LoginScreen.tsx`**, `RegisterScreen.tsx`: UI con validación local, `ScreenVariants.form` (maxWidth 520 centrado), navegación según rol (`fabril→dashboard`, `cliente→catalogo`). `autoComplete` estándar (no `autoCompleteType`).
- **`index.ts`**: Barrel export limpio.

### Agregado — Shared API (`shared/api/`)
- **`client.ts`** (Facade Pattern): Cliente HTTP único (axios) con interceptors REQUEST/RESPONSE. Single-flight refresh (`refreshPromise`), helpers storage (`setTokens`, `getAccessToken`, `clearTokens`). Emite evento `sesion-expirada` al fallar refresh para que AuthContext reaccione. Oculta axios/AsyncStorage de features (Dependency Inversion).
- **`index.ts`**: Barrel export (`api`, `BASE_URL`, `setTokens`, `getAccessToken`, `clearTokens`).

### Refactor — Consumidores actualizados
- **`App.tsx`**: `ProveedorAuth` importado desde `features/auth`.
- **`AppRoutes.tsx`**: `useAuth`, `useIsFabril`, `LoginScreen`, `RegisterScreen` importados desde `features/auth`.

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **`autoComplete` en vez de `autoCompleteType`**: Propiedad estándar RN Web/TextInput; `autoCompleteType` no existe en tipos TypeScript de RN.
2. **Rutas relativas correctas**: `../../../shared/api/client` y `../../../models/usuario` desde `features/auth/*` (3 niveles: api/context → auth → features → src).
3. **Facade Pattern en `shared/api/client.ts`**: Frontera estable; features dependen de abstracción (`api.get/post/put`), no de axios/AsyncStorage directo.
4. **Single-flight refresh**: Variable `refreshPromise` + `.finally(() => refreshPromise = null)` evita race conditions 401→refresh paralelos.
5. **Evento custom `sesion-expirada`**: Comunicación unidireccional shared → feature sin importar feature en shared (inversión de dependencia).

### Pendientes actualizados (Fase 3 continuada)
- [x] Mover `CarritoStore` → `features/cart/store/cart.store.ts` + actualizar imports.
- [x] Mover `componentes/imagenProducto.ts` → `features/catalog/assets.ts`.
- [x] Mover `CarouselAromas` → `features/catalog/components/` + fix assets (require map, no rutas string).
- [ ] Migrar `DetalleProducto`, `Pago`, `Entrega`, `Historial`, `Perfil` a sus features correspondientes.
- [ ] Migrar pantallas fabril a `features/fabril/*`.
- [ ] Actualizar `AppRoutes.tsx` y `BarraTabs.tsx` para nueva estructura completa.
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa.
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas).

---

## [1.1.3] - 2026-12-11 — Fase 3: Migración Feature Catalog Completa (Assets + CarouselAromas)

### Agregado — Feature Catalog (`features/catalog/`)
- **`assets.ts`** (Module Pattern): Single Source of Truth para imágenes catálogo.
  - `imagenProducto(producto)`: mapa por nombre exacto + fallback por peso → `require()` assets/product/ (5 productos mapeados).
  - `imagenSliderAroma(slug)`: mapa por slug (25 aromas) → `require()` assets/sliders/${slug}/${slug}-1.jpg.
  - `imagenesSliderAroma(slug)`: extensible para galerías.
  - POO: Module Pattern (objeto literal + cierre léxico), encapsulación de paths, Single Responsibility.
- **`components/CarouselAromas.tsx`**: Carrusel aromas con efecto flip (naipe).
  - Fetch `/produccion/aromas/` paginado, filtra `activo=true`.
  - Auto-play web, tap-to-flip móvil.
  - Imágenes vía `imagenSliderAroma(slug)` (**`require()` estático**, no `source={{uri: string}}` que rompe build web).
  - Descripciones fallback locales si BD no trae `descripcion`.
  - POO: Single Responsibility, Dependency Inversion (`shared/api/client`).
- **`index.ts`**: Barrel export (`assets`, `CarouselAromas`).
- **`models/producto.ts`**: Tipos separados:
  - `Aroma` completo (`id_aroma`, `nombre`, `descripcion`, `activo`) — para API `/aromas/`.
  - `AromaSimple` (`id`, `nombre`) — para anidado en `ProductoCatalogo.aromas`.

### Refactor — Consumidores actualizados
- **`Inicio.tsx`**: `CarouselAromas` importado desde `features/catalog`.
- **`Catalogo.tsx`**: `imagenProducto` importado desde `features/catalog`.
- **`componentes/index.tsx`**: Limpieza exports antiguos (CarouselAromas, imagenProducto movidos a features).

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB, 27 assets sliders incluidos)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **`require()` estático > `source={{uri: string}}` dinámico**: Metro/Expo resuelve `require()` en build; rutas string (`../assets/sliders/${slug}/...`) fallan en bundle web. Solución: mapa `require()` estático en `assets.ts` con 25 entradas.
2. **Paths relativos correctos**: Desde `features/catalog/assets.ts` → `src/assets/` = `../../assets/` (catalog → features → src → assets).
3. **Separación `Aroma` vs `AromaSimple`**: API `/aromas/` devuelve objeto completo; anidado en `ProductoCatalogo` solo trae id+nombre. Dos interfaces evitan confusión y sobre-fetching.
4. **Module Pattern en `assets.ts`**: Objeto literal con `require()` privados; funciones exportadas como API pública. Alternativa ligera a clases para utilidades sin estado.

### Pendientes actualizados (Fase 3 continuada)
- [x] Migrar `Pago`, `Entrega`, `Historial` → `features/orders/`
- [ ] Migrar `DetalleProducto` → `features/catalog/screens/` (o features/cart si es detalle producto)
- [ ] Migrar `Perfil` → `features/profile/`
- [ ] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

---

## [1.1.4] - 2026-12-12 — Fase 3: Migración Feature Orders Completa (Pagos + Entregas + Historial)

### Agregado — Feature Orders (`features/orders/`)
- **`types.ts`**: Tipos dominio orders (`PagoPayload`, `PagoCreado`, `Envio`, `PedidoHistorial`, `PedidosResponse`, `PagoParams`, `EntregaParams`, `MetodoPago`). Single Source of Truth. Helper `extraerIdPedido(numero_pedido)` convierte "PED-YYYYMMDD-XXXX" → id_pedido numérico.
- **`api/orders.api.ts`** (Facade Pattern): Capa HTTP pura tipada.
  - `declararPago(payload)`: POST `/ventas/pagos/` (estado='pendiente', fabril confirma → estado_pago='pagado').
  - `obtenerEnvioPorPedido(id_pedido)`: GET `/ventas/envios/?id_pedido=` (requiere `filterset_fields = ["id_pedido"]` en `EnvioViewSet`).
  - `obtenerHistorial(page)`: GET `/ventas/pedidos/` paginado (filtra por owner via `IsOwnerOrFabril`).
  - `extraerIdPedido(numero_pedido)`: Helper regex extrae ID numérico final.
  - Re-exporta tipos para consumidores (rompe ciclos import `screen → api → types → screen`).
  - POO: Facade, Dependency Inversion (`shared/api/client`), Single Responsibility.
- **`screens/PaymentScreen.tsx`**: UI declaración pago (transferencia/efectivo/tarjeta).
  - Validación local: transferencia requiere referencia, tarjeta requiere comprobante.
  - `ScreenVariants.content`, `declararPago` API, navega a confirmación.
  - `autoComplete="off"` en inputs sensibles.
- **`screens/DeliveryScreen.tsx`**: UI tracking/envío.
  - Fetch envío por `id_pedido` (usa `extraerIdPedido`).
  - Estados badge coloreados (entregado/enviado/pendiente/cancelado/devuelto).
  - Formato fecha ES, tracking monospace, observaciones opcionales.
  - Fallback "No hay envío registrado aún" con icono 📦.
- **`screens/HistoryScreen.tsx`**: Historial paginado pedidos usuario autenticado.
  - `obtenerHistorial(page)` con scroll infinito (`onEndReached`).
  - Tarjetas: numero_pedido, estado badge, fecha, total, metodo_pago.
  - Tap → Alert detalle; empty state con CTA a catálogo.
  - Usa `useAuth` (backend filtra por owner).
- **`index.ts`**: Barrel export (tipos, api, pantallas).

### Refactor — Consumidores actualizados
- **`AppRoutes.tsx`**: `PaymentScreen`, `DeliveryScreen`, `HistoryScreen` importados desde `features/orders`.

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **`extraerIdPedido()` helper**: `numero_pedido` viene como "PED-20261211-001" pero `/envios/` filtra por `id_pedido` numérico. Extrae último segmento numérico con regex.
2. **`obtenerEnvioPorPedido` usa `id_pedido`**: Backend `EnvioViewSet` requiere `filterset_fields = ["id_pedido"]` para que `?id_pedido=` funcione (pendiente en backend).
3. **Re-export tipos en `orders.api.ts`**: Evita import circular `screen → api → types → screen`; screens importan tipos desde `api`.
4. **`autoComplete="off"` en inputs pago**: Referencia transferencia y comprobante tarjeta son datos sensibles; evita autocompletado navegador.
5. **`useNavegacion()` sin generics**: El hook no acepta type params; casting inline `parametros.numero_pedido as string`.

### Pendientes actualizados (Fase 3 continuada)
- [x] Migrar `Perfil` → `features/profile/`
- [ ] Migrar `DetalleProducto` → `features/catalog/screens/` (o features/cart si es detalle producto)
- [ ] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

---

## [1.1.5] - 2026-12-12 — Fase 3: Migración Feature Profile Completa

### Agregado — Feature Profile (`features/profile/`)
- **`types.ts`**: Tipos dominio profile (`PerfilEditable`, `PerfilResponse`, `PerfilState`). `PerfilEditable` = campos permitidos por backend PUT `/auth/me/` (nombre, apellido, telefono, direccion, ciudad). `PerfilResponse` extiende `Usuario`.
- **`api/profile.api.ts`** (Facade / Re-export Pattern): Re-exporta `fetchMe`/`updateProfile` de `features/auth/api/auth.api.ts` como `obtenerPerfil`/`actualizarPerfil`. **Principio DRY**: no duplica lógica HTTP; mismo endpoint `/auth/me/`. Re-exporta tipos `Usuario`, `PerfilEditable`, `PerfilResponse`.
- **`screens/ProfileScreen.tsx`**: UI perfil con `ScreenVariants.content`.
  - Carga datos desde `useAuth` (ya vienen del login/checkSession) o fallback `obtenerPerfil()`.
  - Formulario 5 campos: nombre, apellido, telefono, direccion, ciudad.
  - `autoComplete` semánticos: `name`, `family-name`, `tel`, `street-address`, `address-line2`.
  - Botón "Guardar cambios" + `Alert.confirm` en logout.
  - Estados: loading inicial, saving, error.
- **`index.ts`**: Barrel export (tipos, api, pantalla).

### Refactor — Consumidores actualizados
- **`AppRoutes.tsx`**: `ProfileScreen` importado desde `features/profile` para ambos roles (cliente y fabril).

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **Re-export desde `auth.api.ts` (DRY)**: Mismo endpoint `/auth/me/` GET/PUT; no sentido duplicar `fetchMe`/`updateProfile`. `profile.api.ts` es facade semántico que renombra funciones.
2. **`autoComplete` semánticos**: `name`, `family-name`, `tel`, `street-address`, `address-line2` (no `address-level2` que no existe en RN types).
3. **Carga híbrida**: Prioriza `useAuth().usuario` (ya cargado en login/checkSession); fallback a `obtenerPerfil()` si falta data. Evita request extra en caso normal.
4. **Perfil único para multi-rol**: Misma pantalla sirve cliente/fabril; backend controla visibilidad/permisos via serializer.

### Pendientes actualizados (Fase 3 continuada)
- [x] Migrar `DetalleProducto` → `features/catalog/screens/`
- [x] Migrar pantallas fabril a `features/fabril/*`
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

---

## [1.1.6] - 2026-12-12 — Fase 3: Migración DetalleProducto + Pantallas Fabril Completas (6 módulos)

### Agregado — Feature Catalog: DetalleProducto (`features/catalog/screens/`)
- **`ProductDetailScreen.tsx`**: Migración completa de `DetalleProducto`.
  - `ScreenVariants.content`, `useCarritoStore`, `useNavegacion`
  - Lógica selección aromas: `requeridos = cantidad × aromas_por_unidad`, grilla toggle, validación "Distribución completa"
  - Parámetros fijos mockup (Peso/Base/Duración), contador cantidad, botón "Añadir al carrito"
  - POO: Single Responsibility, Dependency Inversion (cart store, navigation)

### Agregado — Feature Fabril (`features/fabril/`) — 6 Subdominios
- **`types.ts`**: Tipos dominio fabril + `TARJETAS_DASHBOARD` (config declarativa) + `DashboardResumen`.
- **`api/fabril.api.ts`** (Facade Pattern): Capa HTTP pura tipada (9 funciones).
  - `listarMateriasPrimas`, `listarStock`, `listarCompras`, `listarProveedores`, `listarProductosTerminados`, `listarOrdenesProduccion`, `listarVentas`, `listarPedidos`, `listarUsuarios`
  - Usa `extraerResultados` para manejar paginación DRF (`{count, next, previous, results}`) → array plano
  - POO: Facade, Dependency Inversion (`shared/api/client`), Single Responsibility.
- **6 Pantallas Fabril** (subdominios con `ScreenVariants.dashboard` maxWidth 1400):
  - `dashboard/screens/DashboardScreen.tsx`: Tarjetas navegación + resumen rápido (fetch paralelo 4 endpoints)
  - `inventory/screens/InventoryScreen.tsx`: Materias primas + stock + badge activo/inactivo
  - `purchases/screens/PurchasesScreen.tsx`: Compras con factura, fecha, estado, total
  - `production/screens/ProductionScreen.tsx`: Órdenes + productos terminados (ListFooterComponent)
  - `sales/screens/SalesScreen.tsx`: Ventas con total acumulado, fecha, tipo, vendedor
  - `users/screens/UsersScreen.tsx`: Usuarios con avatar inicial, email, badge tipo (fabril/cliente)
- **Barrel exports**: `features/fabril/index.ts` + subdominios `dashboard/`, `inventory/`, `purchases/`, `production/`, `sales/`, `users/`

### Refactor — Consumidores actualizados
- **`AppRoutes.tsx`**: Imports Fabril desde `features/fabril` (`DashboardScreen`, `InventoryScreen`, `PurchasesScreen`, `ProductionScreen`, `SalesScreen`, `UsersScreen`)

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **Subdominios en `features/fabril/`**: Cada módulo (dashboard, inventory, purchases, production, sales, users) en su carpeta con `screens/` + `index.ts`. Escalable y mantiene Single Responsibility.
2. **`ScreenVariants.dashboard` (maxWidth 1400)**: Pantallas fabriles usan ancho mayor para tablas/listas densas.
3. **`extraerResultados` en Fabril API**: Maneja paginación DRF (`{count, next, previous, results}`) → devuelve array plano para FlatList.
4. **`TARJETAS_DASHBOARD` en types.ts**: Configuración declarativa de tarjetas navegación; fácil añadir/quitar módulos.
5. **Imports corregidos**: Desde `features/fabril/*/screens/` → `../../../../` (4 niveles) para `tema/`, `navegacion/`, `shared/`, `features/auth`.

### Pendientes actualizados (Fase 3 final)
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [x] Limpiar `pantallas/`, `contexto/`, `servicio/` antiguos tras migración completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

---

## [1.1.7] - 2026-12-12 — Fase 3: Limpieza Legacy + Migración Inicio/Catálogo Completas

### Agregado — Feature Catalog: Inicio + Catálogo (`features/catalog/screens/`)
- **`HomeScreen.tsx`** (ex `InicioScreen`): Migración completa.
  - `ScreenVariants.content`, `CarouselAromas` (features/catalog), CTA navegable a catálogo
  - Hero "Jabones Artesanales", slider aromas auto-play, botón "Ver catálogo completo"
- **`CatalogScreen.tsx`** (ex `CatalogoScreen`): Migración completa.
  - `ScreenVariants.content`, grid 2 cols, `imagenProducto` (features/catalog/assets)
  - Fetch paginado `/produccion/productos-terminados/catalogo/`, scroll infinito
  - Tarjetas con sombra sutil, chips tipo/peso, precio verde

### Refactor — Consumidores actualizados
- **`hooks/useAuth.ts`**: Import `useAuth`/`useIsFabril` desde `features/auth`
- **`AppRoutes.tsx`**: Imports `HomeScreen`, `CatalogScreen`, `ProductDetailScreen` desde `features/catalog`

### Eliminado — Directorios Legacy (`src/`)
- `src/pantallas/` — 19 archivos eliminados (migración completa a features/*)
- `src/contexto/` — 2 archivos eliminados (ContextoAuth → features/auth, CarritoStore → features/cart)
- `src/servicio/` — 4 archivos eliminados (api.ts → shared/api, auth.ts → features/auth, fabril.ts → features/fabril)
- `src/componentes/imagenProducto.ts` — Eliminado (→ features/catalog/assets.ts)
- `src/componentes/CarouselAromas.tsx` — Eliminado (→ features/catalog/components/)

### Verificación
```bash
cd frontend
npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web --output-dir dist  # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test  # ✅ 29/29 OK
```

### Decisiones
1. **Renaming en migración**: `InicioScreen` → `HomeScreen`, `CatalogoScreen` → `CatalogScreen` = consistencia naming inglés en features.
2. **Eliminación física legacy**: Solo tras `grep -r` confirmar 0 referencias (`pantallas/`, `contexto/`, `servicio/`, `componentes/imagenProducto.ts`, `componentes/CarouselAromas.tsx`).
3. **Estructura final features/**: Cada dominio aislado con `types/`, `api/`, `screens/`, `components/`, `index.ts` = bounded contexts verdaderos.

### Pendientes finales (Fase 3 completada → Fase 4)
- [ ] Actualizar `BarraTabs.tsx` para usar nueva estructura completa
- [ ] Backend: extraer `ventas/services/checkout.py` y `payments.py` (views finas)
- [ ] Backend: añadir `filterset_fields = ["id_pedido"]` a `EnvioViewSet`

---

## [1.1.8] - 2026-12-13 — Decisión Arquitectónica: Plan B (Two Apps Frontend) + Verificación API Backend Completa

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

### Verificación
```bash
cd frontend && npx tsc --noEmit          # ✅ 0 errores TypeScript strict
npx expo export --platform web           # ✅ build web exitoso (1.1MB bundle)
cd ../backend && .venv/bin/python manage.py test core tests_api  # ✅ 29/29 OK
```

### Decisiones
1. **Two Apps > One App** para separación comercial/admin: bundle size, seguridad, deploy independence
2. **Shared package** = single source of truth para UI/UX consistente entre apps
3. **npm link** = desarrollo local sin publicar a registry
4. **Backend intacto** = API única, roles via JWT claim, frontend decide qué consumir

---

## [1.2.0] - 2026-12-13 — FASE 1: Extraer Shared Package (@stefany/shared)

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

### Próximas Fases
- **FASE 2**: Crear `frontend-cliente` con features auth, catalog, cart, orders, profile
- **FASE 3**: Crear `frontend-fabril` con features dashboard, inventory, purchases, production, sales, users
- **FASE 4**: Configurar deploys (Vercel cliente, Render fabril) + CI/CD
- **FASE 5**: Backend refinements (services layer, filterset_fields EnvioViewSet)

---

## [0.9.1] - 2026-12-05 — Consolidación bitácora + Backend listo producción + Docs actualizadas

### Corregido — Consolidación
- **UN solo documento técnico** (`TECHNICAL-DOCUMENTATION.md`) que reemplaza 10 archivos `.md` dispersos
- Bitácora mensual preservada en `docs/bitacora/` (NO es documento técnico)
- `Seguimiento_StefanyERP.xlsx` archivado en `docs/archive/`
- `docs/adr/`, `docs/api/`, `docs/deployment/`, `docs/payments/`, `docs/security/`, `docs/testing/` conservados como referencia histórica

### Corregido — Base de Datos radiografiada y mejorada (2026-12-04 tarde)
- **D1**: `codigo_producto` / `ruc_ci` → `null=True, blank=True, unique=True` (evita `""` duplicado)
- **D1**: 11 fechas que "mentían" → `null=True, blank=True` en `envio.fecha_envio/entrega`, `orden_produccion.fecha_inicio/fin`, `detalle_fase.fecha_inicio/fin`, `seguimiento.fecha_fin_real/control_calidad`, `compra.fecha_recepcion`, `merma_stock.fecha_procesamiento`, `stock_materia_prima.fecha_vencimiento`
- **D2**: 6 `CHECK` constraints a nivel BD (`ck_detalle_fase_estado`, `ck_merma_tipo`, `ck_merma_motivo`, `ck_movimiento_stock_uno_solo`)
- **D2**: **79 índices** creados (kardex, pedidos por estado/fecha, stock por vencimiento/estado, producción, ventas, envíos, pagos)
- **D3**: **8 `GeneratedField` persistidos** (PostgreSQL): `detalle_compra.subtotal`, `stock_materia_prima.cantidad_total`, `producto_terminado.stock_total/margen_ganancia`, `carrito.subtotal`, `detalle_venta.subtotal/ganancia_bruta/margen_porcentaje` — filtrables/ordenables/agregables en BD
- **D4**: `fecha_actualizacion = auto_now=True` en `ProductoTerminado` (actualiza en cada `save()`)
- `docker-compose.yml` reproducible + `restart: unless-stopped` + volumen nombrado `stefany-pgdata`
- `.env.example` para onboarding sin secretos
- `Erp_TiendaSoap.sql` regenerado con `pg_dump --schema-only` = radiografía exacta de la BD real (2726 líneas, 79 índices, 6 CHECK, 8 GENERATED)

### Migraciones nuevas (D1-D4)
- `compras.0002`: `DetalleCompra.subtotal` (GeneratedField), `fecha_recepcion` nullable, `Proveedor.ruc_ci` nullable
- `ventas.0005`: `Carrito.subtotal`, `DetalleVenta.ganancia_bruta/margen_porcentaje/subtotal` (GeneratedFields), fechas nullable en `Envio`, índices en `Pedido/Envio/Pago/Venta`
- `inventario.0004`: `StockMateriaPrima.cantidad_total` (GeneratedField), fechas nullable, índices en `MovimientoStock/StockMateriaPrima`
- `produccion.0006`: `ProductoTerminado.stock_total/margen_ganancia` (GeneratedFields), `fecha_actualizacion=auto_now`, fechas nullable, índices, CHECK constraints en `DetalleFaseProduccion/MermaProduccion`

### Tests
- Suite completa: **29/29 OK** (SQLite in-memory + PostgreSQL real verificado)

### Documentación
- `docs/08-ROADMAP.md`: BD marcada ✅ radiografiada
- `docs/CHANGELOG.md`: Entrada detallada 2026-12-04 tarde
- `backend/database/Erp_TiendaSoap.sql`: **Regenerado con `pg_dump --schema-only`** = radiografía exacta

---

## [0.8.0] - 2026-12-04 — Sprint 2 Backend Fabril+Ventas completado

### Corregido — Seguridad (S-01..S-15)
- **S-13**: `ALLOWED_HOSTS` desde variable de entorno (quita `10.0.2.2` hardcodeado)
- **S-14**: `UsuarioListSerializer` sin PII (`telefono`, `direccion`, `ciudad`) + `get_serializer_class` en `UsuarioViewSet`
- **S-15**: `IsOwnerOrFabril._owner_id` defensivo con `try/except` (evita 500 en FK rota)
- **S-06**: `token_blacklist` app + `ROTATE_REFRESH_TOKENS=True` + `BLACKLIST_AFTER_ROTATION=True` + `LogoutView` + endpoint `/auth/logout/`
- **S-03/04/05**: `FormulaProductoViewSet` con `IsFabril`, `CustomTokenObtainPairSerializer` valida `activo/estado`, Throttling `auth` 10/min, `register` 5/min

### Corregido — Bugs de integridad/contrato (BUG-01..BUG-11)
- **BUG-08**: `select_for_update()` en `PedidoViewSet.perform_update` y `VentaViewSet.perform_create` + validación stock suficiente antes de descontar
- **BUG-05/06/07**: `RegistrarCompraView` con `RegistrarCompraInputSerializer` (validación 400), `Decimal` en totales, `get_or_create` en `StockMateriaPrima`
- **BUG-01/02**: `numero_pedido` / `numero_orden` generados en `save()` (formato `PED-YYYYMMDD-XXXX`, `ORD-YYYYMMDD-XXXX`) + quitar `default=""`
- **BUG-03/04/11**: `PedidoSerializer`, `PagoSerializer`, `CarritoSerializer` con campos explícitos + `read_only_fields` en dinero/estado
- **BUG-09**: `RegisterSerializer` con `validate_password` + `min_length=8`

### Funcionalidad — Ciclo completo fabril+ventas
- **Compra → Stock ↑**: `RegistrarCompraView` transaccional crea `CompraMateriaPrima` + `DetalleCompra` + actualiza `StockMateriaPrima` (get_or_create) + `MovimientoStock` entrada
- **Producción → Insumos ↓ + Producto ↑**: `RegistrarProduccionView` atómico consume insumos FIFO (`select_for_update` + orden `fecha_vencimiento`) + crea `ProductoTerminado` stock + `MovimientoStock` entrada/salida
- **Pedido confirmado → Venta + DetalleVenta**: `PedidoViewSet.perform_update` (estado=confirmado) con `select_for_update` descuenta stock + crea `Venta` + `DetalleVenta` idempotente (`get_or_create`)
- **Cancelación → Stock devuelto + Venta inactiva**: `PedidoViewSet.perform_update` (estado=cancelado) devuelve stock una sola vez (`stock_devuelto` flag) + anula `Venta.activo=False`

### Permisos
- Cliente 403 en todo lo fabril (inventario, compras, producción, ventas admin, pagos, envíos)
- Fabril opera ciclo completo con `IsFabril` / `IsFabrilOrReadOnly` / `IsOwnerOrFabril`

### Tests
- 7 tests nuevos: compra, producción, venta, cancelación, pagos, permisos, stock
- Total: **29 tests pasando** (22 originales + 7 nuevos)

---

## [0.7.0] - 2026-12-01 — Sprint 1: Fundamentos + Auditoría + Bloque 1 Frontend

### Añadido — Documentación unificada
- Estructura `docs/` completa: README, CHANGELOG, ARCHITECTURE, DATA-MODEL, API, DEPLOYMENT, SECURITY, TESTING, PAYMENTS, ROADMAP, FRONTEND-BLOQUE1
- ADRs: 0001 (navegación), 0002 (Django vs Express), 0003 (Pasarela C#)
- Bitácora mensual: `docs/bitacora/2025-11.md` a `2026-12.md`
- Plantillas: `.env.example`, `.env.example.frontend`

### Corregido — Frontend Bloque 1 (Fase 0-4)
- **Fase 0**: `app.json` limpio, `.gitignore` correcto, SDK 57, deps al día, ESLint 9 flat config
- **Fase 1**: `api.ts` robusto (Axios + interceptores, refresh single-flight, timeout, evento expiración), `auth.ts` normalizado
- **Fase 2**: `ContextoAuth` + Login/Register sin Alert, navegación por rol, validaciones inline
- **Fase 3**: Modelos TypeScript con PKs reales (`id_producto`, `id_insumo`, `id_pedido`...), `fabril.ts` tipado, `keyExtractor` correctos
- **Fase 4**: Aromas ALOE-VERA/CEREZA + `seed_aromas` + `sync_r2` + imágenes referenciales

### Auditoría — Seguridad (15 hallazgos S-01..S-15)
- 2 CRÍTICOS: S-01 (escalada PUT /me), S-02 (registro como fabril)
- 3 ALTOS: S-03 (FormulaProducto sin permisos), S-04 (bloqueados loguean), S-05 (sin throttling)
- 4 MEDIOS, 3 BAJOS

### Auditoría — Frontend UX/UI (~40% cumplimiento)
- Catálogo/Checkout/Historial placeholders
- 7 problemas críticos en capa de servicios (BASE_URL hardcodeada, refresh guarda undefined, login sin usuario, register contrato roto, assetBundlePatterns 218MB, eas.projectId falso, assets sin imports)

---

## [0.6.0] - 2026-11-30 — Estructura inicial monorepo

- Backend Django 5 apps (core, inventario, compras, produccion, ventas)
- Frontend Expo SDK 56 + navegación propia
- PostgreSQL local + migraciones base

---

## 17. Comandos de Desarrollo

### 17.1 Backend

```bash
# Levantar BD local (Docker)
cd /home/josephpuero/Proyectos/Web/stefany_erp
docker compose up -d postgres

# Backend
cd backend
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 0.0.0.0:8000

# Tests
.venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test

# Seed aromas
.venv/bin/python manage.py seed_aromas --dry-run
.venv/bin/python manage.py seed_aromas

# Sync R2
.venv/bin/python manage.py sync_r2 --dry-run --grupo esencia
.venv/bin/python manage.py sync_r2 --grupo esencia

# Regenerar radiografía SQL
docker exec stefany-postgres pg_dump -U tiendasoap --schema-only TiendaSoap \
  > database/Erp_TiendaSoap.sql

# Verificar métricas BD
docker exec stefany-postgres psql -U tiendasoap -d TiendaSoap -c "
SELECT 'CHECK constraints' t, count(*) FROM pg_constraint WHERE contype='c' AND connamespace='public'::regnamespace
UNION ALL SELECT 'INDEX', count(*) FROM pg_indexes WHERE schemaname='public'
UNION ALL SELECT 'GENERATED cols', count(*) FROM information_schema.columns WHERE table_schema='public' AND is_generated='ALWAYS'
UNION ALL SELECT 'Tablas', count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';
"
```

### 17.2 Frontend

```bash
cd frontend
npm install
npx expo start --web        # Desarrollo web
npx expo start              # Desarrollo nativo (Expo Go)

# Verificaciones
npx tsc --noEmit            # TypeScript strict
npm run lint                # ESLint

# Build producción (static export)
npm run build:web           # Genera frontend/dist/
npx serve dist              # Preview local
```

### 17.3 Git / Deploy

```bash
# Commit convencional
git add -A
git commit -m "docs: consolidar documentación técnica en TECHNICAL-DOCUMENTATION.md"
git push origin main

# Verificar estado remoto
git log --oneline -3
git remote -v
```

---

## 18. Referencias Rápidas

| Qué buscar | Dónde está en este doc |
|------------|------------------------|
| Arquitectura general | Sección 1 |
| Estructura monorepo | Sección 2 |
| Apps Django y modelos | Sección 3 |
| Frontend Expo | Sección 4 |
| Auth JWT / Permisos | Sección 5 |
| Esquema BD completo | Sección 6 |
| Imágenes R2 | Sección 7 |
| Endpoints API | Sección 8 |
| Despliegue Render/Neon/Vercel | Sección 9 |
| Seguridad (S-01..S-15) | Sección 10 |
| Testing (29 tests) | Sección 11 |
| Pasarela Pagos C# | Sección 12 |
| Roadmap / Próximos pasos | Sección 13 |
| Frontend Bloque 1 | Sección 14 |
| ADRs | Sección 15 |
| Changelog completo | Sección 16 |
| Comandos dev | Sección 17 |

---

## 19. Changelog Extendido — FASE 1.5 / 2 / 3 (2026-12-13)

### [0.8.0] - 2026-12-13 — Monorepo Consolidado + Dos Frontends Ejecutables

#### Añadido — FASE 1.5: Workspaces npm + Shared Package Limpio
- **Monorepo con npm workspaces** (`package.json` raíz): `packages/*`, `frontend-cliente`, `frontend-fabril`
  - Un solo `node_modules`, un solo `package-lock.json`, React 19.2.3 deduplicado
  - `npm run build:shared` → `tsc + tsc-alias -f` genera `packages/shared/dist/` sin alias `@/`
- **Shared package `@stefany/shared` v1.0.0** publicado localmente via workspaces
  - `api/client.ts`: Axios Facade + interceptors JWT + `EXPO_PUBLIC_API_URL` support
  - `layout/Screen.tsx`: Variantes `content`(1100), `form`(520), `dashboard`(1400), `full`, `modal`
  - `layout/Container.tsx`: Responsive max-width + padding por breakpoint (mobile/tablet/desktop)
  - `theme/colors.ts`: Paleta crema/verde/miel/cítrico/floral/café + insignia dorada (fuente: `gemini-code-5.xml`)
  - `theme/typography.ts`: `Manuscrita` (títulos tarjeta) + `System` (UI), escala 12-28px
  - `theme/ThemeProvider.tsx`: Context + `useTema()` hook
  - `navigation/`: `ContextoNavegacion`, `useNavegacion`, `useAuth`, `useIsFabril`
  - `features/auth/`: AuthContext + API + tipos (compartido entre apps)
  - `features/fabril/`: 6 pantallas admin + API (`DashboardScreen`, `InventoryScreen`, `PurchasesScreen`, `ProductionScreen`, `SalesScreen`, `UsersScreen`)
  - `features/profile/`: ProfileScreen + API
  - `types/`: Barrel export único (`usuario`, `producto`, `pedido`, `inventario`, `paginacion`)
- **Eliminado código muerto**: `packages/shared/models/` (→ `types/`), `packages/shared/hooks/` (vacío)
- **Versiones pinneadas Expo 57**: `react 19.2.3`, `react-native 0.86.3`, `@react-native-async-storage/async-storage 2.2.0`, `@types/react ~19.2.4`
- **TypeScript strict 0 errores** en las 3 workspaces (`tsc --noEmit`)

#### Añadido — FASE 2: `frontend-cliente` (App Comercial) Operativa
- **Entry point real**: `frontend-cliente/index.ts` → `./src/App` (borrado `App.tsx` plantilla)
- **Splash fix**: `app.json` usa `src/assets/marca/logo.png` (existe, 5938×4496)
- **Pantallas completas (12)**:
  - `auth/`: LoginScreen, RegisterScreen, AuthContext
  - `catalog/`: HomeScreen, CatalogScreen, ProductDetailScreen, CarouselAromas
  - `cart/`: CartScreen (Zustand persist), CheckoutScreen, ConfirmationScreen
  - `orders/`: PaymentScreen, DeliveryScreen, HistoryScreen
  - `profile/`: ProfileScreen
- **Export web verificado**: `expo export --platform web` → **1.1 MB bundle** con contenido real ("Tienda Jabones", "Inicia sesión", "Catálogo", "Carrito", "Checkout", "Historial"), **0 plantilla**

#### Añadido — FASE 3: `frontend-fabril` (App Admin) Operativa
- **Entry point creado**: `frontend-fabril/index.ts` → `./src/App`
- **Configuración completa**: `app.json` en raíz, `package.json` con deps Expo idénticas a cliente
- **Limpieza de duplicados**: Eliminados `src/features/fabril/` (6 pantallas), `dashboard/`, `inventory/`, `production/`, `purchases/`, `sales/`, `users/` locales — **usan `@stefany/shared/features/fabril/`**
- **Navegación limpia**: `AppRoutes.tsx` sin imports muertos (`ProveedorNavegacion`, `ES_RAIZ_FABRIL`)
- **Features locales mínimas**: `auth/`, `profile/`, `api/fabril.api.ts`, `types.ts`
- **Export web verificado**: `expo export --platform web` → **1.1 MB bundle** (2 chunks) con "Dashboard", "Inventario", "Compras", "Producción", "Ventas", "Usuarios", **0 plantilla**

#### Corregido — Arquitectura Frontend
- **Shared features fabril = fuente única**: Ambas apps consumen las 6 pantallas admin desde `@stefany/shared` (Single Source of Truth)
- **Login/Register/BarraTabs por app**: No en shared (distinta UX comercial vs admin, mismos tokens visuales)
- **`fabril.api.ts` tipado**: Usa barrel `@/types` → `MateriaPrima`, `StockMateriaPrima`, `OrdenProduccion`, `Venta`

#### Corregido — Docker/Compose (Estado Actual)
- Backend + PostgreSQL 16 corriendo en Docker (`docker compose up -d postgres backend`)
  - Postgres: `5433:5432`, healthcheck `pg_isready` → **healthy**
  - Backend: `8000:8000`, bind mount `./backend:/app` (hot reload), `runserver` dev
  - pgAdmin: **corriendo en `:5050` (marcado para eliminación)**

#### Seguridad — Hallazgos Pendientes (S-10, S-11, S-12, S-13)
| ID | Hallazgo | Severidad | Remediación |
|----|----------|-----------|-------------|
| **S-10** | Contraseña en `AGENTS.md` trackeado + pusheado a GitLab/GitHub | 🔴 **CRÍTICA** | Rotar credencial en BD + limpiar archivo |
| S-11 | Tokens en AsyncStorage (web) vs SecureStore (nativo) | 🟡 Media | `expo-secure-store` en nativo; evaluar cookie HttpOnly |
| S-12 | `EXPO_PUBLIC_API_URL` no definida (default `localhost:8000`) | 🟡 Media | `.env.production` por app + inyección CI |
| S-13 | pgAdmin `admin123` expuesto en `:5050` | 🟡 Media | Eliminar servicio + `docker volume rm stefany-pgadmin-data` |

---

## 20. Estado Actual del Proyecto (Snapshot 2026-12-13)

### ✅ Completado y Verificado
| Componente | Estado | Verificación |
|------------|--------|--------------|
| Backend Django 6.0.8 | ✅ Corriendo en Docker | `curl /admin/` → 302, 29/29 tests OK |
| PostgreSQL 16 | ✅ Healthy en Docker | `pg_isready` via healthcheck |
| Shared Package | ✅ Build limpio | `npm run build:shared` → `dist/` 37 módulos |
| Frontend Cliente | ✅ Export web real | 1.1 MB bundle, 12 pantallas, strings verificados |
| Frontend Fabril | ✅ Export web real | 1.1 MB bundle, 9 pantallas (3 locales + 6 shared) |
| TypeScript Strict | ✅ 0 errores | 3 workspaces `tsc --noEmit` |
| npm Workspaces | ✅ Funcionando | `@stefany/shared` resuelto por symlink |

### ⚠️ En Progreso / Pendiente Inmediato
| Tarea | Bloqueante | Acción |
|-------|------------|--------|
| Rotar contraseña `AGENTS.md` | **CRÍTICA** | Cambiar en BD + limpiar archivo |
| `.dockerignore` backend | Imagen 137 MB | Crear archivo |
| Eliminar pgAdmin | Superficie ataque | Editar compose + `docker volume rm` |
| Commit + push | 42 cambios | `git add -A && git commit` |
| Deploy config (Vercel/Render) | Sin deploy | `.env.production`, `vercel.json`, CI |

### ❌ No Iniciado
- CI/CD (GitLab/GitHub Actions: `typecheck` + `expo export`)
- Backend producción (gunicorn, whitenoise, `STATIC_ROOT`, healthcheck)
- Optimización assets (213 MB sliders duplicados → WebP/R2)
- Separación paleta fabril (`coloresFabril` vs `coloresCliente`)
- Limpieza `frontend/` legacy

---

## 21. Comandos de Desarrollo Actualizados (2026-12-13)

### 21.1 Monorepo Completo

```bash
# Raíz del proyecto
cd /home/josephpuero/Proyectos/Web/stefany_erp

# Build shared package (siempre primero)
npm run build:shared

# TypeCheck todo el monorepo
cd packages/shared && npx tsc --noEmit
cd ../../frontend-cliente && npx tsc --noEmit
cd ../frontend-fabril && npx tsc --noEmit

# Verificar dependencias Expo
cd frontend-cliente && npx expo install --check
cd ../frontend-fabril && npx expo install --check
```

### 21.2 Backend (Docker)

```bash
# Levantar solo BD + Backend (sin pgAdmin)
docker compose up -d postgres backend

# Ver estado
docker compose ps
# postgres → Up ... (healthy)  ← OBLIGATORIO
# backend  → Up ...

# Ver logs backend
docker compose logs -f backend

# Migraciones (dentro del contenedor)
docker compose exec backend python manage.py migrate

# Shell Django
docker compose exec backend python manage.py shell
```

### 21.3 Frontend (Desarrollo Local — Sin Docker)

```bash
# Terminal 1: Backend (Docker) ya corriendo en :8000

# Terminal 2: Cliente web en :8082
cd frontend-cliente && npx expo start --web --port 8082

# Terminal 3: Fabril web en :8083
cd frontend-fabril && npx expo start --web --port 8083

# Verificar ambos responden
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8082  # → 200
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8083  # → 200
```

### 21.4 Export Producción (Static Web)

```bash
# Cliente
cd frontend-cliente && npx expo export --platform web --output-dir dist
# → frontend-cliente/dist/ (servir con Vercel/Netlify/CDN)

# Fabril
cd frontend-fabril && npx expo export --platform web --output-dir dist
# → frontend-fabril/dist/
```

### 21.5 Git / Deploy

```bash
# Commit convencional (estado actual)
git add -A
git commit -m "feat: FASE 1.5+2+3 - Monorepo workspaces + 2 frontends ejecutables
- Shared: npm workspaces, tsc-alias, types barrel, models/hooks removidos
- Cliente: entry real, splash fix, 12 pantallas, export 1.1MB real
- Fabril: entry creado, duplicados removidos, 9 pantallas, export 1.1MB real
- TypeCheck 0 errores en 3 workspaces, expo-doctor 20/21"

# Push a ambos remotos
git push origin main
git push github main
```

---

## 22. URLs de Acceso — Desarrollo Local (Firefox / Navegador)

### 22.1 Stack Completo (3 Terminales)

| Terminal | Comando | Puerto | Servicio | Verificación |
|----------|---------|--------|----------|--------------|
| 1 | `docker compose up -d postgres backend` | 5433 / 8000 | PostgreSQL + Django | `docker compose ps` → healthy/up |
| 2 | `cd frontend-cliente && npx expo start --web --port 8082` | 8082 | Cliente (comercial) | `curl localhost:8082` → 200 |
| 3 | `cd frontend-fabril && npx expo start --web --port 8083` | 8083 | Fabril (admin) | `curl localhost:8083` → 200 |

### 22.2 URLs Finales por Servicio

| Servicio | URL | Descripción | Auth Requerida |
|----------|-----|-------------|----------------|
| **Django Admin** | http://localhost:8000/admin/ | Panel administración Django | Superuser |
| **API Auth Login** | http://localhost:8000/api/auth/login/ | JWT login (access + refresh) | Público (credenciales) |
| **API Auth Register** | http://localhost:8000/api/auth/register/ | Registro cliente (tipo forzado) | Público |
| **API Auth Me** | http://localhost:8000/api/auth/me/ | Perfil usuario autenticado | Bearer token |
| **API Auth Refresh** | http://localhost:8000/api/auth/token/refresh/ | Renovar access token | Refresh token |
| **API Auth Logout** | http://localhost:8000/api/auth/logout/ | Blacklist refresh token | Bearer + refresh |
| **Frontend Cliente** | http://localhost:8082 | Tienda Jabones (catálogo, carrito, checkout) | Registro cliente |
| **Frontend Fabril** | http://localhost:8083 | Dashboard, Inventario, Compras, Producción, Ventas, Usuarios | Fabril login |
| **API Catálogo Público** | http://localhost:8000/api/produccion/productos-terminados/catalogo/ | Productos paginados + aromas | Sin auth |
| **API Aromas** | http://localhost:8000/api/produccion/aromas/ | 25 aromas con descripción | Sin auth |
| **API Colores** | http://localhost:8000/api/produccion/colores/ | Colores disponibles | Sin auth |
| **API Presentaciones** | http://localhost:8000/api/produccion/presentaciones/ | Presentaciones disponibles | Sin auth |
| **API Storage R2** | http://localhost:8000/api/storage/imagenes/?grupo=esencia | Imágenes WebP por grupo | Sin auth |

### 22.3 Credenciales de Prueba (Firefox)

#### Usuario Fabril (Admin)
```bash
# Corregir rol + contrasena (idempotente):
docker compose exec -e FABRIL_PASSWORD='Fabril2026!Segura' backend \
  python manage.py crear_fabril

# Login API (probar en Firefox Network tab):
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"correo":"fabril@tiendasoap.com","password":"Fabril2026!Segura"}'
# Response: {access, refresh, usuario: {id_usuario, nombre, apellido, correo, tipo: "fabril", ...}}
# Nota: UsuarioSerializer NO devuelve is_staff (core/serializers.py, campos declarados).
```

#### Superuser Django Admin (Opcional)
```bash
docker compose exec backend python manage.py createsuperuser
# Email: admin@tiendasoap.com
# Password: Admin2026!Segura
# Acceso: http://localhost:8000/admin/
```

#### Cliente Comercial (Registro en UI)
- Ir a http://localhost:8082 → "Inicia sesión" → "Registrarse"
- Crea usuario con `tipo=cliente` automáticamente
- Acceso a catálogo, carrito, checkout, historial

### 22.4 Flujo de Prueba en Firefox (6 Pestañas Recomendadas)

| # | Pestaña Firefox | URL | Qué Verificar (Checklist) |
|---|-----------------|-----|---------------------------|
| 1 | **Cliente Home** | http://localhost:8082 | ✅ "Tienda Jabones" ✅ Hero + subtítulo ✅ Carrusel aromas (auto-play 5s) ✅ "Ver catálogo completo" navega |
| 2 | **Cliente Catálogo** | http://localhost:8082/catalogo | ✅ Grid 2 cols ✅ Imagen + nombre + tipo + peso + precio ✅ Click → Detalle producto |
| 3 | **Cliente Detalle** | http://localhost:8082/producto/:id | ✅ Imagen principal ✅ Aromas selector ✅ Precio ✅ "Agregar al carrito" |
| 4 | **Fabril Dashboard** | http://localhost:8083 | ✅ KPIs (Materias, Compras, Órdenes, Ventas) ✅ 6 tarjetas navegación ✅ Header "Hola, Administrador" |
| 5 | **Fabril Inventario** | http://localhost:8083/inventario | ✅ Lista materias primas ✅ Stock actual ✅ Estado (bajo/normal/alto) |
| 6 | **Django Admin** | http://localhost:8000/admin/ | ✅ Login superuser ✅ Usuarios / Productos / Pedidos / Envíos ✅ Filtros/búsqueda |

### 22.5 Comandos de Verificación Rápida (Terminal)

```bash
# 1. Stack Docker vivo
docker compose ps
# postgres → Up (healthy) 5433
# backend  → Up 8000

# 2. API responde
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8000/admin/  # → 302
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8000/api/produccion/productos-terminados/catalogo/  # → 200

# 3. Frontends responden
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8082  # → 200
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8083  # → 200

# 4. Login Fabril → Token
curl -s -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"correo":"fabril@tiendasoap.com","password":"Fabril2026!Segura"}' | jq .access
# → eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 5. Usar token en endpoints protegidos
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login/ -H "Content-Type: application/json" -d '{"correo":"fabril@tiendasoap.com","password":"Fabril2026!Segura"}' | jq -r .access)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/auth/me/ | jq .
```

### 22.6 Notas Operativas Importantes

| Tema | Detalle |
|------|---------|
| **`EXPO_PUBLIC_API_URL`** | NO requerida en local — `packages/shared/api/client.ts:28` default `http://localhost:8000` |
| **CORS** | Abierto en dev — `DEBUG=True` → `CORS_ALLOW_ALL_ORIGINS=True` (`settings.py:146`) |
| **Error `chrome-sandbox`** | Consola Expo: `FATAL: The SUID sandbox helper binary...` — **No bloquea**; es React Native DevTools (Chrome) |
| **pgAdmin** | Eliminado — Puerto 5050 libre, volumen `stefany-pgadmin-data` borrado |
| **Contraseña fabril** | Placeholder en `AGENTS.md`: `[ROTADA - cambiar en BD y actualizar aquí]` — **Ejecutar rotación arriba** |
| **Assets 213 MB** | `src/assets/sliders/` duplicados en ambas apps — Pendiente optimizar a WebP/R2 |

---

## 23. Pantallas de frontend-fabril (Registro Técnico 2026-12-14)

### 23.1 Ya Implementadas (9)

| Pantalla | Archivo | Endpoint Backend | Navegación (`NombrePantalla`) |
|----------|---------|------------------|-------------------------------|
| Login | `src/features/auth/screens/LoginScreen.tsx` | `POST /api/auth/login/` | `login` |
| Register | `src/features/auth/screens/RegisterScreen.tsx` | `POST /api/auth/register/` | `register` |
| Dashboard | `src/features/dashboard/screens/DashboardScreen.tsx` | `GET /api/inventario/materias-primas/`, `compras`, `produccion`, `ventas` | `dashboard` |
| Inventario | `src/features/inventario/screens/InventoryScreen.tsx` | `GET /api/inventario/materias-primas/`, `stock-materias-primas/` | `inventario` |
| Compras | `src/features/compras/screens/PurchasesScreen.tsx` | `GET /api/compras/compras/` | `compras` |
| Producción | `src/features/produccion/screens/ProductionScreen.tsx` | `GET /api/produccion/ordenes-produccion/`, `productos-terminados/` | `produccion` |
| Ventas | `src/features/ventas/screens/SalesScreen.tsx` | `GET /api/ventas/ventas/` | `ventas` |
| Usuarios | `src/features/usuarios/screens/UsersScreen.tsx` | `GET /api/usuarios/` | `usuarios` |
| Perfil | `src/features/profile/screens/ProfileScreen.tsx` | `GET/PATCH /api/auth/me/` | `perfil` |

### 23.2 Pendientes por Implementar (~26)

| Módulo | Pantallas | Endpoints Backend | `NombrePantalla` a añadir |
|--------|-----------|-------------------|---------------------------|
| **Maestros** | Categorías (lista + form), Aromas (lista + form), Presentaciones (lista + form), Colores (lista + form) | `inventario/categorias/`, `produccion/aromas/`, `produccion/presentaciones/`, `produccion/colores/` | `categorias`, `categoriaForm`, `aromas`, `aromaForm`, `presentaciones`, `presentacionForm`, `colores`, `colorForm` |
| **Inventario** | MateriaPrimaForm (crear/editar), Stock/lotes, Movimientos, Mermas | `inventario/materias-primas/`, `stock-materias-primas/`, `movimientos-stock/`, `mermas-stock/` | `materiaPrimaForm`, `stock`, `movimientos`, `mermasStock` |
| **Compras** | ProveedorForm (crear/editar), RegistrarCompra (form principal), DetalleCompra | `compras/proveedores/`, `compras/sp/registrar-compra/`, `compras/detalles-compra/` | `proveedorForm`, `registrarCompra`, `detalleCompra` |
| **Producción** | ProductoTerminadoForm (con imagen), Fórmula, RegistrarProducción, DetalleOrden, MermasProducción, Seguimiento | `produccion/productos-terminados/`, `produccion/formula-producto/`, `produccion/sp/registrar-produccion/`, `produccion/detalles-fase-produccion/`, `produccion/mermas-produccion/`, `produccion/seguimientos-produccion/` | `productoForm`, `formula`, `registrarProduccion`, `detalleOrden`, `mermasProduccion`, `seguimiento` |
| **Ventas / POS** | **Login POS** (SVG `Pos-wireframe-Login.svg`), Pedidos (cambiar estado), DetallePedido, POS, POSCheckout, Recibo, Pagos (validar), Envíos | `ventas/pedidos/`, `ventas/detalles-venta/`, `ventas/ventas/`, `ventas/pagos/`, `ventas/envios/` | `loginPos`, `pedidos`, `detallePedido`, `pos`, `posCheckout`, `recibo`, `pagos`, `envios` |
| **Usuarios** | UsuarioForm (crear/editar), Lista clientes | `usuarios/` | `usuarioForm`, `clientes` |

### 23.3 Wireframes de Referencia (Fuente de Diseño)

| Tipo | Ubicación | Pantallas |
|------|-----------|-----------|
| **Fabril Móvil** | `RecursosTecnicos/.../tienda-Fabril/xml-RN/*.svg` | dashboard, inventario, ordenes, producto_terminado, formula, compras, proveedores, login |
| **Fabril Desktop** | `RecursosTecnicos/.../tienda-Fabril/xml-designer/*.svg` | dashboard, inventario, proveedores, producto_terminado, compras, ordenes, formula |
| **POS** | `RecursosTecnicos/.../tienda-Pos/*.svg` | Login, Productos, Checkout, FormUsuario, Historial, Opcion2-Presentacion, FormProducto, Recibo, DetallePedido, Envios, Usuarios |

---

## 24. Estado Final Sincronizado (Bitácora ↔ Documento Técnico)

| Documento | Sección Actualizada | Fecha |
|-----------|---------------------|-------|
| `docs/BITACORA.md` | Entrada 2026-12-13 (FASE 1.5/2/3 + Servicios + URLs Firefox) + **§ Pantallas fabril** | 2026-12-14 |
| `docs/TECHNICAL-DOCUMENTATION.md` | Secciones 22 (URLs) + **23 (Pantallas fabril)** + 24 (Sync) + Changelog [0.8.0] | 2026-12-14 |

**Ambos documentos ahora reflejan el mismo estado:** Monorepo consolidado, 2 frontends operativos, stack Docker healthy, URLs de acceso documentadas para Firefox, credenciales de prueba listas, **registro completo de pantallas frontend-fabril con endpoints y wireframes**.

---

**Última actualización:** 2026-12-13 — FASE 1.5/2/3 completadas, commit `59d699b` pushado a GitLab/GitHub, servicios levantados y verificados, URLs Firefox documentadas, bitácora y documento técnico sincronizados. Pendiente: rotar contraseña real en BD + deploy config + CI/CD.