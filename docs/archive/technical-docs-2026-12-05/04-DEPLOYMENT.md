# Guía de Despliegue — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **Entornos:** Desarrollo (local) → Staging → Producción

---

## 1. Arquitectura de Despliegue

```mermaid
flowchart LR
    subgraph Dev["💻 Desarrollo Local"]
        DL[Django runserver :8000]
        FL[Expo start --web :8081]
        DBL[(PostgreSQL local)]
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

---

## 2. Variables de Entorno

### 2.1 Backend (`.env`)

```bash
# Django
SECRET_KEY=django-insecure-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
DEBUG=False
ALLOWED_HOSTS=stefany-erp.onrender.com,api.tujabones.com,localhost,127.0.0.1
CSRF_TRUSTED_ORIGINS=https://stefany-erp.onrender.com,https://api.tujabones.com

# Base de Datos (Neon)
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/TiendaSoap?sslmode=require
# O desglosado (fallback):
DB_NAME=TiendaSoap
DB_USER=neon_user
DB_PASSWORD=xxxx
DB_HOST=ep-xxx.us-east-1.aws.neon.tech
DB_PORT=5432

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

# Email (opcional)
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=tu@email.com
EMAIL_HOST_PASSWORD=xxxx

# Logging
LOG_LEVEL=INFO
SENTRY_DSN=  # opcional
```

### 2.2 Frontend (`.env`)

```bash
# API URL (detecta plataforma en runtime)
EXPO_PUBLIC_API_URL=https://stefany-erp.onrender.com/api

