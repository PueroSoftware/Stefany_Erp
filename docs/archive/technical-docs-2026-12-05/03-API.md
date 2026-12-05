# Referencia de API — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **Base URL:** `https://stefany-erp.onrender.com/api` (producción)  
> **Autenticación:** JWT Bearer Token (`Authorization: Bearer <access>`)  
> **Formato:** JSON | **Paginación:** PageNumberPagination (page_size=20)  
> ⚠️ **Contratos actuales tienen bugs** — ver [08-ROADMAP.md](08-ROADMAP.md#P-01..P-04)

---

## 1. Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/auth/login/` | Login → `{access, refresh, usuario}` | No |
| POST | `/auth/register/` | Registro → `{access, refresh, usuario}` | No |
| POST | `/auth/token/refresh/` | Refresh access token | No |
| GET | `/auth/me/` | Perfil usuario actual | Sí |
| PUT | `/auth/me/` | Actualizar perfil (solo campos permitidos) | Sí |
| POST | `/auth/logout/` | Blacklist refresh token | Sí |

### 1.1 Login

**Request:**
```json
POST /api/auth/login/
{
  "correo": "cliente@ejemplo.com",
  "password": "secreto123"
}
```

**Response 200 (esperado tras fix P-01):**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "usuario": {
    "id_usuario": 1,
    "nombre": "Juan",
    "apellido": "Pérez",
    "correo": "cliente@ejemplo.com",
    "telefono": "0999999999",
    "direccion": "Calle 123",
    "ciudad": "Quito",
    "tipo": "cliente",
    "estado": "activo",
    "activo": true,
    "fecha_registro": "2026-01-15T10:30:00Z"
  }
}
```

### 1.2 Register

**Request:**
```json
POST /api/auth/register/
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "correo": "cliente@ejemplo.com",
  "password": "secreto123",
  "telefono": "0999999999",
  "tipo": "cliente"  // ignorado en backend tras fix S-02 → hardcode 'cliente'
}
```

**Response 201 (esperado tras fix P-02):**
```json
{
  "access": "...",
  "refresh": "...",
  "usuario": { ... }
}
```

### 1.3 Refresh

**Request:**
```json
POST /api/auth/token/refresh/
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
}
```

**Response 200:**
```json
{
  "access": "nuevo-access-token",
  "refresh": "nuevo-refresh-token"  // solo si ROTATE_REFRESH_TOKENS=True
}
```

### 1.4 Me (GET/PUT)

**GET Response 200:**
```json
{
  "id_usuario": 1,
  "nombre": "Juan",
  "apellido": "Pérez",
  "correo": "cliente@ejemplo.com",
  "telefono": "0999999999",
  "direccion": "Calle 123",
  "ciudad": "Quito",
  "tipo": "cliente",
  "estado": "activo",
  "activo": true,
  "fecha_registro": "2026-01-15T10:30:00Z"
}
```

**PUT Request (solo campos editables tras fix S-01):**
```json
{
  "nombre": "Juan Carlos",
  "telefono": "0988888888",
  "direccion": "Av. Nueva 456",
  "ciudad": "Guayaquil"
}
```

---

## 2. Catálogo Público (Imágenes R2)

| Método | Endpoint | Descripción | Auth | Parámetros |
|--------|----------|-------------|------|------------|
| GET | `/storage/imagenes/` | Lista imágenes (paginado) | No | `?grupo=esencia&page=1` |
| GET | `/storage/imagenes/{id}/` | Detalle imagen | No | — |

**Response 200 (paginado):**
```json
{
  "count": 162,
  "next": "https://api.tudominio.com/api/storage/imagenes/?page=2",
  "previous": null,
  "results": [
    {
      "id_archivo": 1,
      "clave_r2": "esencia/lavanda.webp",
      "url_publica": "https://pub-xxx.r2.dev/esencia/lavanda.webp",
      "grupo": "esencia",
      "orden": 0,
      "tipo_contenido": "image/webp",
      "tamano_bytes": 45231
    }
  ]
}
```

> **Frontend fix P-04:** usar `data.results` no `data` directamente.

---

## 3. Inventario (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/inventario/categorias/` | CRUD categorías |
| GET/POST | `/inventario/materias-primas/` | CRUD materias primas |
| GET | `/inventario/stock-materias-primas/` | Stock por lote |
| GET | `/inventario/movimientos-stock/` | Historial movimientos |

