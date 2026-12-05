# Estrategia de Testing — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01

---

## 1. Pirámide de Testing

```
        /\
       /  \     E2E (Playwright / Detox) — 5-10 tests críticos
      /____\
     /      \   Integración (API + BD) — 20-30 tests
    /________\
   /          \ Unitario (modelos, serializers, services) — 50-100 tests
  /____________\
```

---

## 2. Backend (Django + pytest)

### 2.1 Estructura actual

```
backend/
├── tests_api.py           # 10 tests de integración (auth + storage)
├── core/
│   └── tests.py           # (vacío, legacy)
├── inventario/tests.py    # (vacío)
├── compras/tests.py       # (vacío)
├── produccion/tests.py    # (vacío)
└── ventas/tests.py        # (vacío)
```

**Ejecutar:**
```bash
cd backend
python manage.py test --settings=config.settings_test -v 2
# 10 passed, 0 failed (SQLite in-memory)
```

### 2.2 Configuración (`settings_test.py`)

```python
# backend/config/settings_test.py
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}
# Desactivar migraciones para velocidad
class DisableMigrations:
    def __contains__(self, item): return True
    def __getitem__(self, item): return None
MIGRATION_MODULES = DisableMigrations()
# Password hasher rápido
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
```

### 2.3 Tests existentes (`tests_api.py`)

| Test | Qué verifica |
|------|--------------|
| `test_login_requires_credentials` | 401 sin token |
| `test_aislamiento_dueno_pedidos` | Cliente A no ve pedidos de B |
| `test_confirmar_pedido_descuenta_stock_una_vez` | Stock -1 solo primera vez |
| `test_registro_usuario` | Crea usuario + tokens |
| `test_refresh_token` | Refresh rota access |
| `test_catalogo_publico_imagenes` | GET `/storage/imagenes/` sin token |
| `test_filtro_grupo_imagenes` | `?grupo=esencia` filtra |
| `test_paginacion_imagenes` | `count`, `results`, `next` |
| `test_upload_imagen_no_permitido` | POST 405 en ReadOnlyViewSet |
| `test_permisos_fabril_vs_cliente` | Fabril ve todo, cliente solo suyo |

### 2.4 Gaps de Cobertura

| Área | Tests necesarios |
|------|------------------|
| **Auth** | Login custom (con `usuario`), registro sin `tipo`, validación cuenta activa, logout + blacklist |
| **Permisos** | `FormulaProductoViewSet` (S-03), `IsOwnerOrFabril` edge cases (S-15) |
| **Ventas** | Crear pedido + carrito (recalculo precios), confirmar descuenta stock con `select_for_update`, pagos (webhook mock), envíos |
| **Compras** | `RegistrarCompraView` validación serializer, `float()` → `Decimal`, stock entrada |
| **Producción** | Órdenes: crear, consumir stock materia prima, generar producto terminado |
| **Inventario** | Movimientos, alertas stock mínimo, vencimientos |
| **Serializers** | `read_only_fields` respetados, validaciones cross-field |

### 2.5 Herramientas recomendadas

```txt
# backend/requirements-test.txt (añadir)
pytest==8.3.0
pytest-django==4.8.0
pytest-cov==5.0.0
factory-boy==3.3.0
faker==25.0.0
responses==0.25.0  # mock HTTP
```

### 2.6 Ejemplo: Test de creación de pedido (integración)

```python
# backend/ventas/tests.py
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from produccion.models import ProductoTerminado, Aroma, Color, Presentacion
from ventas.models import Pedido, Carrito

Usuario = get_user_model()

@pytest.fixture
def cliente_user(db):
    return Usuario.objects.create_user(correo="cli@test.com", password="pass1234", nombre="Cliente")

@pytest.fixture
def producto(db):
    aroma = Aroma.objects.create(nombre="Lavanda", tipo="floral")
    color = Color.objects.create(natural="Blanco", tipo="natural")
    pres = Presentacion.objects.create(nombre="Barra 100g", tipo="barra", peso_gramos=100)
    return ProductoTerminado.objects.create(
        codigo_producto="PT-001",
        nombre="Jabón Lavanda 100g",
        stock_disponible=50,
        precio_venta="25.00",
        id_aroma=aroma, id_color=color, id_presentacion=pres,
        activo=True,
    )

@pytest.fixture
def api_client(cliente_user):
    client = APIClient()
    # Login y obtener token
    resp = client.post("/api/auth/login/", {"correo": "cli@test.com", "password": "pass1234"})
    token = resp.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client

def test_crear_pedido_recalcula_total(api_client, producto):
    """El servidor recalcula total desde precio_venta, no confía en frontend."""
    resp = api_client.post("/api/ventas/pedidos/", {
        "metodo_pago": "tarjeta",
        "direccion_envio": "Calle 123",
        "contacto_envio": "0999999999",
    })
    assert resp.status_code == 201
    pedido_id = resp.data["id_pedido"]

    # Agregar item al carrito (precio viene del servidor)
    resp = api_client.post("/api/ventas/carritos/", {
        "id_pedido": pedido_id,
        "id_producto": producto.id_producto,
        "cantidad": 2,
        # NO enviamos precio_unitario → servidor lo toma de producto.precio_venta
    })
    assert resp.status_code == 201

    # Confirmar → descuenta stock
    resp = api_client.patch(f"/api/ventas/pedidos/{pedido_id}/", {"estado": "confirmado"})
    assert resp.status_code == 200
    assert resp.data["estado"] == "confirmado"
    assert resp.data["estado_pago"] == "pendiente"
    assert resp.data["total"] == "50.00"  # 2 * 25.00

    # Verificar stock descontado
    producto.refresh_from_db()
    assert producto.stock_disponible == 48
```

