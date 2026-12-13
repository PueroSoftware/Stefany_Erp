# 🧼 ERP TiendaSoap (Stefany ERP)

> **Sistema Integral ERP** para Control de Producción Artesanal de Jabones + E-Commerce Full-Stack  
> **Versión:** 1.0.0 | **Estado:** Backend listo producción • **Fase 2 Frontend Comercial COMPLETA** • Docs unificadas

---

## 📋 Descripción General

**ERP TiendaSoap** conecta la administración industrial en planta (materias primas, fórmulas, producción, compras) con la venta directa al cliente final (catálogo, carrito, checkout, pagos).

### Módulos Principales
| Módulo | Descripción | Estado |
|--------|-------------|--------|
| **Producción & Recetas** | Materias primas, fórmulas, órdenes, lotes, mermas | ✅ Backend completo |
| **Inventario** | Stock tiempo real, trazabilidad, alertas mínimo | ✅ Backend completo |
| **Compras** | Proveedores, facturas, recepción, stock entrada | ✅ Backend completo |
| **E-Commerce (Fase 2)** | Catálogo, carrito, checkout, pagos, envíos, historial | ✅ **Frontend completo (Fase 2)** |

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| **Backend** | Python / Django | 3.12 / 6.0.8 |
| **API REST** | Django REST Framework | 3.17 |
| **Auth** | SimpleJWT | 5.5 |
| **Base de Datos** | PostgreSQL | 15+ (Neon) |
| **Frontend** | Expo / React Native | SDK 57 / 0.81 |
| **Lenguaje** | TypeScript | 5.3 (strict) |
| **Estado** | Zustand + React Query | 5.x / 5.x |
| **HTTP** | Axios | 1.7 |
| **Imágenes** | Cloudflare R2 | — |
| **Despliegue** | Render + Vercel + Neon | — |

---

## 📁 Estructura del Monorepo

```text
stefany_erp/
├── backend/                    # Django 6.0.8
│   ├── config/                 # settings, urls, wsgi/asgi
│   ├── core/                   # auth (JWT), usuarios, ObjectStorage (R2)
│   ├── inventario/             # materias primas, stock, movimientos
│   ├── compras/                # proveedores, compras, detalles
│   ├── produccion/             # productos, fórmulas, órdenes, catálogos
│   ├── ventas/                 # pedidos, carrito, ventas, pagos, envíos
│   ├── database/               # Erp_TiendaSoap.sql (dump histórico)
│   ├── tests_api.py            # 29 tests integración (auth + storage + ventas)
│   └── manage.py
├── frontend/                   # Expo SDK 57 + React 19 + TS
│   ├── src/
│   │   ├── pantallas/          # 25 pantallas (15 cliente + 10 fabril) — **Fase 2 completa**
│   │   ├── navegacion/         # ContextoNavegacion + AppRoutes + BarraTabs
│   │   ├── servicio/           # api.ts, auth.ts, fabril.ts, pagos.ts
│   │   ├── contexto/           # ContextoAuth + CarritoStore (Zustand + AsyncStorage)
│   │   ├── tema/               # colores, tipografia, ThemeProvider
│   │   ├── componentes/        # Header, Card, Button, Input, Chips, imagenProducto
│   │   ├── models/             # usuario.ts, paginacion.ts, producto.ts, pedido.ts, inventario.ts
│   │   └── hooks/              # useAuth
│   ├── assets/                 # imágenes, fuentes (p_100gr.png, p_75gr.png, p_animalitos.png, p_huellitas.png, p_piecitos.png)
│   ├── app.json, package.json, tsconfig.json
├── docs/                       # 📚 Documentación unificada
│   ├── README.md               # Este índice
│   ├── CHANGELOG.md            # Historial versiones
│   ├── 01-ARCHITECTURE.md      # Arquitectura, apps, flujos
│   ├── 02-DATA-MODEL.md        # ERD, 24 tablas, ENUMs
│   ├── 03-API.md               # Endpoints, contratos, ejemplos
│   ├── 04-DEPLOYMENT.md        # Render + Neon + Vercel + Docker
│   ├── 05-SECURITY.md          # 15 hallazgos OWASP + remediación
│   ├── 06-TESTING.md           # Pirámide, pytest, RTL, Playwright
│   ├── 07-PAYMENTS.md          # Pasarela Django ↔ C# (MercadoPago)
│   ├── 08-ROADMAP.md           # Backlog P-01..P-21, S-01..S-15
│   ├── adr/                    # Decision Records (0001..0003)
│   └── bitacora/               # Registro cronológico 2025-11 → 2026-12
├── .env.example                # Plantilla backend
├── .env.example.frontend       # Plantilla frontend
├── .gitignore
└── README.md                   # Este archivo
```

---

## 🚀 Inicio Rápido

### Prerrequisitos
- Python 3.12+, Node 20+, PostgreSQL 15+ (o Neon account)
- Docker (opcional, para deploy)

### 1. Clonar y configurar
```bash
git clone https://gitlab.com/PueroSoftware/stefany_erp.git
cd stefany_erp

# Variables de entorno
cp .env.example backend/.env          # Editar con credenciales reales
cp .env.example.frontend frontend/.env
```

