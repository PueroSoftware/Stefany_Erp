# ADR-0003: Pasarela de pago como microservicio C# (ASP.NET Core)

- **Fecha:** 2026-12-01
- **Estado:** Propuesto
- **Autor:** José Puero

## Contexto

El módulo `ventas` tiene:
- `Pedido` con `estado_pago` (pendiente/pagado/parcial/fallido/reembolsado)
- `Pago` con `metodo_pago` (efectivo/transferencia/paypal/tarjeta/datafono), `estado`, `referencia`, `monto`
- **Hoy:** solo CRUD manual. El cliente puede hacer `POST /pagos/ {estado: "confirmado"}` y marcarse pagado sin pagar (S-01, S-02).

Se necesita **pasarela real** para:
- Tarjetas (Visa/Mastercard) → tokenización, 3D Secure
- PayPal / MercadoPago / Stripe → checkout hospedado o SDK
- Webhooks firmados (HMAC) para confirmación asíncrona
- Idempotencia (evitar doble cobro)
- Reembolsos vía API
- Conciliación automática (monto pedido = monto pagado)

Opciones:
1. **Todo en Django** (librerías: `stripe`, `paypalrestsdk`, `mercadopago`)
2. **Microservicio C# (ASP.NET Core)** + Django
3. **Servicio externo** (PayPal Checkout, MercadoPago Checkout Pro) sin backend propio

## Decisión (propuesta)

**Opción 2: Microservicio C# (ASP.NET Core) dedicado a pagos.**

Arquitectura:
```
┌─────────────┐     HTTPS + API Key      ┌──────────────────┐
│   Django    │ ────────────────────────► │  C# Payment API  │
│  (ventas)   │ ◄──────────────────────── │  (ASP.NET Core)  │
└─────────────┘   Webhook firmado (HMAC)  └────────┬─────────┘
                                                    │
                              ┌─────────────────────┼─────────────────────┐
                              ▼                     ▼                     ▼
                        ┌──────────┐          ┌──────────┐          ┌──────────┐
                        │MercadoPago│          │  PayPal  │          │  Stripe  │
                        └──────────┘          └──────────┘          └──────────┘
```

### Contrato mínimo C# API

```http
POST   /api/payments/intents      # Crear intención → {intent_id, checkout_url}
POST   /api/webhooks/{provider}   # Webhook firmado (idempotente)
GET    /api/payments/{intent_id}  # Consultar estado
POST   /api/payments/{id}/refund  # Reembolso
```

### Reglas de oro

1. **Una tabla, un escritor:**
   - Django escribe: `pedido`, `pago` (estado final), `carrito`, `detalle_venta`
   - C# escribe: `payment_intent`, `payment_event`, `refund`
   - **Nunca** los dos la misma tabla

2. **El monto lo decide Django:**
   - Frontend envía `pedido_id` + items
   - Django recalcula desde `ProductoTerminado.precio_venta`
   - Django llama a C# con `monto_calculado`

3. **Idempotencia obligatoria:**
   - `payment_intent.idempotency_key` UNIQUE
   - `payment_event.provider_payment_id` UNIQUE
   - Webhook: verificar firma HMAC + procesar una sola vez

4. **Checkout hospedado (no PCI):**
   - C# redirige al checkout del proveedor (URL)
   - Usuario paga en dominio del proveedor
   - Proveedor llama a webhook C# → C# notifica a Django

## Consecuencias

### Positivas
- **Separación de responsabilidades (SRP):** Django = negocio/ERP; C# = pagos/integración
- **Aislamiento de riesgo:** bugs en pagos no tumban el ERP; actualizaciones de SDKs en C# sin tocar Django
- **Aprendizaje:** stack .NET real (DI, EF Core, minimal APIs, health checks)
- **Escalabilidad:** C# puede escalar independientemente (más instancias solo para picos de pago)
- **Observabilidad:** logs, métricas, tracing dedicados a pagos
- **Testing:** mocks de proveedores en C# sin ensuciar tests de Django