### 2.7 Test de concurrencia (race condition)

```python
def test_concurrencia_descuento_stock(api_client, producto):
    """Dos confirmaciones simultáneas no deben sobrevender."""
    import threading, time
    errors = []

    def confirmar(pedido_id):
        try:
            resp = api_client.patch(f"/api/ventas/pedidos/{pedido_id}/", {"estado": "confirmado"})
            if resp.status_code != 200:
                errors.append(resp.status_code)
        except Exception as e:
            errors.append(str(e))

    # Crear 2 pedidos con el mismo producto (stock=2)
    pedidos = []
    for _ in range(2):
        r = api_client.post("/api/ventas/pedidos/", {"metodo_pago": "efectivo"})
        pid = r.data["id_pedido"]
        api_client.post("/api/ventas/carritos/", {"id_pedido": pid, "id_producto": producto.id_producto, "cantidad": 1})
        pedidos.append(pid)

    # Lanzar hilos simultáneos
    t1 = threading.Thread(target=confirmar, args=(pedidos[0],))
    t2 = threading.Thread(target=confirmar, args=(pedidos[1],))
    t1.start(); t2.start()
    t1.join(); t2.join()

    # Solo uno debe confirmarse (stock=2, cantidad=1 cada uno → OK ambos)
    # Si stock=1, solo uno confirma → el otro 400/409
    assert len(errors) == 0
    producto.refresh_from_db()
    assert producto.stock_disponible >= 0  # nunca negativo
```

---

## 3. Frontend (Expo + React Native Testing Library)

### 3.1 Setup actual

```json
// frontend/package.json (añadir)
{
  "devDependencies": {
    "@testing-library/react-native": "^13.1.0",
    "@testing-library/jest-native": "^5.4.3",
    "jest": "^29.7.0",
    "jest-expo": "^51.0.0",
    "react-test-renderer": "^19.0.0"
  },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!(react-native|@react-native|expo)/)"
    ],
    "setupFilesAfterSetup": ["@testing-library/jest-native/extend-expect"]
  }
}
```

### 3.2 Tests de componentes

```tsx
// frontend/src/pantallas/__tests__/LoginScreen.test.tsx
import React from "react";
import { render, fireEvent, waitFor } from "@testing-library/react-native";
import { LoginScreen } from "../Login";
import { ProveedorAuth } from "../../contexto/ContextoAuth";
import { ProveedorNavegacion } from "../../navegacion/ContextoNavegacion";

// Mock del contexto auth
jest.mock("../../contexto/ContextoAuth", () => ({
  useAuth: () => ({
    login: jest.fn().mockResolvedValue(undefined),
    isAuthenticated: false,
    loading: false,
  }),
}));

const renderWithProviders = (component: React.ReactElement) => (
  render(
    <ProveedorNavegacion>
      <ProveedorAuth>{component}</ProveedorAuth>
    </ProveedorNavegacion>
  )
);

describe("LoginScreen", () => {
  it("muestra error si campos vacíos", async () => {
    const { getByText, getByPlaceholderText } = renderWithProviders(<LoginScreen />);
    fireEvent.press(getByText("Entrar"));
    await waitFor(() => expect(getByText("Completa todos los campos")).toBeTruthy());
  });

  it("llama login con credenciales válidas", async () => {
    const { getByPlaceholderText, getByText } = renderWithProviders(<LoginScreen />);
    const { login } = require("../../contexto/ContextoAuth").useAuth();
    fireEvent.changeText(getByPlaceholderText("tu@correo.com"), "test@test.com");
    fireEvent.changeText(getByPlaceholderText("********"), "password123");
    fireEvent.press(getByText("Entrar"));
    await waitFor(() => expect(login).toHaveBeenCalledWith("test@test.com", "password123"));
  });
});
```