**Ejemplo Materia Prima:**
```json
{
  "id_materia_prima": 1,
  "nombre": "Base Glicerina",
  "unidad_medida": "kg",
  "stock_minimo": "10.00",
  "stock_maximo": "100.00",
  "precio_promedio": "15.50",
  "activo": true,
  "id_categoria": 1
}
```

---

## 4. Compras (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/compras/proveedores/` | CRUD proveedores |
| GET/POST | `/compras/compras/` | CRUD compras |
| GET | `/compras/detalles-compra/` | Detalles de compra |
| POST | `/compras/sp/registrar-compra/` | Registrar compra transaccional |

**Registrar Compra (Request):**
```json
POST /api/compras/sp/registrar-compra/
{
  "id_proveedor": 1,
  "numero_factura": "FAC-001",
  "fecha_compra": "2026-12-01",
  "detalles": [
    {
      "id_materia_prima": 1,
      "cantidad": 50,
      "precio_unitario": "12.50",
      "descuento_unitario": "0.00"
    }
  ]
}
```

---

## 5. Producción (Fabril + Catálogo Público)

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/produccion/productos-terminados/` | Catálogo público (filtros) | No (GET) |
| GET/POST | `/produccion/productos-terminados/` | CRUD productos | Fabril |
| GET/POST | `/produccion/formulas-producto/` | CRUD fórmulas | Fabril |
| GET/POST | `/produccion/ordenes-produccion/` | CRUD órdenes | Fabril |
| GET | `/produccion/detalles-produccion/` | Detalles | Fabril |
| GET | `/produccion/aromas/` | Catálogo aromas | No |
| GET | `/produccion/colores/` | Catálogo colores | No |
| GET | `/produccion/presentaciones/` | Catálogo presentaciones | No |

**Filtros ProductoTerminado (GET):**
```
?search=lavanda&id_aroma=1&id_color=2&id_presentacion=3&activo=true&ordering=-fecha_registro
```

**Producto Terminado:**
```json
{
  "id_producto": 1,
  "codigo_producto": "PT-001",
  "nombre": "Jabón Lavanda 100g",
  "stock_disponible": 48,
  "precio_venta": "25.00",
  "activo": true,
  "id_aroma": 1,
  "id_color": 2,
  "id_presentacion": 3,
  "aroma": {"id_aroma": 1, "nombre": "Lavanda", "tipo": "floral"},
  "color": {"id_color": 2, "nombre": "Blanco", "tipo": "natural"},
  "presentacion": {"id_presentacion": 3, "nombre": "Barra 100g", "tipo": "barra", "peso_gramos": 100}
}
```

---

## 6. Ventas / E-commerce (Cliente + Fabril)

### 6.1 Permisos
- **Cliente:** Solo SUS pedidos/carritos/ventas/pagos/envíos (`IsOwnerOrFabril`)
- **Fabril:** Ve TODO

### 6.2 Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/ventas/pedidos/` | Listar/Crear pedidos |
| GET/PUT/PATCH/DELETE | `/ventas/pedidos/{id}/` | Detalle/Actualizar/Eliminar |
| POST | `/ventas/pedidos/{id}/checkout/` | **Nuevo** — Crear intención de pago |
| GET/POST | `/ventas/carritos/` | Items del pedido |
| GET/POST | `/ventas/ventas/` | Ventas confirmadas |
| GET | `/ventas/detalles-venta/` | Detalles de venta |
| GET/POST | `/ventas/pagos/` | Pagos registrados |
| GET/POST | `/ventas/envios/` | Envíos |
| GET | `/ventas/historial-navegacion/` | Historial usuario |

