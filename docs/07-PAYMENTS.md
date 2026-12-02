# Diseño de la Pasarela de Pagos — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **ADR:** [ADR-0003](adr/0003-pasarela-csharp.md) — Microservicio C# (ASP.NET Core)  
> **Prerrequisitos:** Fixes P-01..P-04, S-01, S-02 (ver [08-ROADMAP.md](08-ROADMAP.md))

---

## 1. Contexto y Objetivos

### Estado actual (Backend Django)
- `Pedido.estado_pago`: `pendiente|pagado|parcial|fallido|reembolsado`
- `Pago`: CRUD manual, **sin validación de monto/estado** (S-01, S-02)
- Cliente puede `POST /pagos/ {estado: "confirmado"}` → se marca pagado sin pagar

### Objetivo
Implementar **pasarela real** para:
- Tarjetas (Visa/Mastercard) → tokenización + 3D Secure
- PayPal / MercadoPago / Stripe → checkout hospedado
- Webhooks firmados (HMAC) para confirmación asíncrona
- Idempotencia (evitar doble cobro)
- Reembolsos vía API
- Conciliación automática (monto pedido = monto pagado)

---

## 2. Arquitectura (Django ↔ C#)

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

---

## 3. Contratos de API

### 3.1 Django → C# (Crear intención de pago)

```http
POST /api/payments/intents
Authorization: Bearer <service-token>  # API Key compartida
Content-Type: application/json
Idempotency-Key: <uuid-v4>  # Generado por Django por pedido

{
  "pedido_id": 123,
  "monto": "150.00",
  "moneda": "USD",
  "metodo_preferido": "tarjeta",  // opcional: tarjeta, paypal, mercadopago
  "return_url": "https://tujabones.vercel.app/checkout/resultado?pedido=123",
  "webhook_url": "https://payments.tujabones.com/api/webhooks/{provider}"
}
```

**Respuesta 201:**
```json
{
  "intent_id": "pay_abc123",
  "checkout_url": "https://checkout.mercadopago.com/...",  // o client_secret para Stripe
  "proveedor": "mercadopago",
  "expires_at": "2026-12-01T15:30:00Z"
}
```

### 3.2 C# → Django (Confirmación interna)

```http
POST /api/internal/pedidos/123/pagar
Authorization: HMAC-SHA256 <shared-secret>  # Header: X-Signature
Content-Type: application/json
Idempotency-Key: <mismo-del-intent>

{
  "intent_id": "pay_abc123",
  "provider_payment_id": "123456789",  // ID del proveedor (UNIQUE)
  "estado": "approved",  // approved | rejected | pending | refunded
  "monto": "150.00",
  "moneda": "USD",
  "metodo_pago": "tarjeta",
  "fecha_confirmacion": "2026-12-01T14:23:12Z",
  "payload_webhook": { ... }  // JSON crudo del proveedor para auditoría
}
```

**Respuesta 200:** Django actualiza `Pedido.estado_pago=pagado`, `Pago.estado=confirmado`, descuenta stock (atómico).

### 3.3 Webhooks Proveedor → C#

| Proveedor | Endpoint | Verificación |
|-----------|----------|--------------|
| MercadoPago | `POST /api/webhooks/mercadopago/` | `X-Signature` HMAC-SHA256 |
| PayPal | `POST /api/webhooks/paypal/` | `PayPal-Transmission-Sig` + cert |
| Stripe | `POST /api/webhooks/stripe/` | `Stripe-Signature` + `webhook_secret` |

---

## 4. Modelo de Datos (C# + Django)

### 4.1 Tablas C# (Payment Service)

