# Modelo de Datos — ERP TiendaSoap

> **Versión:** 0.8.0 | **Fecha:** 2026-12-01  
> **Motor:** PostgreSQL 15+ | **BD:** `TiendaSoap`  
> **Fuente:** `backend/database/Erp_TiendaSoap.sql` + migraciones Django  
> ⚠️ **Doble fuente de verdad:** migraciones Django son la fuente canónica para deploy

---

## 1. Diagrama Entidad-Relación (Mermaid)

```mermaid
erDiagram
    USUARIO ||--o{ PEDIDO : realiza
    USUARIO ||--o{ HISTORIAL_NAVEGACION : genera
    USUARIO ||--o{ PAGO : registra
    
    PEDIDO ||--o{ CARRITO : contiene
    PEDIDO ||--|| VENTA : genera
    PEDIDO ||--o{ PAGO : registra
    PEDIDO ||--o{ ENVIO : envia
    
    CARRITO }|--|| PRODUCTO_TERMINADO : referencia
    VENTA ||--o{ DETALLE_VENTA : detalla
    DETALLE_VENTA }|--|| PRODUCTO_TERMINADO : referencia
    
    PRODUCTO_TERMINADO ||--o{ FORMULA_PRODUCTO : compone
    FORMULA_PRODUCTO }|--|| MATERIA_PRIMA : usa
    
    MATERIA_PRIMA ||--o{ STOCK_MATERIA_PRIMA : lotea
    MATERIA_PRIMA ||--o{ MOVIMIENTO_STOCK : mueve
    MATERIA_PRIMA ||--o{ DETALLE_COMPRA : compra
    
    PROVEEDOR ||--o{ COMPRA : provee
    COMPRA ||--o{ DETALLE_COMPRA : detalla
    
    ORDEN_PRODUCCION ||--o{ DETALLE_PRODUCCION : produce
    DETALLE_PRODUCCION }|--|| PRODUCTO_TERMINADO : genera
    ORDEN_PRODUCCION }|--|| FORMULA_PRODUCTO : sigue
```

---

## 2. Diccionario de Tablas (24 tablas)

### 2.1 Auth & Usuarios (`core`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `usuario` | `id_usuario` | Usuario custom (AbstractBaseUser), `correo` = USERNAME_FIELD, `tipo` (cliente/fabril), `estado`, `activo` |
| `objectstorage` | `id_archivo` | Catálogo imágenes R2: `clave_r2`, `url_publica`, `grupo`, `orden`, `tipo_contenido`, `tamano_bytes` |

### 2.2 Inventario (`inventario`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `categoria` | `id_categoria` | Clasificación materias primas |
| `materia_prima` | `id_materia_prima` | Insumos: `nombre`, `unidad_medida`, `stock_minimo`, `stock_maximo`, `precio_promedio`, `activo` |
| `stock_materia_prima` | `id_stock_materia_prima` | Lotes: `lote`, `cantidad_disponible`, `cantidad_reservada`, `fecha_vencimiento`, `estado`, `ubicacion` |
| `movimiento_stock` | `id_movimiento` | Entradas/salidas: `tipo` (entrada/salida/ajuste/merma), `cantidad`, `motivo`, `fecha` |

### 2.3 Compras (`compras`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `proveedor` | `id_proveedor` | `nombre`, `ruc_ci`, `contacto`, `telefono`, `email`, `direccion`, `activo` |
| `compra` | `id_compra` | `numero_factura`, `fecha_compra`, `subtotal`, `iva`, `total`, `estado`, `id_proveedor` FK |
| `detalle_compra` | `id_detalle_compra` | `id_compra`, `id_materia_prima`, `cantidad`, `precio_unitario`, `descuento_unitario`, `subtotal` |

### 2.4 Producción (`produccion`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `aroma` | `id_aroma` | Catálogo aromas (seed migración 0004) |
| `color` | `id_color` | Catálogo colores |
| `presentacion` | `id_presentacion` | Catálogo presentaciones (peso, tipo) |
| `producto_terminado` | `id_producto` | `codigo_producto`, `nombre`, `stock_disponible`, `precio_venta`, `activo`, `id_aroma`, `id_color`, `id_presentacion` FKs |
| `formula_producto` | `id_formula` | Receta: `id_producto`, `id_materia_prima`, `cantidad`, `unidad_medida`, `es_principal` |
| `orden_produccion` | `id_orden` | `numero_orden`, `fecha_inicio`, `fecha_fin_estimada`, `cantidad_producir`, `estado`, `id_formula` FK |
| `detalle_produccion` | `id_detalle_produccion` | `id_orden`, `id_producto`, `cantidad_real`, `merma`, `costo_total`, `estado` |