### 6.3 Pedido (Crear)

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

### 6.4 Carrito (Agregar items)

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

### 6.5 Checkout (Nuevo — Integración Pagos)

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

---

## 7. Usuarios (Solo Fabril)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET/POST | `/usuarios/` | Listar/Crear usuarios |
| GET/PUT/PATCH/DELETE | `/usuarios/{id}/` | CRUD completo |

---

## 8. Códigos de Error Comunes

| Código | Significado | Causa típica |
|--------|-------------|--------------|
| 400 | Bad Request | Validación fallida (serializer errors) |
| 401 | Unauthorized | Token expirado, inválido o faltante |
| 403 | Forbidden | Sin permiso (ej. cliente accediendo a endpoint fabril) |
| 404 | Not Found | Recurso no existe o no pertenece al usuario |
| 405 | Method Not Allowed | Método HTTP no soportado en endpoint |
| 429 | Too Many Requests | Rate limiting (throttling) |
| 500 | Server Error | Bug no capturado (revisar logs) |

**Formato error 400:**
```json
{
  "correo": ["Este campo es obligatorio."],
  "password": ["La contraseña debe tener al menos 8 caracteres."]
}
```

---

## 9. Paginación y Filtros

### Paginación (PageNumberPagination, page_size=20)
```json
{
  "count": 150,
  "next": "https://api.tudominio.com/api/ventas/pedidos/?page=2",
  "previous": null,
  "results": [...]
}
```

### Filtros (django-filter)
```
?search=lavanda           # búsqueda textual
?ordering=-fecha_pedido   # orden (prefijo - = descendente)
?estado=pendiente         # filtro exacto
?estado_pago=pagado       # filtro exacto
?fecha_pedido_after=2026-11-01  # rango fechas
?fecha_pedido_before=2026-12-01
```

---

## 10. Webhooks (Payment Service → Django)

### 9.1 Callback Interno (C# → Django)

```http
POST /api/internal/pedidos/123/pagar
Authorization: HMAC-SHA256 <shared-secret>
X-Signature: sha256=<hex>
Idempotency-Key: <uuid>
Content-Type: application/json

{
  "intent_id": "pay_abc123",
  "provider_payment_id": "123456789",
  "estado": "approved",
  "monto": "150.00",
  "moneda": "USD",
  "metodo_pago": "tarjeta",
  "fecha_confirmacion": "2026-12-01T14:23:12Z",
  "payload_webhook": { ... }
```

**Verificación HMAC (Django):**
```python
import hmac, hashlib

def verify_hmac(request, secret):
    signature = request.headers.get("X-Signature", "").replace("sha256=", "")
    body = request.body
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature, expected)
```

---

## 11. Health Check

```http
GET /api/health/
```

**Response 200:**
```json
{
  "status": "healthy",
  "database": "ok",
  "version": "0.8.0"
}
```

---

## 12. OpenAPI / Swagger (Pendiente)

> Instalar `drf-spectacular` para generar especificación automática:

```bash
pip install drf-spectacular
```

```python
# settings.py
INSTALLED_APPS += ["drf_spectacular"]
REST_FRAMEWORK["DEFAULT_SCHEMA_CLASS"] = "drf_spectacular.openapi.AutoSchema"

SPECTACULAR_SETTINGS = {
    "TITLE": "ERP TiendaSoap API",
    "VERSION": "0.8.0",
    "DESCRIPTION": "API para ERP de jabones artesanales + e-commerce",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
}
```

```python
# config/urls.py
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    # ...
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]
```

- **Schema JSON:** `GET /api/schema/`
- **Swagger UI:** `GET /api/docs/`
- **Redoc:** `GET /api/redoc/`

---

## 13. Versionado

| Versión | Prefijo | Estado |
|---------|---------|--------|
| v1 (actual) | `/api/` | Estable |
| v2 (futura) | `/api/v2/` | Planificada |

> Política: Cambios breaking → nueva versión. Adiciones backward-compatible → misma versión.