```sql
-- payment_intent (C#)
CREATE TABLE payment_intent (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pedido_id       INTEGER NOT NULL,           -- FK lógico a Django
    monto           DECIMAL(10,2) NOT NULL,
    moneda          CHAR(3) NOT NULL DEFAULT 'USD',
    proveedor       VARCHAR(20) NOT NULL,       -- mercadopago|paypal|stripe
    provider_intent_id VARCHAR(100) UNIQUE,     -- ID del proveedor (preference_id, payment_intent_id)
    idempotency_key UUID NOT NULL UNIQUE,       -- Clave Django
    checkout_url    TEXT,
    client_secret   TEXT,                       -- Para Stripe Elements
    estado          VARCHAR(20) DEFAULT 'pending',  -- pending|succeeded|failed|canceled
    expires_at      TIMESTAMPTZ,
    creado_en       TIMESTAMPTZ DEFAULT NOW(),
    actualizado_en  TIMESTAMPTZ DEFAULT NOW()
);

-- payment_event (C#) — Auditoría inmutable de webhooks
CREATE TABLE payment_event (
    id                  BIGSERIAL PRIMARY KEY,
    intent_id           UUID REFERENCES payment_intent(id),
    provider_payment_id VARCHAR(100) NOT NULL UNIQUE,  -- ID del proveedor (idempotencia)
    tipo_evento         VARCHAR(50) NOT NULL,          -- payment.approved, payment.refunded, etc.
    estado_proveedor    VARCHAR(50) NOT NULL,          -- Estado crudo del proveedor
    payload_json        JSONB NOT NULL,                -- Webhook crudo
    firma_valida        BOOLEAN NOT NULL,
    procesado_en        TIMESTAMPTZ DEFAULT NOW()
);

-- refund (C#)
CREATE TABLE refund (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    intent_id           UUID REFERENCES payment_intent(id),
    provider_refund_id  VARCHAR(100) UNIQUE,
    monto               DECIMAL(10,2) NOT NULL,
    motivo              VARCHAR(100),
    estado              VARCHAR(20) DEFAULT 'pending',
    creado_en           TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.2 Cambios en Django (ventas)

```python
# backend/ventas/models.py (añadir a Pago)
class Pago(models.Model):
    # ... existentes ...
    
    # Nuevos para pasarela real
    provider = models.CharField(max_length=20, choices=[
        ('mercadopago', 'MercadoPago'), ('paypal', 'PayPal'), ('stripe', 'Stripe')
    ], blank=True, default="")
    provider_payment_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    idempotency_key = models.UUIDField(null=True, blank=True)
    estado_provider = models.CharField(max_length=50, blank=True, default="")
    payload_webhook = models.JSONField(null=True, blank=True)
    fecha_confirmacion = models.DateTimeField(null=True, blank=True)
```

---

## 5. Flujo Detallado (Secuencia)

```mermaid
sequenceDiagram
    autonumber
    participant U as 👤 Usuario
    participant FE as 📱 Expo App
    participant DJ as 🐍 Django
    participant CS as 💠 C# Payments
    participant PG as 💳 Proveedor (MP/PP/Stripe)

    U->>FE: Confirma compra
    FE->>DJ: POST /pedidos/ {items[]}
    DJ->>DJ: Recalcula total desde BD
    DJ->>DJ: Crea Pedido(estado_pago=pendiente) + Pago(estado=pendiente, idempotency_key=uuid)
    DJ-->>FE: {pedido_id, total: 150.00}

    FE->>DJ: POST /pedidos/123/checkout/ + Idempotency-Key
    DJ->>CS: POST /payments/intents {pedido_id, monto, idempotency_key}
    CS->>PG: Crear preferencia/intent
    PG-->>CS: {checkout_url / client_secret, provider_payment_id}
    CS-->>DJ: {intent_id, checkout_url}
    DJ-->>FE: {checkout_url}

    FE->>PG: Redirección / SDK tarjeta
    PG->>U: Formulario pago (3D Secure, etc.)
    U->>PG: Paga
    PG->>CS: Webhook firmado (HMAC)
    CS->>CS: Verifica firma + Idempotency-Key + provider_payment_id UNIQUE
    CS->>DJ: POST /internal/pedidos/123/pagar (HMAC)
    DJ->>DJ: transaction.atomic(): Pago.estado=confirmado, Pedido.estado_pago=pagado, stock -= items
    DJ-->>CS: 200 OK
    CS-->>PG: 200 OK

    FE->>DJ: GET /pedidos/123/ (polling / redirect return_url)
    DJ-->>FE: {estado_pago: "pagado", estado: "confirmado"}
    FE-->>U: "Pago aprobado ✅"