# O por plataforma (expo-constants):
# EXPO_PUBLIC_API_URL_ANDROID=http://10.0.2.2:8000/api
# EXPO_PUBLIC_API_URL_IOS=http://localhost:8000/api
# EXPO_PUBLIC_API_URL_WEB=https://stefany-erp.onrender.com/api
```

> **Plantillas:** Ver `.env.example` (backend) y `.env.example.frontend` (frontend) en la raíz del repo.

---

## 3. Backend — Render (Docker)

### 3.1 `Dockerfile` (crear en `backend/`)

```dockerfile
# backend/Dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Dependencias del sistema
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc && \
    rm -rf /var/lib/apt/lists/*

# Python deps
COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

# App
COPY . .

# Collect static (whitenoise)
RUN python manage.py collectstatic --noinput --settings=config.settings

# Usuario no-root
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# Puerto
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/api/health/ || exit 1

# Entrypoint
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "60"]
```

### 3.2 `requirements.txt` (añadir)

```txt
# ... existentes ...
gunicorn==23.0.0
whitenoise==6.9.0
dj-database-url==3.1.2  # ya está
psycopg2-binary==2.9.12  # ya está
```

### 3.3 `render.yaml` (en raíz del repo)

```yaml
# render.yaml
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

### 3.4 `settings.py` — Cambios para producción

```python
# backend/config/settings.py (añadir al final)

import dj_database_url

# DATABASE_URL desde Render/Neon
DATABASES = {
    "default": dj_database_url.config(
        default=os.getenv("DATABASE_URL"),
        conn_max_age=600,
        conn_health_checks=True,
        ssl_require=True,
    )
}

# Static files (whitenoise)
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_STORAGE = "whitenoise.storage.CompressedManifestStaticFilesStorage"

# Security headers
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
CSRF_TRUSTED_ORIGINS = os.getenv("CSRF_TRUSTED_ORIGINS", "").split(",")

# CORS
CORS_ALLOWED_ORIGINS = [o.strip() for o in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",") if o.strip()]
CORS_ALLOW_CREDENTIALS = True

# JWT Production
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=int(os.getenv("SIMPLE_JWT_ACCESS_LIFETIME_MINUTES", 15))),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=int(os.getenv("SIMPLE_JWT_REFRESH_LIFETIME_DAYS", 7))),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "USER_ID_FIELD": "id_usuario",
}

# Throttling
REST_FRAMEWORK = {
    **REST_FRAMEWORK,  # mantener lo existente
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "auth": "10/minute",
        "register": "5/minute",
        "payment": "20/minute",
    },
}

# Logging
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "json": {
            "()": "pythonjsonlogger.jsonlogger.JsonFormatter",
            "fmt": "%(asctime)s %(levelname)s %(name)s %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "json",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": os.getenv("LOG_LEVEL", "INFO"),
    },
    "loggers": {
        "django.request": {"level": "WARNING"},
        "django.security": {"level": "WARNING"},
    },
}
```

### 3.5 Health Check Endpoint (añadir en `core/views.py`)

```python
# backend/core/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db import connection

class HealthCheckView(APIView):
    permission_classes = []  # público

    def get(self, request):
        # Check DB
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
            db_status = "ok"
        except Exception:
            db_status = "error"

        return Response({
            "status": "healthy" if db_status == "ok" else "degraded",
            "database": db_status,
            "version": "0.8.0",
        })
```

```python
# backend/config/urls.py
from core.views import HealthCheckView
urlpatterns = [
    # ...
    path("api/health/", HealthCheckView.as_view(), name="health-check"),
]
```

---

## 4. Base de Datos — Neon (PostgreSQL Serverless)

### 4.1 Crear proyecto Neon

1. Ir a https://console.neon.tech → New Project
2. Nombre: `tienda-soap`
3. Región: `AWS US East (Ohio)` o `EU Central (Frankfurt)`
4. PostgreSQL version: 15+
4. **Free Tier:** 1 GB storage, 100 CU-hours/mes, scale-to-zero 5 min

### 4.2 Connection String (Pooled)

```bash
# En Neon Dashboard → Connection Details → Pooled connection
DATABASE_URL=postgresql://user:pass@ep-xxx-pooler.us-east-1.aws.neon.tech/TiendaSoap?sslmode=require&channel_binding=require
```

> **Importante:** Usar **pooled** (puerto 6543) para serverless; desactivar prepared statements en el cliente.

### 4.3 Migraciones

```bash
# En Render (build command o shell)
python manage.py migrate --noinput
```

### 4.4 Backups

| Tipo | Frecuencia | Retención | Cómo |
|------|------------|-----------|------|
| Neon Instant Restore | Continuo | 6 horas (Free) | Auto |
| Neon Snapshot | Manual | 1 (Free) | Dashboard |
| `pg_dump` (script) | Semanal (cron) | 4 semanas | GitHub Action → R2 |

**Script `pg_dump` semanal (GitHub Action):**

```yaml
# .github/workflows/backup-db.yml
name: Weekly DB Backup
on:
  schedule:
    - cron: "0 3 * * 0"  # Domingos 3 AM UTC
  workflow_dispatch:

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install pg_dump
        run: sudo apt-get update && sudo apt-get install -y postgresql-client
      - name: Dump & Upload to R2
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          R2_ACCOUNT_ID: ${{ secrets.R2_ACCOUNT_ID }}
          R2_ACCESS_KEY_ID: ${{ secrets.R2_ACCESS_KEY_ID }}
          R2_SECRET_ACCESS_KEY: ${{ secrets.R2_SECRET_ACCESS_KEY }}
          R2_BUCKET: tienda-soap-images
        run: |
          FILE="backup_$(date +%Y%m%d_%H%M%S).sql.gz"
          pg_dump "$DATABASE_URL" | gzip > "$FILE"
          # Subir a R2 (usar rclone o aws cli s3 compatible)
          rclone copy "$FILE" r2:tienda-soap-images/backups/
```

---

## 5. Frontend — Vercel (Expo Web Static Export)

### 5.1 Configuración `app.json`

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

### 5.2 Build Static Export

```bash
cd frontend
npm install
npx expo export --platform web --output-dir dist
# Genera frontend/dist/ con index.html + assets
```

### 5.3 `vercel.json` (en `frontend/`)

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

### 5.4 `package.json` scripts

```json
{
  "scripts": {
    "build:web": "npx expo export --platform web --output-dir dist",
    "start:web": "npx expo start --web",
    "preview": "npx serve dist"
  }
}
```

### 5.5 Variables en Vercel Dashboard

| Variable | Valor |
|----------|-------|
| `EXPO_PUBLIC_API_URL` | `https://stefany-erp.onrender.com/api` |

---

## 6. Cloudflare R2 (Imágenes)

### 6.1 Configuración

- Bucket: `tienda-soap-images`
- Public URL: `https://pub-xxx.r2.dev/`
- CORS: permitir `https://tujabones.vercel.app`, `https://stefany-erp.onrender.com`

### 6.2 Sincronización (Management Command)

```bash
# Subir imágenes locales a R2 + registrar en ObjectStorage
python manage.py sync_r2 --grupo esencia
python manage.py sync_r2 --grupo sliders
python manage.py sync_r2 --grupo product
```

---

## 7. Payment Service C# (Render Free / Oracle)

Ver [ADR-0003](adr/0003-pasarela-csharp.md) y [07-PAYMENTS.md](07-PAYMENTS.md).

### 7.1 Render Free (Docker)

```dockerfile
# payments/Dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["Payments.Api/Payments.Api.csproj", "Payments.Api/"]
RUN dotnet restore "Payments.Api/Payments.Api.csproj"
COPY . .
WORKDIR "/src/Payments.Api"
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Payments.Api.dll"]
```

### 7.2 Variables C#

```bash
# En Render Dashboard
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://+:8080
ConnectionStrings__Default=postgresql://... (mismo Neon, schema payments)
MERCADOPAGO_ACCESS_TOKEN=APP_USR-xxx
MERCADOPAGO_WEBHOOK_SECRET=xxx
PAYPAL_CLIENT_ID=xxx
PAYPAL_CLIENT_SECRET=xxx
PAYPAL_WEBHOOK_ID=xxx
DJANGO_INTERNAL_URL=https://stefany-erp.onrender.com
DJANGO_INTERNAL_HMAC_KEY=xxx-compartida-con-django
```

---

## 8. CI/CD — GitLab (Actual) + GitHub Actions (Propuesto)

### 8.1 Actual (`.gitlab-ci.yml`)

```yaml
stages:
  - test
  - secret-detection

sast:
  stage: test
  include:
    - template: Security/SAST.gitlab-ci.yml
    - template: Security/Secret-Detection.gitlab-ci.yml
variables:
  SECRET_DETECTION_ENABLED: 'true'
```

### 8.2 Propuesto (GitHub Actions) — `.github/workflows/ci.yml`

```yaml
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
          python manage.py test --settings=config.settings_test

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

## 9. Checklist de Despliegue a Producción

### Pre-deploy
- [ ] `.env` backend con `DEBUG=False`, `SECRET_KEY` fuerte, `ALLOWED_HOSTS` real
- [ ] `.env` frontend con `EXPO_PUBLIC_API_URL` de producción
- [ ] `DATABASE_URL` Neon pooled + `sslmode=require`
- [ ] `CORS_ALLOWED_ORIGINS` solo dominios reales
- [ ] `CSRF_TRUSTED_ORIGINS` configurado
- [ ] `SECURE_*` headers activados
- [ ] JWT rotation + blacklist activados
- [ ] Throttling en auth endpoints
- [ ] Health check `/api/health/` responde 200
- [ ] `collectstatic` funciona (whitenoise)
- [ ] R2 CORS permite dominios de prod
- [ ] Neon backups programados (GitHub Action)
- [ ] Secrets en GitLab/GitHub/Vercel/Render (no en repo)

### Post-deploy
- [ ] `python manage.py migrate` en Render
- [ ] `python manage.py createsuperuser` (fabril)
- [ ] Probar login → token → `/api/auth/me/`
- [ ] Probar catálogo público `/api/storage/imagenes/`
- [ ] Probar flujo fabril (Dashboard → Inventario → ...)
- [ ] Probar frontend web en Vercel → login → catálogo
- [ ] Verificar logs en Render (JSON)
- [ ] Configurar alertas (Sentry, Render notifications)

---

## 10. Rollback

| Componente | Cómo |
|------------|------|
| Backend (Render) | Dashboard → Deploys → Rollback to previous |
| Frontend (Vercel) | Dashboard → Deployments → Promote previous |
| BD (Neon) | Instant Restore (6h) o Snapshot manual |
| R2 | Versionado de objetos habilitado → restaurar versión anterior |

---

## 11. Costos Estimados (Free Tier)

| Servicio | Plan | Límite Gratis | Costo si crece |
|----------|------|---------------|----------------|
| Render Web Service | Free | 750 h/mes, duerme 15 min | $7/mes (Starter) |
| Neon PostgreSQL | Free | 1 GB/proyecto, 20 GB total, 100 CU-h | Launch: ~$15/mes |
| Vercel | Hobby | 100 GB bandwidth, 1k serverless | Pro: $20/mes |
| Cloudflare R2 | Free | 10 GB storage, 1M requests | $0.015/GB-mes |
| GitHub Actions | Free | 2000 min/mes (público) | Incluido en Pro |
| Oracle Cloud (C#) | Always Free | 4 OCPU ARM + 24 GB | $0 (siempre) |

> **Total gratis viable para MVP.** Producción real → ~$30-50/mes.