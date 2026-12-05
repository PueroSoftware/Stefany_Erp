# Archivo Histórico Unificado — ERP TiendaSoap

> **Fecha de consolidación:** 2026-12-05  
> **Fuente:** 14 archivos `.md` + 1 archivo `.xlsx` de `docs/archive/`  
> **Nota:** El archivo `Seguimiento_StefanyERP.xlsx` (binario) se mantiene como archivo separado en `docs/archive/Seguimiento_StefanyERP.xlsx` y se referencia aquí. Su contenido (auditoría 2026-10-19) fue la base para `08-ROADMAP.md` y `05-SECURITY.md` que hoy están consolidados en `TECHNICAL-DOCUMENTATION.md`.

---

## Tabla de Contenidos

1. [Apuntes Docentes – Backend Django](#1-apuntes-docentes--backend-django)
2. [MemoriaEngram — Estado del Proyecto Septiembre 2026](#2-memoriaengram--estado-del-proyecto-septiembre-2026)
3. [Datos de Conexión SQL](#3-datos-de-conexión-sql)
4. [Referencia al Excel Original](#4-referencia-al-excel-original)

---

## 1. Apuntes Docentes – Backend Django

> **Documento original:** `ApuntesDocentes_Back.md` (2025-11 / 2026-09)  
> **Propósito:** Documento de apoyo pedagógico para el estudiante. Recopila teoría explicada durante el desarrollo del backend. Estilo: **qué es**, **por qué se usa**, **dónde vive en el código**, **analogía** cuando el concepto es abstracto.

### 1.0 El flujo completo (la "película" de una petición)

```
Usuario → Navegador/App → (HTTP) → URL → View/ViewSet → Serializer
        → Modelo (ORM) → Base de datos PostgreSQL → Respuesta JSON → Cliente
```

- **URL**: decide qué función atiende la ruta (maître del restaurante).
- **View/ViewSet**: contiene la lógica de negocio (chef).
- **Serializer**: traduce entre JSON ↔ objetos Python/Django (traductor).
- **Modelo + ORM**: escribe/lee en la base de datos sin escribir SQL a mano (despensa).
- **Respuesta**: DRF la vuelve a convertir en JSON.

### 1.1 Estructura del proyecto (Monorepo)

```
Erp_Stefanny_Django/
├── backend/                 # Proyecto Django
│   ├── config/              # settings.py, urls.py, wsgi.py
│   ├── core/                # Usuario, autenticación, permisos, "Mi perfil"
│   ├── inventario/          # Materias primas, stock, mermas (SOLO FABRIL)
│   ├── compras/             # Proveedores, compras (SOLO FABRIL)
│   ├── produccion/          # Productos terminados, órdenes (FABRIL + catálogo público)
│   ├── ventas/              # Pedidos, carrito, ventas, pagos (CLIENTE + FABRIL)
│   ├── tests_api.py         # Pruebas automáticas solo-backend
│   └── manage.py
└── frontend/                # React (FUERA del backend)
```

**Concepto clave – App:** una app es un módulo de funcionalidad cohesivo. Separar por dominio (inventario, ventas…) sigue el principio de **Responsabilidad Única (SRP)** de SOLID.

### 1.2 Modelos y ORM

**¿Qué es un modelo?** Definición de una tabla de base de datos en código Python. Django crea la tabla SQL automáticamente a partir de la clase.

```python
class ProductoTerminado(models.Model):
    id_producto = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=100)
    stock_disponible = models.IntegerField(default=0)
    precio_venta = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)

    class Meta:
        db_table = "producto_terminado"
```

**ORM (Object Relational Mapper):** Traduce código Python a SQL.
```python
# En vez de SQL crudo:
ProductoTerminado.objects.filter(stock_disponible__gt=0)
```

**Regla "sin vacíos" (criterio del proyecto):**
- Texto opcional → `default=""`
- Número opcional → `default=0`
- Fecha opcional → `default=timezone.now` o `null=True` solo si es fecha real vacía
- Clave foránea → `on_delete=models.RESTRICT` (no borres en cascada datos contables)

**Clave primaria:** `AutoField` (entero), no string. El número lo genera la BD.

**Migraciones:**
```bash
python manage.py makemigrations   # genera el script de cambio (receta)
python manage.py migrate          # aplica el script a PostgreSQL (cocinarla)
```

### 1.3 Serializers (traductores JSON ↔ Python)

```python
class PedidoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pedido
        fields = "__all__"
        read_only_fields = ("id_usuario",)  # lo fija el servidor, no el cliente
```

- `fields = "__all__"`: exponer todo (práctico al inicio; en producción limitar).
- `read_only_fields`: campos que el servidor controla (ej. el dueño del pedido).

### 1.4 Views y ViewSets

- **APIView**: vista manual (`RegisterView`, `MeView`) para casos a medida.
- **ModelViewSet**: CRUD completo (list, create, retrieve, update, partial_update, destroy).

```python
class PedidoViewSet(viewsets.ModelViewSet):
    queryset = Pedido.objects.all()
    serializer_class = PedidoSerializer
    permission_classes = [IsOwnerOrFabril]

    def get_queryset(self):
        qs = Pedido.objects.all()
        if self.request.user.tipo != "fabril":
            qs = qs.filter(id_usuario=self.request.user)
        return qs

    def perform_create(self, serializer):
        serializer.save(id_usuario=self.request.user)
```

- `get_queryset`: filtra la lista (multi-tenant: cada cliente solo ve sus datos).
- `perform_create` / `perform_update`: lógica extra antes de guardar (fijar dueño, descontar stock).

### 1.5 Permisos (autorización = qué puede hacer)

DRF separa **autenticación** (¿quién eres?) de **autorización** (¿qué puedes?).

```python
class IsFabril(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and getattr(u, "tipo", None) == "fabril")
```

| Permiso | Regla |
|---|---|
| `IsFabril` | Solo usuarios con `tipo="fabril"` |
| `IsFabrilOrReadOnly` | Fabril todo; los demás solo lectura (catálogo público) |
| `IsOwnerOrFabril` | Fabril todo; cliente solo sus propios datos (por `id_usuario`/pedido) |

`IsOwnerOrFabril` resuelve el dueño recorriendo la FK chain:
```python
def _owner_id(self, obj):
    if getattr(obj, "id_usuario_id", None): return obj.id_usuario_id
    if getattr(obj, "id_pedido", None) is not None: return obj.id_pedido.id_usuario_id
    if getattr(obj, "id_venta", None) is not None: return obj.id_venta.id_pedido.id_usuario_id
    return None
```

### 1.6 Autenticación y JWT

Usamos **djangorestframework-simplejwt**.

```python
# settings.py
SIMPLE_JWT = {
    "USER_ID_FIELD": "id_usuario",   # nuestro PK no es "id", es "id_usuario"
}
```

**Endpoint "Mi perfil":**
```python
class MeView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response(UsuarioSerializer(request.user).data)
```
`request.user` sale del token (stateless, seguro).

### 1.7 Configuración DRF y CORS

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ("rest_framework_simplejwt.authentication.JWTAuthentication",),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticatedOrReadOnly",),
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
}
```

**Bug real:** escribir `REST__FRAMEWORK` (doble guion) hace que DRF no aplique la autenticación JWT y todo falla en silencio.

### 1.8 Filtros del catálogo (django-filter + SearchFilter)

```python
class ProductoTerminadoViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["aroma", "peso", "tipo"]
    search_fields = ["nombre", "descripcion"]
    ordering_fields = ["precio_venta", "stock_disponible"]
```

### 1.9 Separación de roles (cliente vs fabril)

- **Exclusiva fabril:** inventario, compras, producción (interna), mermas.
- **Cliente:** lee catálogo (ProductoTerminado, público) y gestiona sus propios pedidos/ventas/carrito/pagos.
- **Ambos:** ventas (cliente escribe lo suyo; fabril ve todo).

### 1.10 Lógica de stock y transacciones

```python
def perform_update(self, serializer):
    instance = self.get_object()
    nuevo = serializer.validated_data.get("estado", instance.estado)
    if nuevo == "confirmado" and not instance.stock_descontado:
        with transaction.atomic():
            pedido = serializer.save()
            for item in pedido.carrito.all():
                prod = item.id_producto
                prod.stock_disponible -= item.cantidad
                prod.save()
            pedido.stock_descontado = True
            pedido.save()
```

- `transaction.atomic()`: si algo falla a la mitad, se reversa todo.
- `stock_descontado`: bandera que evita descontar **dos veces**.

### 1.11 Admin de Django

```python
@admin.register(ProductoTerminado)
class ProductoTerminadoAdmin(admin.ModelAdmin):
    list_display = ("id_producto", "nombre", "aroma", "stock_disponible", "precio_venta")
    search_fields = ("nombre", "codigo_producto")
    list_filter = ("aroma", "peso", "tipo", "activo")
```

### 1.12 Testing solo-backend

```bash
cd backend && source venv/bin/activate
python manage.py test tests_api -v1
```

**Prueba manual rápida (curl):**
```bash
curl -X POST http://localhost:8000/api/auth/login/ -H "Content-Type: application/json" \
  -d '{"correo":"ana@test.com","password":"123456"}'
curl "http://localhost:8000/api/produccion/productos-terminados/?aroma=arroz"
```

### 1.13 Seguridad (Regla Bronce) – checklist

- ✔ Autenticación JWT con `USER_ID_FIELD` correcto
- ✔ Autorización por permisos (`IsFabril`, `IsOwnerOrFabril`…)
- ✔ Validación en Serializers; servidor fija campos sensibles (`id_usuario`)
- ✔ ORM evita SQL Injection; `on_delete=RESTRICT` protege integridad
- ✔ CORS abierto solo en DEBUG; en producción orígenes explícitos
- ✔ Secretos vía `os.getenv` (`.env`), no hardcodeados
- ⚠ El catálogo público NO expone datos de clientes
- ❌ Nunca confíes en el frontend para ocultar datos sensibles

### 1.14 Buenas prácticas (SOLID / DRY / KISS)

- **SRP:** cada app un dominio; cada permiso una regla.
- **DRY:** `IsOwnerOrFabril` reutilizado en los 7 ViewSets de ventas.
- **KISS:** `stock_descontado` (un booleano) resuelve el doble descuento.
- **Open/Closed:** añadir un filtro al catálogo = una línea.

### 1.15 Glosario de conceptos aprendidos

- **Endpoint:** URL + método HTTP (ej. `POST /api/auth/login/`).
- **JWT:** token firmado que viaja en la cabecera; backend lo valida sin sesión (stateless).
- **Multi-tenant:** varios clientes comparten BD pero cada uno ve solo lo suyo.
- **Transacción atómica:** operaciones que se confirman juntas o se revierten juntas.
- **Migración:** script que transforma el esquema BD para igualarlo a los modelos.

---

## 2. MemoriaEngram — Estado del Proyecto Septiembre 2026

> **Documento original:** `MemoriaEngram.md` (2026-09-21)  
> **Sesión:** Sincronización completa con GitHub + GitLab

### 2.1 Estado actual: COMPLETO A UN ~80%

| Área | Estado | Comentario |
|---|---|---|
| **Backend Django** | ✅ Funcional | 10/10 tests OK, `/api/usuarios/` registrado |
| **Frontend Expo** | ✅ Compila y arranca | `tsc` → 0 errores, SDK 57 activo |
| **Git** | ✅ Sincronizado | Mismo commit `228ddf4` en los 3 lugares |
| **CI/CD GitLab** | ✅ Pipeline | SAST + Secret Detection automático |

**Funcionando end-to-end:** Login → Catalogo → Perfil → Pantallas fabriles

### 2.2 Estructura del proyecto (Monorepo)

```
Erp_Stefanny_Django/
├── backend/          # Django 6.0.8 + PostgreSQL
│   ├── config/       # settings.py (JWT, CORS, DRF)
│   ├── core/         # auth (JWT), usuarios (ObjectStorage R2)
│   ├── inventario/   # Materias primas, stock, mermas
│   ├── compras/      # Proveedores, facturas
│   ├── produccion/   # Ordenes, productos terminados
│   ├── ventas/       # Pedidos, ventas, pagos, envios
│   ├── media_webp/   # Imágenes locales (espejo R2)
│   ├── database/     # Erp_TiendaSoap.sql (dump si hay Postgres)
│   └── venv/         # ⚠️ Excluido del repo
│
├── frontend/         # Expo SDK 57 + React 19 + TypeScript
│   ├── src/
│   │   ├── pantallas/     # 16 pantallas (10 cliente + 6 fabril)
│   │   ├── navegacion/    # ContextoNavegacion + AppRoutes + BarraTabs
│   │   ├── servicio/      # api.ts + auth.ts + fabril.ts
│   │   ├── contexto/      # ContextoAuth (usuario, isAuth, login/logout)
│   │   ├── tema/          # colores.ts, tipografia.ts (tokens de diseño)
│   │   ├── componentes/   # index.tsx (Header, Card, Button, Chips)
│   │   ├── models/        # usuario.ts (tipado)
│   │   └── hooks/         # useAuth.ts (re-export)
│   ├── assets/       # Iconos, hero, etc.
│   └── node_modules/ # ⚠️ Excluido del repo
│
├── .gitignore        # Excluye: venv, node_modules, .env, __pycache__
└── README.md
```

### 2.3 Credenciales y URLs (valores históricos — rotados)

| Componente | Valor | NOTA |
|---|---|---|
| GitHub | `https://github.com/PueroSoftware/Stefany_Erp` | ⭐ Public — hay que pasar a Private |
| GitLab | `https://gitlab.com/PueroSoftware/stefany_erp` | ⭐ Public — mismo |
| Django Admin | `admin@tiendasoap.com` (login por correo) | Cualquier usuario con rol fabril |
| Base de datos | PostgreSQL `TiendaSoap` (localhost) | Usa `settings_test.py` para tests |
| R2 (imágenes) | `pub-8892b0ff54a14d2e91c70f633f3d6d6a.r2.dev` | 162 imágenes ya subidas |
| Frontend web | `http://localhost:8081` | `EXPO_NO_TYPESCRIPT_SETUP=true npx expo start --web` |
| Backend API | `http://localhost:8000/api/` | `manage.py runserver 0.0.0.0:8000` |

### 2.4 Qué ya está hecho (Fases completadas)

**Backend (Django 6.0.8):**
- [x] JWT Auth (login, register, refresh, /me)
- [x] Catálogo de imágenes pública (`/api/storage/imagenes/`, sin token)
- [x] 5 apps con ViewSets: inventario, compras, producción, ventas, usuarios
- [x] `/api/usuarios/` — registrado y con permisos IsFabril
- [x] 10/10 tests (`python manage.py test core.tests --settings=config.settings_test`)
- [x] `settings_test.py` con SQLite in-memory

**Frontend (Expo SDK 57):**
- [x] Fase 1: API layer + Auth (AsyncStorage reemplaza SecureStore para web)
- [x] Fase 2: Navegación propia (ContextoNavegacion + AppRoutes) — sin React Navigation
- [x] Fase 3: Pantallas cliente (Login, Register, Catalogo, DetalleImagen, Carrito, Checkout, Confirmacion, Historial, Perfil)
- [x] Fase 4: 6 pantallas fabriles (Dashboard, Inventario, Compras, Produccion, Ventas, Usuarios) + servicio `fabril.ts`
- [x] `BarraTabs.tsx` con iconos Ionicons
- [x] `tsc --noEmit` → 0 errores

**Git:**
- [x] Repositorio monorepo inicializado
- [x] Remotes: `origin` (GitHub) + `gitlab` (GitLab)
- [x] Push completo a ambos
- [x] `.gitignore` correcto

### 2.5 Qué FALTA (pendientes Septiembre 2026)

**Críticos (bugs de contrato API):**
- [ ] Login no devuelve `usuario` — fix: llamar `fetchMe()` o serializer custom
- [ ] Register devuelve claves distintas — `{token, message, usuario}` vs `{access, refresh, usuario}`
- [ ] Catalogo paginación — DRF devuelve `{count, results:[]}`, frontend espera array directo
- [ ] BASE_URL api.ts tiene `10.0.2.2` (emulador Android). Para web debe ser `localhost:8000`

**Funcionalidad:**
- [ ] Carrito real (actualmente estático vacío) → usar Zustand
- [ ] Checkout enviar pedido a `/api/ventas/pedidos/`
- [ ] Confirmacion mostrar número de pedido creado
- [ ] Historial listar pedidos del usuario
- [ ] Usar React Query para cachear API calls

**Git / Infra:**
- [ ] Pasarlos a Private en GitHub + GitLab
- [ ] Crear `.env.example` (plantilla sin valores reales)
- [ ] Pipeline CI de GitLab está en Security, no testing

**Optimización:**
- [ ] banner.svg pesa 6.5 MB — optimizar

### 2.6 Cómo reconstruir el proyecto (tras formatear)

```bash
git clone https://github.com/PueroSoftware/Stefany_Erp.git
cd Stefany_Erp

cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# Crear .env
python manage.py migrate --settings=config.settings_test
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000

cd frontend
npm install --legacy-peer-deps
EXPO_NO_TYPESCRIPT_SETUP=true npx expo start --web
```

### 2.7 Decisión de diseño clave — Navegación propia

**Se descartó React Navigation** a favor de `ContextoNavegacion` por:
- React Navigation rompe web (`SafeAreaProvider` usa `ref` inválido en DOM)
- React Navigation exige SDK exacto / New Architecture obligatoria = riesgo
- Más simple: la app solo tiene «pantallas raíz» después del login
- Menos dependencias

### 2.8 Aprendizajes clave de la sesión

1. `tsc` puede dar 0 errores pero la app no renderiza — stub `() => null` en `AppRoutes.tsx`.
2. `--legacy-peer-deps` instala versiones peligrosas — siempre verificar versión y peer.
3. `EXPO_NO_TYPESCRIPT_SETUP=true` — sin esto, Metro reescribe `tsconfig.json`.
4. `git pull --allow-unrelated-histories` — unificó historias divergentes GitHub/GitLab.

---

## 3. Datos de Conexión SQL

> **Documento original:** `datos_sql.md` (2023-12-03) — valores históricos, credenciales rotadas.

```
Host (Servidor): localhost o 127.0.0.1
Puerto: 5432
Nombre de la Base de Datos: TiendaSoap
Usuario principal: postgres (propietario por defecto de las 23 tablas)
Usuario alternativo: admin (clave <redactado>, rotada tras detectar fuga en Git)

Formas de Ingresar:
1. Desde la Terminal (como usuario postgres):
   sudo -u postgres psql -d TiendaSoap

2. Desde la Terminal (como usuario admin):
   psql -h localhost -U admin -d TiendaSoap
```

---

## 4. Referencia al Excel Original

> **Archivo:** `docs/archive/Seguimiento_StefanyERP.xlsx` (24 KB, binario)  
> **Origen:** Auditoría 2026-10-19 (hojas: Resumen, Estado_General, Pendientes, Seguridad, Auth_JWT, Endpoints, _xlnm._FilterDatabase x6)  
> **Contenido principal:** 15 hallazgos de seguridad (S-01..S-15) + backlog funcional/contrato (P-01..P-21) + estado JWT (J-01..J-12) + mapa endpoints  
> **Derivados:** La base para `08-ROADMAP.md` y `05-SECURITY.md` que hoy están **consolidados en `TECHNICAL-DOCUMENTATION.md`** (fuente única técnica activa).

El Excel contiene 361 strings internos. Muestreo de contenido relevante:
- Stack backend: 5 apps (core, inventario, compras, produccion, ventas)
- Contratos API NO coinciden con lo que el backend devuelve
- Hallazgos SEGURIDAD: S-01 escalada privilegios, S-02 auto-registro fabril
- Login no devuelve `usuario`; Register contrato roto
- Checkout debe crear pedido + carrito en `/ventas/pedidos/` y `/ventas/carritos/`
- `produccion/migrations/0004_seed_catalogos.py` (aromas/colores/presentaciones)
- `BASE_URL = "http://10.0.2.2:8000/api"` hardcodeada en `api.ts:4`
- Refresh guardaba `data.refresh = undefined`
- `assetBundlePatterns: ["**/*"]` empaquetaba 218 MB
- `eas.projectId` string falso + `"Light"` inválido

---

## Resumen de la Consolidación

| Archivo original | Estado | Integrado en |
|---|---|---|
| `ApuntesDocentes_Back.md` | ✅ | Sección 1 de este archivo |
| `MemoriaEngram.md` | ✅ | Sección 2 de este archivo |
| `MemoriaEngram_backup.md` | Duplicado | Descartado (idéntico a MemoriaEngram.md) |
| `datos_sql.md` | ✅ | Sección 3 de este archivo |
| `technical-docs-2026-12-05/*.md` (10 archivos) | Ya consolidados | `TECHNICAL-DOCUMENTATION.md` (fuente única activa) |
| `Seguimiento_StefanyERP.xlsx` | Binario, referenciado | Se mantiene en `docs/archive/Seguimiento_StefanyERP.xlsx` |

**Total en este archivo:** 4 documentos históricos unificados + referencia al Excel.  
**El documento técnico activo único sigue siendo:** `docs/TECHNICAL-DOCUMENTATION.md`.