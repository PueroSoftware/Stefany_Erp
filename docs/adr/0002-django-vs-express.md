# ADR-0002: Stack Django + PostgreSQL (no Express + MariaDB)

- **Fecha:** 2026-09-21
- **Estado:** Aceptado
- **Autor:** José Puero

## Contexto

El proyecto comenzó como ERP para fabricación de jabones artesanales con e-commerce. Requisitos:
- Modelo de datos relacional complejo (24 tablas, ENUMs, FKs, triggers)
- Transacciones ACID (stock, compras, producción, ventas)
- Admin panel para usuarios fabriles (Django Admin nativo)
- Autenticación JWT con roles (cliente / fabril)
- Catálogo público de imágenes (Cloudflare R2)
- Equipo pequeño (1-2 devs), mantenimiento a largo plazo

Documentación existente contradictoria:
- `AGENTS.md` → **Django + PostgreSQL**
- `frontend/FULLSTACK AI AGENT RULES.md` → **Express + TypeScript + MariaDB**
- `frontend/docs/ENV-setup-Windows.md` → **PNPM + repos separados (backend/frontend)**

## Decisión

**Stack backend: Django 6.0.8 + Django REST Framework 3.17 + PostgreSQL**

Stack frontend: Expo SDK 57 + React Native 0.81 + TypeScript (monorepo)

Arquitectura:
```
stefany_erp/
├── backend/          # Django (API REST + Admin)
│   ├── config/       # settings, urls, wsgi
│   ├── core/         # auth, usuarios, R2
│   ├── inventario/   # materias primas, stock
│   ├── compras/      # proveedores, compras
│   ├── produccion/   # formulas, ordenes, productos
│   └── ventas/       # pedidos, carrito, pagos, envios
├── frontend/         # Expo (RN + Web)
└── docs/             # documentación unificada
```

## Consecuencias

### Positivas
- **ORM maduro:** migraciones, `select_related`/`prefetch_related`, `select_for_update`, transacciones atómicas
- **Admin gratis:** `django.contrib.admin` para CRUD fabril sin código extra
- **Auth robusta:** `AbstractBaseUser` + `PermissionsMixin` + `simplejwt` listo
- **PostgreSQL real:** ENUMs nativos, constraints, triggers, JSONB, partitioning futuro
- **Ecosistema:** `django-filter`, `drf-spectacular`, `django-cors-headers`, `dj-database-url`
- **Monorepo:** compartición de tipos (`.d.ts` generados desde serializers), un solo `git clone`, CI único

### Negativas
- **Python en backend, JS en frontend:** dos lenguajes, dos toolchains
- **Django Admin** no es SPA (recargas completas) — pero es solo para fabriles internos
- **Deploy:** necesita Gunicorn + Whitenoise + PostgreSQL gestionado (Neon/Render)
- **Async limitado:** DRF vistas síncronas (ASGI + channels para WebSockets futuro)

### Riesgos mitigados
- **Tipado compartido:** generar `openapi.yaml` con `drf-spectacular` → `openapi-typescript` → `frontend/src/api/types.ts`
- **Monorepo no acopla:** backend y frontend solo comparten `docs/` y `.env.example`; cada uno tiene su `package.json` / `requirements.txt`
- **Migración futura:** si el frontend crece mucho, separar repos sin perder historial (`git subtree`)

## Alternativas rechazadas

| Opción | Por qué no |
|--------|------------|
| **Express + TypeScript + MariaDB** | Sin ORM maduro (Prisma/TypeORM añaden complejidad); sin admin panel; MariaDB < PostgreSQL en ENUMs, JSONB, constraints; equipo conoce Django |
| **NestJS** | Curva de aprendizaje alta para 1 dev; overkill para CRUD + auth |
| **FastAPI** | Bueno para APIs puras, pero sin admin panel; madurez menor que Django en ecosistema ERP |
| **Repos separados** | Duplicación de tipos, CI doble, `git submodule` molesto; monorepo estándar en Expo + Django (ej. `django-react-template`) |

## Referencias
- `AGENTS.md` (regla de oro: Django + React)
- `backend/config/settings.py`
- `backend/requirements.txt`
- `backend/database/Erp_TiendaSoap.sql` (24 tablas, 23 ENUMs, 1 trigger)
- `frontend/FULLSTACK AI AGENT RULES.md` → **DEPRECADO** (contradice esta decisión)
- `frontend/docs/ENV-setup-Windows.md` → **DEPRECADO** (habla de Express/PNPM)