```

---

## 6. Idempotencia y Concurrencia

| Punto | Clave | Garantía |
|-------|-------|----------|
| **Django → C#** | `Idempotency-Key` (UUID por intento) | `payment_intent.idempotency_key UNIQUE` → reintentos seguros |
| **Proveedor → C#** | `provider_payment_id` | `payment_event.provider_payment_id UNIQUE` → webhooks duplicados ignorados |
| **C# → Django** | `Idempotency-Key` + HMAC | Django verifica HMAC + procesa una sola vez |
| **Stock** | `select_for_update()` | `PedidoViewSet.perform_update` + `VentaViewSet.perform_create` con `select_for_update(nowait=True)` |

---

## 7. Proveedores Soportados

| Proveedor | Checkout | Webhook | SDK C# | Notas |
|-----------|----------|---------|--------|-------|
| **MercadoPago** | Hosted (redirect) | `payment.updated` | `MercadoPago.SDK` | ✅ LatAm, cuotas, PIX |
| **PayPal** | Smart Buttons / Hosted | `PAYMENT.CAPTURE.COMPLETED` | `PayPalCheckoutSdk` | ✅ Internacional |
| **Stripe** | Stripe.js Elements / Hosted | `payment_intent.succeeded` | `Stripe.net` | ✅ Mejor DX, 3DS automático |

**Recomendación inicial:** **MercadoPago** (mercado local, checkout hosted simple, webhook HMAC estándar).

---

## 8. Seguridad

| Control | Implementación |
|---------|----------------|
| **Nunca recibir tarjetas** | Checkout hospedado / Stripe.js → tokenización en cliente |
| **HMAC inter-servicio** | `X-Signature: sha256=<hmac(secret, body)>` verificado en ambos lados |
| **Verificación webhook** | Validar firma + timestamp (replay attack < 5 min) |
| **Idempotencia** | `UNIQUE` constraints + `INSERT ... ON CONFLICT DO NOTHING` |
| **Monto** | **Solo Django calcula** → C# recibe monto, no lo recalcula |
| **PCI-DSS** | C# no almacena PAN; solo `provider_payment_id`, `token` |
| **Secrets** | `MERCADOPAGO_ACCESS_TOKEN`, `WEBHOOK_SECRET`, `DJANGO_HMAC_KEY` en env vars (no en repo) |
| **Rate limiting** | `payment` scope 30/min en Django; 100/min en C# |

---

## 9. Testing de Pagos

### 9.1 Unit (C#)
```csharp
// Tests/PaymentServiceTests.cs
[Fact]
public async Task CrearIntent_ConIdempotencyKey_Duplicada_RetornaExistente() {
    var key = Guid.NewGuid();
    await _service.CreateIntentAsync(dto with { IdempotencyKey = key });
    var result = await _service.CreateIntentAsync(dto with { IdempotencyKey = key });
    Assert.Equal(result.IntentId, first.IntentId); // Mismo intent
}
```

### 9.2 Integración (Django + C# Mock)
```python
# backend/ventas/tests/test_payments.py
@responses.activate
def test_checkout_crea_intent_y_redirige(api_client, pedido_con_items):
    responses.post(
        "http://payments-api/api/payments/intents",
        json={"intent_id": "pay_test", "checkout_url": "https://mp.com/checkout/123"},
        status=201,
    )
    resp = api_client.post(f"/api/ventas/pedidos/{pedido_con_items.id_pedido}/checkout/")
    assert resp.status_code == 200
    assert "checkout_url" in resp.data
    assert resp.data["checkout_url"] == "https://mp.com/checkout/123"
```

### 9.3 Webhook Simulation
```python
@responses.activate
def test_webhook_mercadopago_aprobado_actualiza_pedido():
    # Firmar payload como lo haría MP
    payload = {"type": "payment", "data": {"id": "123456789"}}
    signature = hmac.new(settings.MP_WEBHOOK_SECRET.encode(), json.dumps(payload).encode(), hashlib.sha256).hexdigest()
    
    responses.post(
        "http://django/api/internal/pedidos/1/pagar",
        status=200,
    )
    
    client.post(
        "/api/webhooks/mercadopago/",
        data=json.dumps(payload),
        content_type="application/json",
        HTTP_X_SIGNATURE=signature,
    )
    # Verificar pedido.estado_pago = 'pagado'