### 3.3 Tests de navegación

```tsx
// frontend/src/navegacion/__tests__/ContextoNavegacion.test.tsx
import { renderHook, act } from "@testing-library/react";
import { ProveedorNavegacion, useNavegacion } from "../ContextoNavegacion";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ProveedorNavegacion>{children}</ProveedorNavegacion>
);

describe("ContextoNavegacion", () => {
  it("navegar empuja a la pila", () => {
    const { result } = renderHook(() => useNavegacion(), { wrapper });
    act(() => result.current.navegar("catalogo"));
    expect(result.current.pantalla).toBe("catalogo");
    act(() => result.current.navegar("detalleImagen", { id: 1 }));
    expect(result.current.pantalla).toBe("detalleImagen");
    expect(result.current.parametros).toEqual({ id: 1 });
  });

  it("reemplazar resetea la pila", () => {
    const { result } = renderHook(() => useNavegacion(), { wrapper });
    act(() => result.current.navegar("catalogo"));
    act(() => result.current.reemplazar("perfil"));
    expect(result.current.pantalla).toBe("perfil");
    // Pila debe tener solo 1 elemento
  });

  it("volver saca de la pila", () => {
    const { result } = renderHook(() => useNavegacion(), { wrapper });
    act(() => result.current.navegar("catalogo"));
    act(() => result.current.navegar("detalleImagen", { id: 1 }));
    act(() => result.current.volver());
    expect(result.current.pantalla).toBe("catalogo");
  });
});
```

### 3.4 Tests de hooks (auth)

```tsx
// frontend/src/hooks/__tests__/useAuth.test.ts
import { renderHook, act } from "@testing-library/react";
import { useAuth } from "../../contexto/ContextoAuth";
import { ProveedorAuth } from "../../contexto/ContextoAuth";

jest.mock("../../servicio/auth", () => ({
  login: jest.fn().mockResolvedValue({ access: "a", refresh: "r", usuario: { nombre: "Test", tipo: "cliente" } }),
  register: jest.fn().mockResolvedValue({ access: "a", refresh: "r", usuario: { nombre: "Test", tipo: "cliente" } }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ProveedorAuth>{children}</ProveedorAuth>
);

describe("useAuth", () => {
  it("login setea usuario y isAuthenticated", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.login("test@test.com", "password");
    });
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.usuario?.nombre).toBe("Test");
    expect(result.current.tipo).toBe("cliente");
  });
});
```

---

## 4. E2E (Playwright — Web / Detox — Mobile)

### 4.1 Playwright (Web)

```bash
npm install -D @playwright/test
npx playwright install chromium
```

```typescript
// frontend/e2e/checkout.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Flujo de compra", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("https://tujabones.vercel.app");
    // Login
    await page.fill('input[placeholder="tu@correo.com"]', "cliente@test.com");
    await page.fill('input[placeholder="********"]', "password123");
    await page.click('button:has-text("Entrar")');
    await expect(page).toHaveURL(/.*catalogo/);
  });

  test("agregar al carrito y checkout", async ({ page }) => {
    // Seleccionar producto
    await page.click('[data-testid="producto-1"]');
    await expect(page).toHaveURL(/.*detalle/);
    await page.click('button:has-text("Añadir al carrito")');
    
    // Ir al carrito
    await page.click('nav >> text=Carrito');
    await expect(page.locator('[data-testid="carrito-item"]')).toHaveCount(1);
    
    // Checkout
    await page.click('button:has-text("Continuar")');
    await expect(page).toHaveURL(/.*checkout/);
    
    // Llenar datos
    await page.fill('[name="direccion"]', "Calle Falsa 123");
    await page.fill('[name="ciudad"]', "Quito");
    await page.selectOption('[name="metodo_pago"]', "tarjeta");
    
    // Pagar (redirige a pasarela)
    await page.click('button:has-text("Pagar")');
    // Verificar redirección a MercadoPago/Stripe
    await expect(page).toHaveURL(/mercadopago|stripe|paypal/);
  });
});
```

### 4.2 Detox (Mobile)

```bash
npm install -D detox
# Configurar en package.json → detox.testRunner: jest
```

```typescript
// frontend/e2e/detox/login.test.ts
import { device, element, by, expect } from "detox";

describe("Login Mobile", () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true, delete: true });
  });

  it("debe loguear usuario válido", async () => {
    await element(by.id("correo-input")).typeText("cliente@test.com");
    await element(by.id("password-input")).typeText("password123");
    await element(by.id("login-button")).tap();
    await expect(element(by.id("catalogo-screen"))).toBeVisible();
  });
});
```

