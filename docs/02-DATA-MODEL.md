# Modelo de Datos — ERP TiendaSoap

> **Versión:** 0.9.0 | **Fecha:** 2026-12-04  
> **Motor:** PostgreSQL 16 (Docker) | **BD:** `TiendaSoap`  
> **Fuente canónica:** migraciones Django (`backend/*/migrations/`)  
> **Radiografía actual:** `backend/database/Erp_TiendaSoap.sql` (generado con `pg_dump --schema-only`)  
> **Estado:** ✅ 39 tablas, 144 índices, 6 CHECK constraints, 8 GENERATED columns, 19 migraciones aplicadas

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
    MATERIA_PRIMA ||--o{ MERMA_STOCK : detecta
    
    PROVEEDOR ||--o{ COMPRA_MATERIA_PRIMA : provee
    COMPRA_MATERIA_PRIMA ||--o{ DETALLE_COMPRA : detalla
    
    ORDEN_PRODUCCION ||--o{ DETALLE_PRODUCCION : produce
    DETALLE_PRODUCCION }|--|| MATERIA_PRIMA : consume
    ORDEN_PRODUCCION ||--o{ MERMA_PRODUCCION : genera_merma
    ORDEN_PRODUCCION ||--o{ DETALLE_FASE_PRODUCCION : fases
    ORDEN_PRODUCCION ||--|| SEGUIMIENTO_PRODUCCION : rastrea
    
    PRODUCTO_TERMINADO ||--o{ MERMA_PRODUCCION : merma_producto
    
    FASE_PRODUCCION ||--o{ DETALLE_FASE_PRODUCCION : instancia
```

---

## 2. Diccionario de Tablas (39 tablas)

### 2.1 Auth & Usuarios (`core`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `usuario` | `id_usuario` | Usuario custom (AbstractBaseUser), `correo` = USERNAME_FIELD, `tipo` (cliente/fabril), `estado` (activo/inactivo/bloqueado), `activo`, `is_staff`, `is_superuser` + groups/permissions |
| `objectstorage` | `id_archivo` | Catálogo imágenes R2: `clave_r2` (unique), `url_publica`, `grupo`, `orden`, `tipo_contenido`, `tamano_bytes`, `activo` |

### 2.2 Inventario (`inventario`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `categoria_materia` | `id_categoria` | Clasificación materias primas: `nombre`, `descripcion`, `tipo` (base/aroma/color/aditivo/molde/empaque), `activo` — unique(`nombre`,`tipo`) |
| `materia_prima` | `id_insumo` | Insumos: `nombre`, `id_categoria` FK, `unidad_medida` (kg/gr/ml/lt/unidad), `stock_minimo`, `stock_maximo`, `precio_promedio`, `observaciones`, `fecha_creacion`, `activo` |
| `stock_materia_prima` | `id_stock` | **Lotes de stock**: `id_insumo` FK, `lote`, `cantidad_disponible`, `cantidad_reservada`, `cantidad_total` **(GENERATED)**, `fecha_entrada`, `fecha_vencimiento` (nullable), `precio_compra`, `ubicacion`, `estado` (disponible/agotado/vencido/reservado), `activo` — unique(`id_insumo`,`lote`), índices en `fecha_vencimiento`, `estado` |
| `movimiento_stock` | `id_movimiento` | **Kardex unificado** (insumos + productos): `id_insumo` FK (nullable), `id_producto` FK (nullable), `tipo_movimiento` (entrada/salida/ajuste/transferencia), `cantidad`, `stock_anterior`, `stock_nuevo`, `fecha_movimiento`, `motivo` (compra/produccion/venta/ajuste/perdida/devolucion/inicial/alerta), `referencia_id`, `referencia_tabla`, `observaciones`, `usuario_registro` — CHECK `ck_movimiento_stock_uno_solo` (exactamente uno de id_insumo/id_producto), índices en `(tipo_movimiento,motivo)`, `(referencia_tabla,referencia_id)`, `fecha_movimiento` |
| `merma_stock` | `id_merma_stock` | Mermas de stock detectadas: `id_insumo` FK, `cantidad`, `fecha_vencimiento` (nullable), `fecha_deteccion`, `motivo`, `responsable`, `observaciones`, `procesado`, `fecha_procesamiento` (nullable) |

### 2.3 Compras (`compras`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `proveedor` | `id_proveedor` | `nombre`, `ruc_ci` (unique, nullable), `contacto`, `telefono`, `email`, `direccion`, `fecha_registro`, `estado` (activo/inactivo), `activo` |
| `compra_materia_prima` | `id_compra` | `id_proveedor` FK, `numero_factura` (unique), `tipo_factura` (factura/recibo/nota_venta/boleta), `fecha_compra`, `fecha_recepcion` (nullable), `subtotal`, `iva`, `descuento`, `total`, `estado` (pendiente/recibida/cancelada/parcial), `observaciones`, `documento_url`, `fecha_registro` |
| `detalle_compra` | `id_detalle_compra` | `id_compra` FK, `id_insumo` FK, `cantidad`, `precio_unitario`, `subtotal` **(GENERATED = cantidad * precio_unitario)**, `lote`, `fecha_vencimiento`, `observaciones` |

### 2.4 Producción (`produccion`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `aroma` | `id_aroma` | Catálogo aromas (seed migración 0004): `nombre` (unique), `descripcion`, `activo` — 23 registrados |
| `color` | `id_color` | Catálogo colores: `nombre` (unique), `activo` — 15 registrados |
| `presentacion` | `id_presentacion` | Catálogo presentaciones/peso: `nombre` (unique), `descripcion`, `activo` — 6 registrados |
| `producto_terminado` | `id_producto` | `codigo_producto` (unique, nullable), `nombre`, `descripcion`, `id_aroma` FK, `id_color` FK, `id_presentacion` FK, `tipo` (jabon/kit/promocion/muestra), `stock_disponible`, `stock_reservado`, `stock_minimo`, `stock_maximo`, `precio_costo`, `precio_venta`, `calificacion_promedio`, `total_resenas`, `activo`, `fecha_creacion`, `fecha_actualizacion` **(auto_now=True)** — **`stock_total` GENERATED, `margen_ganancia` GENERATED**, índices en `stock_disponible`, `activo`, `tipo` |
| `formula_producto` | `id_formula` | Receta: `id_producto` FK, `id_insumo` FK, `cantidad` (DECIMAL 10,4), `unidad`, `orden`, `observaciones`, `activo` — unique(`id_producto`,`id_insumo`) |
| `orden_produccion` | `id_orden` | `numero_orden` (unique, editable=False, formato ORD-YYYYMMDD-XXXX), `id_producto` FK, `cantidad_producir`, `cantidad_producida`, `fecha_programada`, `fecha_inicio` (nullable), `fecha_fin` (nullable), `estado` (planificada/en_proceso/completada/cancelada/pausada), `prioridad` (baja/normal/alta/urgente), `responsable`, `observaciones`, `costo_total`, `costo_unitario`, `activo` — índices en `estado`, `fecha_programada` |
| `detalle_produccion` | `id_detalle_produccion` | Consumo real por orden: `id_orden` FK, `id_insumo` FK, `cantidad_requerida`, `cantidad_usada`, `lote_usado`, `costo_insumo`, `observaciones` |
| `fase_produccion` | `id_fase` | Definición de fases: `nombre` (unique), `descripcion`, `orden_secuencia` (unique), `tiempo_estimado_minutos`, `requiere_control_calidad`, `requiere_insumos_especificos`, `activo` |
| `detalle_fase_produccion` | `id_detalle_fase` | Instancia de fase en orden: `id_orden_produccion` FK, `id_fase` FK, `fecha_inicio` (nullable), `fecha_fin` (nullable), `responsable`, `estado` (pendiente/en_proceso/completada/pausada/cancelada) — **CHECK `ck_detalle_fase_estado`**, índices en `estado`, `(fecha_inicio,fecha_fin)` |
| `merma_produccion` | `id_merma` | Mermas en producción: `id_orden_produccion` FK, `id_insumo` FK (nullable), `id_producto` FK (nullable), `tipo_merma` (insumo/producto/material_empaque) — **CHECK `ck_merma_tipo`**, `cantidad_perdida`, `unidad`, `motivo` (calidad/exceso/derrame/caducidad/defecto/mal_manejo) — **CHECK `ck_merma_motivo`**, `valor_perdido`, `porcentaje_perdida`, `fecha_registro`, `registrado_por`, `observaciones` — índices en `fecha_registro`, `(tipo_merma,motivo)` |
| `seguimiento_produccion` | `id_seguimiento` | Tracking 1:1 con orden: `id_orden_produccion` OneToOne, `id_producto` FK, `lote_produccion`, `numero_orden`, `fecha_inicio`, `fecha_fin_estimada`, `fecha_fin_real` (nullable), `estado_actual`, `fase_actual`, `porcentaje_avance`, `responsable_actual`, `observaciones_continuas`, `tiempo_total_estimado_minutos`, `tiempo_total_real_minutos`, `eficiencia_porcentaje`, `cumplimiento_plazo`, `calidad_aprobada`, `fecha_control_calidad` (nullable), `inspector_calidad`, `observaciones_calidad` — unique(`id_orden_produccion`) |

### 2.5 Ventas / E-commerce (`ventas`)

| Tabla | PK | Descripción |
|-------|----|-------------|
| `pedido` | `id_pedido` | `numero_pedido` (unique, editable=False, formato PED-YYYYMMDD-XXXX), `id_usuario` FK, `fecha_pedido`, `estado` (pendiente/confirmado/en_proceso/listo/enviado/entregado/cancelado), `metodo_pago` (efectivo/transferencia/paypal/tarjeta/datafono), `estado_pago` (pendiente/pagado/parcial/fallido/reembolsado), `subtotal`, `descuento`, `iva`, `envio`, `total`, `observaciones`, `direccion_envio`, `contacto_envio`, `activo`, `stock_descontado`, `stock_devuelto` — índices en `estado`, `fecha_pedido`, `estado_pago` |
| `carrito` | `id_carrito` | Items del pedido: `id_pedido` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario`, `subtotal` **(GENERATED = cantidad*(precio_unitario-descuento_unitario))** — unique(`id_pedido`,`id_producto`) |
| `venta` | `id_venta` | Libro de ventas: `id_pedido` OneToOne, `fecha_venta`, `total_venta`, `tipo_venta` (online/presencial/whatsapp/instagram), `vendedor`, `canal_venta`, `observaciones`, `activo` — índices en `fecha_venta`, `tipo_venta`, `vendedor` |
| `detalle_venta` | `id_detalle_venta` | Línea de venta: `id_venta` FK, `id_producto` FK, `cantidad`, `precio_unitario`, `descuento_unitario`, `costo_unitario`, `subtotal` **(GENERATED)**, `ganancia_bruta` **(GENERATED)**, `margen_porcentaje` **(GENERATED)** |
| `pago` | `id_pago` | Pago declarado/confirmado: `id_pedido` FK, `fecha_pago`, `metodo_pago`, `referencia`, `monto`, `estado` (confirmado/pendiente/fallido/reembolsado), `comprobante_url`, `observaciones` — índices en `estado`, `fecha_pago` |
| `envio` | `id_envio` | Envío/logística: `id_pedido` FK, `direccion`, `ciudad`, `telefono_contacto`, `tipo_envio` (retiro/domicilio/correo/mensajeria), `costo_envio`, `fecha_envio` (nullable), `fecha_entrega_estimada` (nullable), `fecha_entrega_real` (nullable), `estado` (pendiente/enviado/entregado/cancelado/devuelto), `tracking_number`, `observaciones` — índices en `estado`, `fecha_envio` |
| `historial_navegacion` | `id_historial` | Analytics: `id_usuario` FK, `id_producto` FK, `sesion_id`, `fecha_visita` — índices en `id_usuario`, `id_producto`, `sesion_id` |

---

## 3. ENUMs / Choices (en modelos Django, no ENUM nativos PG)

> La BD **no usa ENUM nativos** (los eliminamos para flexibilidad). Las restricciones de dominio están en:
> - **Django**: `CharField(choices=...)` + validación en serializers/forms
> - **BD**: `CHECK` constraints donde aplica (fases, mermas, movimiento_stock)

| Campo | Modelo | Valores válidos | Validación BD |
|-------|--------|-----------------|---------------|
| `tipo_usuario` | `Usuario.tipo` | cliente, fabril | — |
| `estado_usuario` | `Usuario.estado` | activo, inactivo, bloqueado | — |
| `estado_pedido` | `Pedido.estado` | pendiente, confirmado, en_proceso, listo, enviado, entregado, cancelado | — |
| `metodo_pago` | `Pedido.metodo_pago`, `Pago.metodo_pago` | efectivo, transferencia, paypal, tarjeta, datafono | — |
| `estado_pago_pedido` | `Pedido.estado_pago` | pendiente, pagado, parcial, fallido, reembolsado | — |
| `estado_pago` | `Pago.estado` | confirmado, pendiente, fallido, reembolsado | — |
| `tipo_venta` | `Venta.tipo_venta` | online, presencial, whatsapp, instagram | — |
| `tipo_envio` | `Envio.tipo_envio` | retiro, domicilio, correo, mensajeria | — |
| `estado_envio` | `Envio.estado` | pendiente, enviado, entregado, cancelado, devuelto | — |
| `tipo_movimiento` | `MovimientoStock.tipo_movimiento` | entrada, salida, ajuste, transferencia | — |
| `motivo_movimiento` | `MovimientoStock.motivo` | compra, produccion, venta, ajuste, perdida, devolucion, inicial, alerta | — |
| `estado_stock` | `StockMateriaPrima.estado` | disponible, agotado, vencido, reservado | — |
| `estado_compra` | `CompraMateriaPrima.estado` | pendiente, recibida, cancelada, parcial | — |
| `estado_orden` | `OrdenProduccion.estado` | planificada, en_proceso, completada, cancelada, pausada | — |
| `prioridad_orden` | `OrdenProduccion.prioridad` | baja, normal, alta, urgente | — |
| `estado_fase` | `DetalleFaseProduccion.estado` | pendiente, en_proceso, completada, pausada, cancelada | **CHECK `ck_detalle_fase_estado`** |
| `tipo_merma` | `MermaProduccion.tipo_merma` | insumo, producto, material_empaque | **CHECK `ck_merma_tipo`** |
| `motivo_merma` | `MermaProduccion.motivo` | calidad, exceso, derrame, caducidad, defecto, mal_manejo | **CHECK `ck_merma_motivo`** |
| `tipo_categoria` | `CategoriaMateria.tipo` | base, aroma, color, aditivo, molde, empaque | — |
| `unidad_medida` | `MateriaPrima.unidad_medida` | kg, gr, ml, lt, unidad | — |

---

## 4. Columnas GENERATED ALWAYS AS (STORED) — 8 total

| Tabla | Columna | Expresión | Tipo | Uso |
|-------|---------|-----------|------|-----|
| `detalle_compra` | `subtotal` | `cantidad * precio_unitario` | `numeric(10,2)` | Filtro/agregación en BD |
| `stock_materia_prima` | `cantidad_total` | `cantidad_disponible + cantidad_reservada` | `numeric(10,2)` | Alertas de stock |
| `producto_terminado` | `stock_total` | `stock_disponible + stock_reservado` | `integer` | Dashboard stock |
| `producto_terminado` | `margen_ganancia` | `CASE WHEN precio_costo>0 THEN (precio_venta-precio_costo)*100/precio_costo ELSE 0 END` | `numeric(5,2)` | Rentabilidad |
| `carrito` | `subtotal` | `cantidad * (precio_unitario - descuento_unitario)` | `numeric(10,2)` | Totales pedido |
| `detalle_venta` | `subtotal` | `cantidad * (precio_unitario - descuento_unitario)` | `numeric(10,2)` | Contabilidad |
| `detalle_venta` | `ganancia_bruta` | `(precio_unitario - descuento_unitario) - costo_unitario` | `numeric(10,2)` | Margen unitario |
| `detalle_venta` | `margen_porcentaje` | `CASE WHEN costo_unitario>0 THEN ((precio_unitario-descuento_unitario-costo_unitario)*100/costo_unitario) ELSE 0 END` | `numeric(5,2)` | Rentabilidad venta |

> **Ventaja:** Se pueden filtrar, ordenar y agregar **directamente en SQL** (`WHERE subtotal > 100`, `ORDER BY margen_porcentaje DESC`, `SUM(subtotal)`). En Django: `DetalleVenta.objects.filter(subtotal__gt=100)` funciona nativo.

---

## 5. CHECK Constraints a Nivel BD (6 total)

| Constraint | Tabla | Regla |
|------------|-------|-------|
| `ck_movimiento_stock_uno_solo` | `movimiento_stock` | Exactamente uno de `id_insumo` / `id_producto` no nulo |
| `ck_detalle_fase_estado` | `detalle_fase_produccion` | `estado` ∈ (pendiente, en_proceso, completada, pausada, cancelada) |
| `ck_merma_tipo` | `merma_produccion` | `tipo_merma` ∈ (insumo, producto, material_empaque) |
| `ck_merma_motivo` | `merma_produccion` | `motivo` ∈ (calidad, exceso, derrame, caducidad, defecto, mal_manejo) |
| `uq_stock_insumo_lote` | `stock_materia_prima` | Unique(`id_insumo`, `lote`) — implícito CHECK de unicidad |
| `uq_*` (varios) | Múltiples | Unique constraints en PKs, FKs, campos únicos |

---

## 6. Índices de Rendimiento (79 de negocio + 65 automáticos PK/FK = 144 total)

### Por módulo:
| Módulo | Índices clave |
|--------|---------------|
| **inventario** | `movimiento_stock(tipo_movimiento,motivo)`, `(referencia_tabla,referencia_id)`, `fecha_movimiento`; `stock_materia_prima(fecha_vencimiento)`, `estado` |
| **compras** | `compra_materia_prima(fecha_compra)`, `id_proveedor`, `estado`; `detalle_compra(id_compra)`, `id_insumo`, `lote` |
| **produccion** | `orden_produccion(estado)`, `fecha_programada`; `detalle_fase_produccion(estado)`, `(fecha_inicio,fecha_fin)`; `merma_produccion(fecha_registro)`, `(tipo_merma,motivo)`; `producto_terminado(stock_disponible)`, `activo`, `tipo`; `seguimiento_produccion(lote_produccion)`, `estado_actual` |
| **ventas** | `pedido(estado)`, `fecha_pedido`, `estado_pago`; `envio(estado)`, `fecha_envio`; `pago(estado)`, `fecha_pago`; `venta(fecha_venta)`, `tipo_venta`, `vendedor` |

> Sin estos índices, listados y reportes harían *sequential scan* desde el primer volumen real.

---

## 7. Reglas de Negocio Críticas (implementadas en código)

### 7.1 Pedido → Venta (atómico)
```python
# PedidoViewSet.perform_update (estado=confirmado)
with transaction.atomic():
    pedido = Pedido.objects.select_for_update().get(pk=pid)
    if not pedido.stock_descontado:
        # 1. Descontar stock con bloqueo fila
        for item in pedido.carrito.select_related('id_producto'):
            prod = ProductoTerminado.objects.select_for_update().get(pk=item.id_producto_id)
            prod.stock_disponible -= item.cantidad
            prod.save(update_fields=['stock_disponible'])
        pedido.stock_descontado = True
        pedido.save(update_fields=['stock_descontado'])
        
        # 2. Crear Venta + DetalleVenta (idempotente)
        venta, _ = Venta.objects.get_or_create(id_pedido=pedido, defaults={...})
        for item in items:
            DetalleVenta.objects.create(id_venta=venta, ...)
```

### 7.2 Cancelación de Pedido (devuelve stock una vez)
```python
# PedidoViewSet.perform_update (estado=cancelado)
if pedido.stock_descontado and not pedido.stock_devuelto:
    with transaction.atomic():
        # Devolver stock
        for item in pedido.carrito.all():
            prod = ProductoTerminado.objects.select_for_update().get(pk=item.id_producto_id)
            prod.stock_disponible += item.cantidad
            prod.save(update_fields=['stock_disponible'])
        pedido.stock_devuelto = True
        pedido.save(update_fields=['stock_devuelto'])
        
        # Anular venta
        venta = getattr(pedido, 'venta', None)
        if venta: venta.activo = False; venta.save(update_fields=['activo'])
```

### 7.3 Producción (FIFO + atómico)
```python
# RegistrarProduccionView.post
with transaction.atomic():
    # 1. Consumir insumos FIFO con select_for_update
    for detalle in detalles:
        stock_qs = StockMateriaPrima.objects.select_for_update().filter(
            id_insumo=detalle.id_insumo, cantidad_disponible__gt=0
        ).order_by('fecha_vencimiento', 'fecha_entrada')
        # ... descuenta lote a lote
        MovimientoStock.objects.create(id_insumo=insumo, tipo_movimiento='salida', motivo='produccion', ...)
    
    # 2. Entrada producto terminado
    producto.stock_disponible += cantidad_producida
    producto.fecha_actualizacion = timezone.now()  # auto_now=True lo hace solo
    producto.save(update_fields=['stock_disponible', 'fecha_actualizacion'])
    MovimientoStock.objects.create(id_producto=producto, tipo_movimiento='entrada', motivo='produccion', ...)
```

### 7.4 Permisos (resumen)
| Endpoint | Cliente | Fabril |
|----------|---------|--------|
| `POST /pedidos/`, `/carritos/` | ✅ (propios) | ✅ |
| `PATCH /pedidos/{id}/ estado=confirmado` | ❌ 403 | ✅ |
| `POST /produccion/sp/registrar-produccion/` | ❌ 403 | ✅ |
| `POST /compras/sp/registrar-compra/` | ❌ 403 | ✅ |
| `POST /ventas/ventas/`, `POST /ventas/detalleventa/` | ❌ 403 | ✅ |
| `PATCH /pagos/{id}/ estado=confirmado` | ❌ 403 | ✅ |
| `PATCH /envios/{id}/` | ❌ 403 | ✅ |

---

## 8. Migraciones Django vs Dump SQL

| Aspecto | Migraciones Django | `Erp_TiendaSoap.sql` (pg_dump) |
|---------|-------------------|--------------------------------|
| **Fuente de verdad** | ✅ Canónica para deploy | ✅ Radiografía para humanos/auditoría |
| **Historial** | Sí (19 archivos) | No (foto instantánea) |
| **Rollback** | `migrate app 000X` | `pg_restore` desde backup |
| **Generado** | `makemigrations` | `pg_dump --schema-only` (manual/CI) |
| **Contiene** | Python + SQL | Solo SQL puro (PG) |
| **ENUMs** | No usa (CharField+choices) | No usa (eliminados) |
| **GENERATED** | `GeneratedField` → SQL | ✅ Aparece nativo |
| **CHECK** | `CheckConstraint` → SQL | ✅ Aparece nativo |
| **Índices** | `Meta.indexes` → SQL | ✅ Aparece nativo |

> **Regla:** nunca edites el `.sql` a mano. Cambia los modelos → `makemigrations` → `migrate` → `pg_dump` → `.sql` actualizado.

---

## 9. Cómo regenerar la radiografía (`.sql`)

```bash
cd backend
# 1. Asegurar BD arriba y migraciones aplicadas
docker compose up -d postgres
.venv/bin/python manage.py migrate

# 2. Generar schema-only dump
docker exec stefany-postgres pg_dump -U tiendasoap --schema-only TiendaSoap \
  > database/Erp_TiendaSoap.sql

# 3. Verificar métricas clave
grep -c 'CREATE INDEX' database/Erp_TiendaSoap.sql      # → 79
grep -c 'CHECK' database/Erp_TiendaSoap.sql             # → 6
grep -c 'GENERATED ALWAYS AS' database/Erp_TiendaSoap.sql # → 8
```

---

## 10. Tests de referencia

```bash
# Suite completa (SQLite in-memory para CI rápido)
cd backend && .venv/bin/python manage.py test core tests_api -v 2 --settings=config.settings_test
# → 29/29 OK

# Verificar modelo ↔ BD sincronizados
.venv/bin/python manage.py makemigrations --check --dry-run
# → No changes detected

# Verificar constraints en BD real
docker exec stefany-postgres psql -U tiendasoap -d TiendaSoap -c "
SELECT conname, conrelid::regclass FROM pg_constraint WHERE contype='c' AND connamespace='public'::regnamespace;
"
```

---

**Última actualización:** 2026-12-04 — BD radiografiada, 79 índices, 6 CHECK, 8 GENERATED, 29 tests verdes, `docker-compose.yml` reproducible.