### 2.5 Ventas / E-commerce (`ventas`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `pedido` | `id_pedido` | `numero_pedido` (unique), `id_usuario` FK, `fecha_pedido`, `estado`, `metodo_pago`, `estado_pago`, `subtotal`, `descuento`, `iva`, `envio`, `total`, `observaciones`, `direccion_envio`, `contacto_envio`, `activo`, `stock_descontado` |
| `carrito` | `id_carrito` | `id_pedido` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario` (unique `id_pedido`,`id_producto`) |
| `venta` | `id_venta` | `id_pedido` OneToOne, `fecha_venta`, `total_venta`, `tipo_venta` (online/presencial/whatsapp/instagram), `vendedor`, `canal_venta`, `observaciones`, `activo` |
| `detalle_venta` | `id_detalle_venta` | `id_venta` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario`, `costo_unitario` |
| `pago` | `id_pago` | `id_pedido` FK, `fecha_pago`, `metodo_pago`, `referencia`, `monto`, `estado`, `comprobante_url`, `observaciones` |
| `envio` | `id_envio` | `id_pedido` FK, `direccion`, `ciudad`, `telefono_contacto`, `tipo_envio`, `costo_envio`, `fecha_envio`, `fecha_entrega_estimada`, `fecha_entrega_real`, `estado`, `tracking_number`, `observaciones` |
| `historial_navegacion` | `id_historial` | `id_usuario` FK, `id_producto` FK, `sesion_id`, `fecha_visita` |

---

## 3. ENUMs (23 definidos en PostgreSQL)

| Enum | Valores | Usado en |
|------|---------|----------|
| `estado_usuario` | `activo`, `inactivo`, `bloqueado` | `usuario.estado` |
| `tipo_usuario` | `cliente`, `fabril` | `usuario.tipo` |
| `estado_pedido` | `pendiente`, `confirmado`, `en_proceso`, `listo`, `enviado`, `entregado`, `cancelado` | `pedido.estado` |
| `metodo_pago` | `efectivo`, `transferencia`, `paypal`, `tarjeta`, `datafono` | `pedido.metodo_pago`, `pago.metodo_pago` |
| `estado_pago_pedido` | `pendiente`, `pagado`, `parcial`, `fallido`, `reembolsado` | `pedido.estado_pago` |
| `estado_pago` | `confirmado`, `pendiente`, `fallido`, `reembolsado` | `pago.estado` |
| `tipo_venta` | `online`, `presencial`, `whatsapp`, `instagram` | `venta.tipo_venta` |
| `tipo_envio` | `retiro`, `domicilio`, `correo`, `mensajeria` | `envio.tipo_envio` |
| `estado_envio` | `pendiente`, `enviado`, `entregado`, `cancelado`, `devuelto` | `envio.estado` |
| `tipo_movimiento` | `entrada`, `salida`, `ajuste`, `merma` | `movimiento_stock.tipo` |
| `estado_stock` | `disponible`, `reservado`, `vencido`, `merma` | `stock_materia_prima.estado` |
| `estado_compra` | `pendiente`, `recibida`, `facturada`, `cancelada` | `compra.estado` |
| `estado_orden` | `planificada`, `en_proceso`, `completada`, `cancelada` | `orden_produccion.estado` |
| `estado_detalle_produccion` | `pendiente`, `en_proceso`, `completado`, `cancelado` | `detalle_produccion.estado` |
| `tipo_categoria` | `base`, `aroma`, `colorante`, `aditivo`, `envase`, `etiqueta` | `categoria.tipo` |
| `unidad_medida` | `kg`, `g`, `l`, `ml`, `unidad`, `metro` | `materia_prima.unidad_medida`, `stock...`, `formula...` |
| `tipo_presentacion` | `barra`, `liquido`, `polvo`, `kit`, `vela` | `presentacion.tipo` |
| `tipo_aroma` | `floral`, `citrico`, `herbal`, `dulce`, `amaderado`, `fresco` | `aroma.tipo` |
| `tipo_color` | `natural`, `sintetico`, `mineral`, `organico` | `color.tipo` |

---

## 4. Relaciones Clave & Reglas de Negocio

### 4.1 Pedido → Carrito → ProductoTerminado
- `Pedido` 1:N `Carrito` (items del pedido)
- `Carrito` N:1 `ProductoTerminado` (precio copiado al momento → **snapshot**)
- **Regla:** `precio_unitario` en `Carrito` se fija al agregar; cambios posteriores en `ProductoTerminado.precio_venta` no afectan pedidos existentes.

### 4.2 Pedido → Venta (OneToOne)
- Al confirmar pedido (`estado=confirmado`), se crea `Venta` + `DetalleVenta` copiando items del carrito.
- `Venta` congela precios y costos (`costo_unitario` en `DetalleVenta`) para contabilidad.

### 4.3 Descuento de Stock (Atómico)
```python
# En PedidoViewSet.perform_update y VentaViewSet.perform_create
with transaction.atomic():
    for item in pedido.carrito.all():
        prod = item.id_producto
        prod.stock_disponible -= item.cantidad
        prod.save()
    pedido.stock_descontado = True
    pedido.save()
```
⚠️ **Riesgo:** Sin `select_for_update()` → **race condition** (sobreventa) bajo concurrencia.

### 4.4 Pagos
- `Pedido` tiene `estado_pago` (agregado) + `Pago` (detalle individual)
- **Inconsistencia posible:** `pedido.estado_pago='pagado'` pero `pago.estado='fallido'`
- **Regla propuesta:** `Pago` es source of truth; `Pedido.estado_pago` se deriva via signal/trigger.

