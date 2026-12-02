# Documentación Técnica — ERP TiendaSoap (Stefany ERP)

> **Última actualización:** 2026-12-01  
> **Versión del proyecto:** 0.8.0 (backend funcional, frontend en desarrollo)  
> **Stack:** Django 6.0.8 + DRF 3.17 + PostgreSQL + Expo SDK 57 + React Native 0.81 + TypeScript

---

## 📁 Índice de la documentación

| Archivo | Descripción | Estado |
|---------|-------------|--------|
| [CHANGELOG.md](CHANGELOG.md) | Historial de versiones (Keep a Changelog) | ✅ Actualizado |
| [01-ARCHITECTURE.md](01-ARCHITECTURE.md) | Arquitectura del monorepo, apps, flujo HTTP | ✅ |
| [02-DATA-MODEL.md](02-DATA-MODEL.md) | Modelo de datos (ERD + diccionario de 24 tablas) | ✅ |
| [03-API.md](03-API.md) | Endpoints, contratos, permisos, ejemplos | ⚠️ Pendiente OpenAPI |
| [04-DEPLOYMENT.md](04-DEPLOYMENT.md) | Despliegue en Render + Neon + Vercel | ✅ |
| [05-SECURITY.md](05-SECURITY.md) | Hallazgos S-01..S-15, remediación, OWASP | ✅ |
| [06-TESTING.md](06-TESTING.md) | Estrategia y ejecución de tests | ✅ |
| [07-PAYMENTS.md](07-PAYMENTS.md) | Diseño de la pasarela de pago (Django ↔ C#) | ✅ |
| [08-ROADMAP.md](08-ROADMAP.md) | Backlog priorizado P-01..P-21 (ex-Excel) | ✅ |
| [09-FRONTEND-BLOQUE1.md](09-FRONTEND-BLOQUE1.md) | Corrección Frontend Bloque 1 (api, auth, contexto, app.json) | ✅ **Completado 2026-12-01** |
| [adr/](adr/) | Decision Records (ADR-0001..) | ✅ |
| [bitacora/](bitacora/) | Registro cronológico por mes | ✅ |

---

## 🚀 Inicio rápido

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

## 📌 Decisiones clave (ADRs)

| ADR | Título | Estado |
|-----|--------|--------|
| [ADR-0001](adr/0001-navegacion-propia.md) | Navegación propia sin React Navigation | Aceptado |
| [ADR-0002](adr/0002-django-vs-express.md) | Django + PostgreSQL (no Express + MariaDB) | Aceptado |
| [ADR-0003](adr/0003-pasarela-csharp.md) | Pasarela de pago como microservicio C# | Propuesto |

---

## ⚠️ Alertas activas

| ID | Severidad | Descripción | Archivo |
|----|-----------|-------------|---------|
| S-01 | CRÍTICA | Escalada de privilegios vía `PUT /api/auth/me/` | [05-SECURITY.md](05-SECURITY.md#S-01) |
| S-02 | CRÍTICA | Auto-registro como `fabril` | [05-SECURITY.md](05-SECURITY.md#S-02) |
| P-01 | CRÍTICA | Login no devuelve `usuario` | [08-ROADMAP.md](08-ROADMAP.md#P-01) |
| P-02 | CRÍTICA | Register contrato roto | [08-ROADMAP.md](08-ROADMAP.md#P-02) |

---

## 🔗 Enlaces útiles

- **Repo GitLab:** https://gitlab.com/PueroSoftware/stefany_erp
- **Landing pública:** https://tajmeel-stefany.vercel.app
- **Neon Console:** https://console.neon.tech (proyecto `TiendaSoap`)
- **Cloudflare R2:** bucket `tienda-soap-images`

---

## 📝 Cómo contribuir a la documentación

1. Cada PR **debe** actualizar `CHANGELOG.md` (sección `[No publicado]`).
2. Decisiones arquitectónicas → nuevo archivo en `adr/`.
3. Trabajo diario → entrada en `bitacora/YYYY-MM.md`.
4. Bugs/backlog → actualizar `08-ROADMAP.md` (o crear issue en GitLab).
5. Commits: `docs: describir qué cambió` (ej. `docs: actualizar roadmap tras corregir P-03`).