### Negativas
- **Complejidad operativa:** 2 servicios para deployar, monitorizar, versionar
- **Latencia extra:** Django → C# → Proveedor (1-2 hops HTTP)
- **Consistencia eventual:** `pedido.estado_pago` se actualiza vía webhook (no transacción ACID única)
- **DevEx:** dos `docker-compose`, dos pipelines, dos `.env`
- **Seguridad duplicada:** API Keys, HMAC secrets, JWT inter-servicio en ambos lados

### Mitigaciones
- **Contrato versionado:** OpenAPI compartido (`docs/api/payments.yaml`)
- **Tests de contrato:** Pact o `requests-mock` en Django + `WireMock` en C#
- **Idempotencia + reintentos:** exponencial backoff en webhooks (MercadoPago reintenta 8x en 24h)
- **Health checks:** `/health` en ambos; Django verifica C# antes de crear intent
- **Feature flag:** `PAYMENTS_ENABLED=false` → modo "solo registro manual" (actual)

## Hosting gratis para C# (verificado nov-2026)

| Plataforma | Free real | Duerme | Webhooks 24/7 | Veredicto |
|------------|-----------|--------|---------------|-----------|
| **Oracle Cloud Always Free** | 4 OCPU ARM + 24 GB | ❌ No | ✅ Sí | 🥇 **Mejor para producción** (requiere VM + Docker + Caddy) |
| **Render Free** | 512 MB, 0.1 CPU | ✅ 15 min | ⚠️ Cold start 30-60s | 🥈 Fácil; acceptable con reintentos |
| **MonsterASP Free** | 256 MB, IIS | ⚠️ | HTTPS a pedido | Solo si cero Docker |
| **Azure F1** | 60 CPU-min/día | ✅ Sin Always On | ❌ Se agota | Solo demo |

**Recomendación:**
- **Demo/académico:** Render Free (Docker, 10 min deploy)
- **Producción real:** Oracle Always Free (siempre despierto) o pagar $5-7/mes (Render Starter / Fly.io / Railway)

## Alternativas rechazadas

| Opción | Por qué no |
|--------|------------|
| **Todo en Django** | Funciona, pero acopla SDKs de pagos al ERP; harder to test; un bug en Stripe rompe ventas; menos aprendizaje |
| **Solo checkout hospedado (sin C#)** | Django llama directo a MercadoPago/Stripe → webhook en Django. Simplifica ops pero mezcla responsabilidades. Viable para MVP. |
| **Rewrite todo en C#** | 5 apps Django funcionales + tests + admin. No justificado. |

## Próximos pasos (si se acepta)

1. [ ] Crear repo `stefany-payments-csharp` (o carpeta `payments/` en monorepo)
2. [ ] `dotnet new webapi -n Payments.Api --framework net8.0`
3. [ ] EF Core + Npgsql → mismas tablas `payment_intent`, `payment_event` en Neon
4. [ ] Implementar `MercadoPagoClient` (SDK oficial) + `PayPalClient`
5. [ ] Webhook endpoint con verificación HMAC + idempotencia
6. [ ] Django: `PaymentService.crear_intent(pedido)` → llama a C#
7. [ ] Django: endpoint interno `/internal/pedidos/{id}/pagar` (HMAC compartido) para que C# confirme
8. [ ] Frontend: `servicio/pagos.ts` → `crearCheckout()`, `consultarEstado()`
9. [ ] Deploy C# en Render Free (Docker) + Neon compartido
10. [ ] Tests de contrato + integración end-to-end

## Referencias
- `docs/07-PAYMENTS.md` (diseño detallado)
- `docs/08-ROADMAP.md` (P-01..P-04 prerequisitos)
- `docs/05-SECURITY.md` (S-01, S-02 bloquean pagos reales)
- `backend/ventas/models.py` (`Pedido`, `Pago`)
- `backend/ventas/views.py` (`PagoViewSet`, `PedidoViewSet.perform_update`)