```

### 9.4 E2E (Playwright + MercadoPago Sandbox)
```typescript
// frontend/e2e/payment-mercadopago.spec.ts
test("flujo completo con MercadoPago Sandbox", async ({ page }) => {
  // ... login, carrito, checkout ...
  await page.click('button:has-text("Pagar con MercadoPago")');
  // Redirige a sandbox.mercadopago.com
  await expect(page).toHaveURL(/sandbox\.mercadopago/);
  // Usuario de prueba: TEST_USER_XXXX / password
  await page.fill('#email', 'test_user_123@test.com');
  await page.fill('#password', 'test_password');
  await page.click('button[type=submit]');
  // Seleccionar tarjeta de prueba (aprobada)
  await page.click('label:has-text("Tarjeta de crédito")');
  await page.fill('#cardNumber', '5031 7557 3453 0604'); // Visa aprobada
  await page.fill('#expirationDate', '12/28');
  await page.fill('#securityCode', '123');
  await page.click('button:has-text("Pagar")');
  // Redirige a return_url
  await expect(page).toHaveURL(/checkout\/resultado/);
  // Verificar confirmación en app
  await expect(page.locator('[data-testid="confirmacion"]')).toContainText("Pago aprobado");
});
```

---

## 10. Monitoreo y Alertas

| Métrica | Alerta | Acción |
|---------|--------|--------|
| `payment_intent.created` > `payment_intent.succeeded` (gap > 30 min) | ⚠️ Warning | Revisar carritos abandonados |
| Webhook `signature_invalid` > 5/min | 🔴 Critical | Posible ataque / config error |
| `provider_payment_id` duplicate rate > 1% | ⚠️ Warning | Reintentos mal manejados |
| Stock negativo detectado | 🔴 Critical | Race condition → rollback + alerta |
| `payment_intent.expired` sin pago | 📊 Info | Métrica de conversión |

---

## 11. Checklist de Implementación

### Fase 0 — Prerrequisitos (Bloquean todo)
- [ ] **P-01:** Login devuelve `usuario` (CustomTokenObtainPairSerializer)
- [ ] **P-02:** Register devuelve `{access, refresh, usuario}` sin `tipo`
- [ ] **P-03:** Refresh rotation + blacklist activados
- [ ] **P-04:** Catalogo usa `data.results`
- [ ] **S-01:** `MeView.put` usa `PerfilSerializer` (sin `tipo/estado/activo`)
- [ ] **S-02:** `RegisterSerializer` sin `tipo` (hardcode `'cliente'`)
- [ ] **S-03:** `FormulaProductoViewSet` con `IsFabril`
- [ ] **S-04:** Login valida `usuario.activo` y `estado='activo'`
- [ ] **S-05:** Throttling `auth` 10/min, `register` 5/min
- [ ] Carrito real con Zustand + persistencia
- [ ] Checkout crea `Pedido` + `Carrito` en Django (recalcula precios)

### Fase 1 — C# Payment Service (MVP: MercadoPago)
- [ ] Repo `stefany-payments-csharp` / `dotnet new webapi`
- [ ] EF Core + Npgsql → Neon (schema `payments`)
- [ ] `PaymentIntentController` + `MercadoPagoClient`
- [ ] Webhook endpoint `/api/webhooks/mercadopago/` con HMAC
- [ ] Idempotencia: `provider_payment_id UNIQUE` + `idempotency_key`
- [ ] Endpoint interno `POST /internal/pedidos/{id}/pagar` (HMAC Django)
- [ ] Tests unitarios + integración (mock MP)
- [ ] Deploy Render Free (Docker) + variables de entorno

### Fase 2 — Integración Django
- [ ] `PaymentService.crear_intent(pedido)` → llama a C#
- [ ] `PedidoViewSet.checkout` action personalizada
- [ ] Endpoint interno `/internal/pedidos/{id}/pagar` (verify HMAC + actualiza)
- [ ] `select_for_update()` en descuento de stock
- [ ] Migración: campos nuevos en `Pago` (provider, provider_payment_id, idempotency_key, payload_webhook, fecha_confirmacion)

### Fase 3 — Frontend
- [ ] `servicio/pagos.ts`: `crearCheckout()`, `consultarEstado()`
- [ ] `CheckoutScreen`: selector método, botón → redirección `checkout_url`
- [ ] `ConfirmacionScreen`: polling `GET /pedidos/{id}/` hasta `estado_pago=pagado`
- [ ] Manejo de errores: `rejected` → reintento, `pending` → espera

### Fase 4 — Operación
- [ ] Conciliación diaria (Django `Pago` vs C# `payment_event` vs Proveedor)
- [ ] Reembolsos: `POST /api/payments/{intent_id}/refund` → C# llama proveedor
- [ ] Alertas: webhook firmas inválidas, intents expirados, stock negativo
- [ ] Documentar runbook de incidentes de pago

---

## 12. Referencias

- [MercadoPago API Reference](https://www.mercadopago.com.ar/developers/es/reference)
- [PayPal Checkout SDK](https://developer.paypal.com/docs/checkout/)
- [Stripe Payment Intents](https://stripe.com/docs/payments/payment-intents)
- [ASP.NET Core Minimal APIs](https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis)
- [EF Core + Npgsql](https://www.npgsql.org/efcore/)
- [OWASP Payment Processing](https://cheatsheetseries.owasp.org/cheatsheets/Payment_Processing_Cheat_Sheet.html)