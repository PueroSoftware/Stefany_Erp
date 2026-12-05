# Documentación Técnica — ERP TiendaSoap (Stefany ERP)

> **Última actualización:** 2026-12-05  
> **Versión del proyecto:** 0.9.0 (backend fabril+ventas + BD radiografiada listos para producción, frontend Bloque 1 completado)  
> **Stack:** Django 6.0.8 + DRF 3.17 + PostgreSQL 16 (Docker) + Expo SDK 57 + React Native 0.81 + TypeScript 5.x

---

## 📄 Documento Técnico Único (Fuente de Verdad)

| Documento | Descripción |
|-----------|-------------|
| **[TECHNICAL-DOCUMENTATION.md](TECHNICAL-DOCUMENTATION.md)** | **Documento técnico consolidado completo** — Arquitectura, modelos, API, despliegue, seguridad, testing, pagos, roadmap, frontend, ADRs, changelog, comandos. Reemplaza 10 archivos dispersos. |

> **Regla:** Este es el **único documento técnico** que se mantiene actualizado. Los docs anteriores están archivados en `archive/technical-docs-2026-12-05/`.

---

## 📁 Estructura de `docs/`

```
docs/
├── TECHNICAL-DOCUMENTATION.md     # ← FUENTE ÚNICA TÉCNICA
├── README.md                      # Este índice
├── bitacora/                      # Registro cronológico mensual (NO técnico)
│   ├── 2025-11.md
│   ├── 2026-08.md
│   ├── 2026-09.md
│   ├── 2026-10.md
│   ├── 2026-11.md
│   └── 2026-12.md
├── archive/                       # Histórico (no mantener)
│   ├── technical-docs-2026-12-05/ # 10 docs técnicos anteriores
│   ├── Seguimiento_StefanyERP.xlsx # Excel original (auditoría 2026-10-19)
│   ├── ApuntesDocentes_Back.md
│   ├── MemoriaEngram.md
│   ├── MemoriaEngram_backup.md
│   └── datos_sql.md
├── adr/                           # Decision Records (ADR-0001..0003)
│   ├── 0001-navegacion-propia.md
│   ├── 0002-django-vs-express.md
│   └── 0003-pasarela-csharp.md
└── [api/, deployment/, payments/, security/, testing/] # Directorios legacy (vacíos/referencia)
```

---

## 🚀 Inicio Rápido

```bash
# 1. Clonar
git clone https://gitlab.com/PueroSoftware/stefany_erp.git
cd stefany_erp

# 2. Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env   # editar con tus credenciales
python manage.py migrate
python manage.py runserver 0.0.0.0:8000

# 3. Frontend (otra terminal)
cd frontend
npm install
cp ../.env.example.frontend .env  # editar EXPO_PUBLIC_API_URL
npx expo start --web
```

---

## 📌 Estado Actual del Proyecto (2026-12-05)

| Área | Estado | Detalle |
|------|--------|---------|
| **Backend Auth** | ✅ Producción | JWT rotation + blacklist, login/register/me/logout, throttling, validación cuenta activa |
| **Backend Permisos** | ✅ Producción | `IsFabril`, `IsFabrilOrReadOnly`, `IsOwnerOrFabril` (defensivo) |
| **Backend Ventas** | ✅ Producción | Ciclo completo: Pedido → Carrito → Confirmado (stock -1 atómico) → Venta + DetalleVenta \| Cancelación (stock +1 una vez) → Venta inactiva |
| **Backend Compras** | ✅ Producción | `RegistrarCompraView` transaccional, `Decimal`, `get_or_create` stock |
| **Backend Producción** | ✅ Producción | Órdenes, consumo FIFO insumos, entrada producto terminado, mermas, fases, seguimiento |
| **Base de Datos** | ✅ Radiografiada | 39 tablas, 144 índices, 6 CHECK, 8 GENERATED, 19 migraciones, `pg_dump` radiografía exacta |
| **Infra** | ✅ Reproducible | `docker-compose.yml`, `.env.example`, Neon PostgreSQL, Render, Vercel, GitHub Actions CI |
| **Frontend Bloque 1** | ✅ Completado | app.json, .env, red robusta (api.ts), auth real, modelos tipados, aromas + R2 |
| **Frontend Bloque 2** | 🔴 Pendiente | Catálogo real, Carrito (Zustand), Checkout, Confirmación, Historial, React Query |

---

## 🔗 Enlaces Útiles

- **Repo GitLab:** https://gitlab.com/PueroSoftware/stefany_erp
- **Landing pública:** https://tajmeel-stefany.vercel.app
- **Neon Console:** https://console.neon.tech (proyecto `TiendaSoap`)
- **Cloudflare R2:** bucket `tienda-soap-images`

---

## 📝 Cómo Contribuir a la Documentación

1. **Cambios técnicos** → Editar **solo** `TECHNICAL-DOCUMENTATION.md` + actualizar changelog al final del mismo archivo.
2. **Decisiones arquitectónicas** → Nuevo archivo en `adr/` (ADR-0004, etc.).
3. **Trabajo diario / aprendizaje** → Entrada en `bitacora/YYYY-MM.md` (NO es documento técnico).
4. **Bugs/backlog** → Actualizar sección Roadmap en `TECHNICAL-DOCUMENTATION.md` (o crear issue en GitLab).
5. **Commits:** `docs: describir qué cambió` (ej. `docs: actualizar roadmap tras corregir P-03`).

---

## ⚡ Comandos de Verificación Rápida

```bash
# Tests backend (29/29)
cd backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test

# BD levantada y sincronizada
docker compose up -d postgres
cd backend && .venv/bin/python manage.py migrate
.venv/bin/python manage.py makemigrations --check --dry-run  # → No changes detected

# Radiografía SQL actualizada
docker exec stefany-postgres pg_dump -U tiendasoap --schema-only TiendaSoap > database/Erp_TiendaSoap.sql
grep -c 'CREATE INDEX' database/Erp_TiendaSoap.sql      # → 79
grep -c 'CHECK' database/Erp_TiendaSoap.sql             # → 6
grep -c 'GENERATED ALWAYS AS' database/Erp_TiendaSoap.sql # → 8

# Frontend typecheck + lint
cd frontend && npx tsc --noEmit && npm run lint
```