### 2. Backend (Django)
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
# API en http://localhost:8000/api/
# Health check: http://localhost:8000/api/health/
```

### 3. Frontend (Expo)
```bash
cd frontend
npm install
# Desarrollo web
npx expo start --web
# Desarrollo móvil
npx expo start --android  # o --ios
```

---

## 📚 Documentación

| Documento | Descripción |
|-----------|-------------|
| [docs/01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md) | Arquitectura monorepo, apps Django, flujos HTTP, ADRs |
| [docs/02-DATA-MODEL.md](docs/02-DATA-MODEL.md) | ERD Mermaid, diccionario 24 tablas, 23 ENUMs, relaciones |
| [docs/03-API.md](docs/03-API.md) | Endpoints completos, auth, paginación, errores, webhooks |
| [docs/04-DEPLOYMENT.md](docs/04-DEPLOYMENT.md) | Render (Django) + Neon (Postgres) + Vercel (Expo Web) + Docker |
| [docs/05-SECURITY.md](docs/05-SECURITY.md) | 15 hallazgos S-01..S-15 con OWASP + remediación paso a paso |
| [docs/06-TESTING.md](docs/06-TESTING.md) | Pirámide testing, pytest, RTL, Playwright, Detox, CI |
| [docs/07-PAYMENTS.md](docs/07-PAYMENTS.md) | Pasarela Django ↔ C# (MercadoPago), idempotencia, HMAC |
| [docs/08-ROADMAP.md](docs/08-ROADMAP.md) | Backlog priorizado P-01..P-21, S-01..S-15, sprints |
| [docs/adr/](docs/adr/) | ADR-0001 Navegación propia, ADR-0002 Stack Django, ADR-0003 Pagos C# |
| [docs/bitacora/](docs/bitacora/) | Bitácora mensual 2025-11 → 2026-12 |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Keep a Changelog desde 2025-11 |

---

## 🔐 Seguridad — Alertas Críticas

| ID | Severidad | Resumen | Estado |
|----|-----------|---------|--------|
| **S-01** | 🔴 CRÍTICA | Escalada via `PUT /api/auth/me/` (tipo editable) | 🔴 Abierto |
| **S-02** | 🔴 CRÍTICA | Auto-registro como `fabril` | 🔴 Abierto |
| **S-08** | 🔴 CRÍTICA | Credenciales `admin123` en `.md` versionados | 🔴 **Rotar YA** |

> Ver [docs/05-SECURITY.md](docs/05-SECURITY.md) para los 15 hallazgos completos y remediación.

---

## 🗺️ Roadmap Resumido

| Sprint | Foco | Entregables Clave | Estado |
|--------|------|-------------------|--------|
| **0** | Fundamentos críticos | Fixes P-01..P-04, S-01..S-05, rotar credenciales | 🔄 En progreso (S-11 pendiente) |
| **1** | **Fase 2 Frontend Comercial** | Carrito Zustand, Checkout real, Catálogo real, DetalleProducto, Pago, Entrega, Historial, React Query | ✅ **COMPLETADO** (2026-12-10) |
| **2** | Seguridad + Calidad | Cabeceras, throttling, logout+blacklist, componentes compartidos | 🔄 En progreso |
| **3** | **Pasarela Pagos (C#)** | MercadoPago sandbox, HMAC, idempotencia, deploy Render | 📋 Planificado |
| **4** | Deploy + Docs | Render + Neon + Vercel, CI/CD, OpenAPI, runbooks | 📋 Planificado |

> Detalle completo: [docs/08-ROADMAP.md](docs/08-ROADMAP.md)

---

## 🌐 Despliegue Objetivo

| Componente | Plataforma | Estado |
|------------|------------|--------|
| Backend API | Render (Docker + Gunicorn) | 📋 Planificado |
| Base de Datos | Neon Free Tier (PostgreSQL) | 📋 Planificado |
| Frontend Web | Vercel (Static Export) | 📋 Planificado |
| Frontend Móvil | EAS Build → Stores | 🔮 Futuro |
| Pasarela Pagos | Render Free / Oracle Always Free (C#) | 📋 Propuesto |
| Imágenes | Cloudflare R2 | ✅ Funcional |

---

## 🤝 Contribuir

1. Leer [docs/01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md) y [docs/08-ROADMAP.md](docs/08-ROADMAP.md)
2. Cada PR **debe** actualizar `docs/CHANGELOG.md` (sección `[No publicado]`)
3. Decisiones arquitectónicas → nuevo archivo en `docs/adr/`
4. Trabajo diario → entrada en `docs/bitacora/YYYY-MM.md`
5. Commits: `tipo: descripción` (ej. `fix: corregir P-03 refresh token`)

---

## 📄 Licencia

Proyecto privado — Todos los derechos reservados (Pucusoft 2026).

---

## 🔗 Enlaces Útiles

- **Repo GitLab:** https://gitlab.com/PueroSoftware/stefany_erp
- **Docs:** `docs/` (este directorio)
- **Neon Console:** https://console.neon.tech
- **Render Dashboard:** https://dashboard.render.com
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Cloudflare R2:** https://dash.cloudflare.com

---

> **Última actualización:** 2026-12-10 | **Versión docs:** 1.0.0 | **Fase 2 Frontend Comercial: COMPLETADA**