### 4.5 Compras → Stock
- `Compra` + `DetalleCompra` → al recibir (`estado=recibida`), crea `StockMateriaPrima` (lote) + `MovimientoStock` (entrada).

### 4.6 Producción → Stock
- `OrdenProduccion` consume `StockMateriaPrima` (salida) + genera `DetalleProduccion` (entrada `ProductoTerminado`).

---

## 5. Migraciones Django vs Dump SQL

| Aspecto | `Erp_TiendaSoap.sql` | Migraciones Django |
|---------|---------------------|-------------------|
| ENUMs | 23 `CREATE TYPE` nativos | `CharField(choices=...)` → `varchar` + check constraint |
| Triggers | `set_fecha_actualizacion` | `auto_now_add` / `auto_now` en modelos |
| FKs | `ON DELETE CASCADE/RESTRICT` | `on_delete=models.CASCADE/RESTRICT` |
| Índices | Explícitos (`CREATE INDEX`) | `Meta.indexes` + automáticos PK/FK |
| Seed data | `INSERT` en SQL | `migrations.RunPython` (0004_seed_catalogos) |

**Decisión:** **Migraciones Django = fuente canónica**. El `.sql` es referencia histórica / para restore manual. En deploy: `python manage.py migrate` únicamente.

---

## 6. Seed Data (Migración 0004)

```python
# produccion/migrations/0004_seed_catalogos.py
Aromas: Floral, Cítrico, Herbal, Dulce, Amaderado, Fresco
Colores: Natural, Sintético, Mineral, Orgánico
Presentaciones: Barra 50g, Barra 75g, Barra 100g, Kit Animalitos, Kit Huellitas, Vela 200g
Categorías: Base, Aroma, Colorante, Aditivo, Envase, Etiqueta
```

---

## 7. Consultas Comunes (Patrones ORM)

### Pedido con items y producto (evitar N+1)
```python
Pedido.objects.select_related('id_usuario').prefetch_related(
    'carrito__id_producto__id_aroma',
    'carrito__id_producto__id_color',
    'carrito__id_producto__id_presentacion'
).get(id_pedido=12)
```

### Stock disponible real (disponible - reservado)
```python
StockMateriaPrima.objects.filter(estado='disponible').aggregate(
    total=Sum(F('cantidad_disponible') - F('cantidad_reservada'))
)
```

### Ventas por período con totales
```python
Venta.objects.filter(fecha_venta__range=[ini, fin]).aggregate(
    total=Sum('total_venta'),
    count=Count('id_venta')
)
```

---

## 8. Backups & Restore

| Método | Frecuencia | Retención | Ubicación |
|--------|------------|-----------|-----------|
| `pg_dump` (manual) | Semanal | 4 semanas | `backend/database/backups/` |
| Neon Instant Restore | Continuo | 6 horas (Free) | Neon Console |
| Neon Snapshot | Manual | 1 (Free) | Neon Console |

> **En producción:** automatizar `pg_dump` via cron/GitHub Actions → subir a R2/S3.

---

## 9. Esquema Visual (dbdiagram.io)

```dbml
// Copia esto en https://dbdiagram.io/d para ver diagrama interactivo
Table usuario {
  id_usuario integer [pk, increment]
  nombre varchar(100)
  apellido varchar(100) [null]
  correo varchar(254) [unique]
  telefono varchar(20) [null]
  direccion text [null]
  ciudad varchar(50) [null]
  fecha_registro timestamp [default: `now()`]
  tipo varchar(20) [default: 'cliente', note: 'cliente|fabril']
  estado varchar(20) [default: 'activo']
  is_staff boolean [default: false]
  activo boolean [default: true]
}

Table pedido {
  id_pedido integer [pk, increment]
  numero_pedido varchar(20) [unique, default: '']
  id_usuario integer [ref: > usuario.id_usuario, not null]
  fecha_pedido timestamp [default: `now()`]
  estado varchar(20) [default: 'pendiente']
  metodo_pago varchar(20) [default: 'efectivo']
  estado_pago varchar(20) [default: 'pendiente']
  subtotal decimal(10,2) [default: 0]
  descuento decimal(10,2) [default: 0]
  iva decimal(10,2) [default: 0]
  envio decimal(10,2) [default: 0]
  total decimal(10,2) [default: 0]
  observaciones text [default: '']
  direccion_envio text [default: '']
  contacto_envio varchar(100) [default: '']
  activo boolean [default: true]
  stock_descontado boolean [default: false]
}

// ... resto de tablas abreviado
```

---

## 10. Próximos Cambios Planeados

| Cambio | Tabla(s) | Motivo |
|--------|----------|--------|
| `payment_intent` (nueva) | — | Pasarela C# (ADR-0003) |
| `payment_event` (nueva) | — | Webhooks idempotentes |
| `refund` (nueva) | — | Reembolsos API |
| `pago.provider_payment_id` UNIQUE | `pago` | Idempotencia |
| `pago.idempotency_key` UNIQUE | `pago` | Evitar doble cobro |
| `pedido.estado_pago` → trigger/derived | `pedido`, `pago` | Consistencia automática |