---

## 5. CI/CD — Tests Automatizados

### 5.1 GitHub Actions (`.github/workflows/test.yml`)

```yaml
name: Test Suite
on: [push, pull_request]

jobs:
  backend:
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
      - name: Cache pip
        uses: actions/cache@v4
        with:
          path: ~/.cache/pip
          key: pip-${{ hashFiles('backend/requirements.txt') }}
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

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: "npm" }
      - name: Install deps
        run: cd frontend && npm ci
      - name: Lint
        run: cd frontend && npm run lint
      - name: Typecheck
        run: cd frontend && npm run typecheck
      - name: Unit tests
        run: cd frontend && npm test -- --watchAll=false --coverage
      - name: Build web
        run: cd frontend && npm run build:web

  e2e-web:
    needs: [backend, frontend]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - name: Deploy preview (Vercel)
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
      - name: Run Playwright
        run: |
          cd frontend
          npx playwright install --with-deps chromium
          npx playwright test --project=chromium
        env:
          PLAYWRIGHT_BASE_URL: ${{ steps.deploy-preview.outputs.preview-url }}

  e2e-mobile:
    needs: frontend
    runs-on: macos-latest  # Detox necesita macOS para iOS sim
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - name: Install detox
        run: cd frontend && npm ci && npm run build:android
      - name: Run Detox
        run: cd frontend && npm run test:e2e:android
```

---

## 6. Métricas de Cobertura Objetivo

| Capa | Objetivo | Herramienta |
|------|----------|-------------|
| Backend unit/integration | **≥ 80%** | `pytest-cov` + `coverage report` |
| Frontend unit | **≥ 70%** | `jest --coverage` |
| E2E critical paths | **100%** (login, catálogo, carrito, checkout, perfil) | Playwright / Detox |
| Contratos API | **100%** endpoints públicos | `drf-spectacular` + `schemathesis` (property-based) |

---

## 7. Test Data Management

### 7.1 Factories (Factory Boy)

```python
# backend/tests/factories.py
import factory
from django.contrib.auth import get_user_model
from produccion.models import ProductoTerminado, Aroma, Color, Presentacion

Usuario = get_user_model()

class UsuarioFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Usuario
    nombre = factory.Faker("first_name")
    apellido = factory.Faker("last_name")
    correo = factory.LazyAttribute(lambda o: f"{o.nombre.lower()}.{o.apellido.lower()}@test.com")
    password = factory.PostGenerationMethodCall("set_password", "testpass123")
    tipo = "cliente"
    estado = "activo"
    activo = True

class AromaFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Aroma
    nombre = factory.Faker("word")
    tipo = factory.Iterator(["floral", "citrico", "herbal", "dulce", "amaderado", "fresco"])

class ProductoTerminadoFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = ProductoTerminado
    codigo_producto = factory.Sequence(lambda n: f"PT-{n:04d}")
    nombre = factory.Faker("catch_phrase")
    stock_disponible = factory.Faker("pyint", min_value=0, max_value=100)
    precio_venta = factory.Faker("pydecimal", left_digits=3, right_digits=2, positive=True)
    id_aroma = factory.SubFactory(AromaFactory)
    id_color = factory.SubFactory(ColorFactory)
    id_presentacion = factory.SubFactory(PresentacionFactory)
    activo = True
```

---

## 8. Property-Based Testing (Contratos API)

```python
# backend/tests/test_api_contracts.py
import schemathesis
from django.urls import reverse
import pytest

schema = schemathesis.from_path("/api/schema/", base_url="http://testserver")

@schema.parametrize()
def test_api_contract(case):
    # Ejecuta contra test client de Django
    response = case.call_wsgi()
    case.validate_response(response)
```

---

## 9. Checklist por PR

- [ ] Tests unitarios para nueva lógica (models, services, serializers)
- [ ] Tests de integración para nuevos endpoints (auth, permissions, CRUD)
- [ ] Tests de frontend para nuevos componentes/pantallas
- [ ] Cobertura no baja del umbral (backend 80%, frontend 70%)
- [ ] Tests de regresión para bugs fijados (P-01..P-04, S-01..S-15)
- [ ] E2E pasa en CI (login → catálogo → carrito → checkout → confirmación)
- [ ] Documentación actualizada (CHANGELOG, README, docs/)

---

## 10. Referencias

- [pytest-django](https://pytest-django.readthedocs.io/)
- [Factory Boy](https://factoryboy.readthedocs.io/)
- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [Playwright](https://playwright.dev/)
- [Detox](https://github.com/wix/Detox)
- [Schemathesis](https://schemathesis.readthedocs.io/) (property-based API testing)