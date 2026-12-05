from django.test import TestCase
from core.models import Usuario
from produccion.models import Aroma,Presentacion,ProductoTerminado
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken


def auth_client(user):
    """Devuelve un APIClient con el token JWT del usuario inyectado."""
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


class ApiSeguridadYStockTests(TestCase):
    def setUp(self):
        self.cliente_a = Usuario.objects.create_user(
            correo="a@test.com", password="123456",
            nombre="A", tipo="cliente",
        )
        self.cliente_b = Usuario.objects.create_user(
            correo="b@test.com", password="123456",
            nombre="B", tipo="cliente",
        )
        self.fabril = Usuario.objects.create_user(
            correo="f@test.com", password="123456",
            nombre="F", tipo="fabril",
        )
        self.producto = ProductoTerminado.objects.create(
            nombre="Jabon Test", 
            aroma=Aroma.objects.get(nombre="arroz"),
            peso=Presentacion.objects.get(nombre="100g"),
            tipo="jabon", stock_disponible=10,
            precio_costo=1, precio_venta=5,
        )

    # --- B2: catálogo público (anon puede leer) ---
    def test_catalogo_publico(self):
        resp = self.client.get("/api/produccion/productos-terminados/")
        self.assertEqual(resp.status_code, 200)

    # --- B2: endpoint de pedidos exige token ---
    def test_auth_requerida(self):
        resp = self.client.get("/api/ventas/pedidos/")
        self.assertEqual(resp.status_code, 401)

    # --- A1: cliente bloqueado en tablas fabriles ---
    def test_cliente_bloqueado_inventario(self):
        c = auth_client(self.cliente_a)
        resp = c.get("/api/inventario/stock-materias-primas/")
        self.assertEqual(resp.status_code, 403)

    # --- A1: cliente solo ve SUS pedidos (aislamiento por dueño) ---
    def test_aislamiento_dueno_pedidos(self):
        ca = auth_client(self.cliente_a)
        crear = ca.post("/api/ventas/pedidos/", {}, format="json")
        self.assertEqual(crear.status_code, 201)
        pid = crear.json()["id_pedido"]
        # cliente B intenta leer el pedido de A -> no debe existir para él
        cb = auth_client(self.cliente_b)
        resp = cb.get(f"/api/ventas/pedidos/{pid}/")
        self.assertEqual(resp.status_code, 404)

    # --- A3: confirmar pedido descuenta stock (una sola vez) ---
    # Solo usuario fabril puede cambiar estado a "confirmado"
    def test_descuento_stock_al_confirmar(self):
        # Cliente crea pedido y carrito
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        self.assertEqual(ped.status_code, 201)
        pid = ped.json()["id_pedido"]
        ca.post("/api/ventas/carritos/", {
            "id_pedido": pid, "id_producto": self.producto.id_producto,
            "cantidad": 3,
        }, format="json")

        # Fabril confirma el pedido
        cfab = auth_client(self.fabril)
        resp = cfab.patch(f"/api/ventas/pedidos/{pid}/", {"estado": "confirmado"}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.producto.refresh_from_db()
        self.assertEqual(self.producto.stock_disponible, 7)

        # Confirmar de nuevo no descuenta doble
        cfab.patch(f"/api/ventas/pedidos/{pid}/", {"estado": "confirmado"}, format="json")
        self.producto.refresh_from_db()
        self.assertEqual(self.producto.stock_disponible, 7)

    # --- A2: endpoint "Mi perfil" ---
    def test_mi_perfil(self):
        ca = auth_client(self.cliente_a)
        resp = ca.get("/api/auth/me/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["correo"], "a@test.com")

    # --- Seguridad: cliente NO puede escribir estado/total/precio ---
    def test_cliente_no_puede_escribir_campos_protegidos_pedido(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        self.assertEqual(ped.status_code, 201)
        pid = ped.json()["id_pedido"]

        # Intentar escribir estado -> 403 (solo fabril puede)
        resp = ca.patch(f"/api/ventas/pedidos/{pid}/", {
            "estado": "confirmado",
        }, format="json")
        self.assertEqual(resp.status_code, 403)

        # Intentar escribir total, subtotal -> 200 pero ignorados (read_only)
        resp = ca.patch(f"/api/ventas/pedidos/{pid}/", {
            "total": "0.01",
            "subtotal": "0.01",
        }, format="json")
        self.assertEqual(resp.status_code, 200)
        # Los campos protegidos no cambian
        self.assertEqual(resp.json()["estado"], "pendiente")
        self.assertEqual(resp.json()["total"], "0.00")
        self.assertEqual(resp.json()["subtotal"], "0.00")

    def test_cliente_no_puede_escribir_precio_carrito(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]

        # Intentar escribir precio_unitario -> debe ignorarse (se toma de BD)
        resp = ca.post("/api/ventas/carritos/", {
            "id_pedido": pid,
            "id_producto": self.producto.id_producto,
            "cantidad": 2,
            "precio_unitario": "0.01",
        }, format="json")
        self.assertEqual(resp.status_code, 201)
        # DRF serializa DecimalField como string con 2 decimales
        self.assertEqual(resp.json()["precio_unitario"], "5.00")

    def test_cliente_no_puede_marcar_pago_como_pagado(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]

        # Intentar crear pago con estado="confirmado" (válido pero debe ser ignorado)
        resp = ca.post("/api/ventas/pagos/", {
            "id_pedido": pid,
            "metodo_pago": "efectivo",
            "monto": "10.00",
            "estado": "confirmado",
        }, format="json")
        self.assertEqual(resp.status_code, 201)
        # El estado se fuerza a "pendiente" en perform_create
        self.assertEqual(resp.json()["estado"], "pendiente")

    # ============================================================
    # NUEVOS TESTS — compras, producción, venta, cancelación
    # ============================================================

    def setUp(self):
        # Replicar setup original + datos extra para compras/producción
        self.cliente_a = Usuario.objects.create_user(
            correo="a@test.com", password="123456", nombre="A", tipo="cliente",
        )
        self.cliente_b = Usuario.objects.create_user(
            correo="b@test.com", password="123456", nombre="B", tipo="cliente",
        )
        self.fabril = Usuario.objects.create_user(
            correo="f@test.com", password="123456", nombre="F", tipo="fabril",
        )
        # Asegurar que existan aroma y presentación (creados en migración 0004)
        from produccion.models import Aroma, Presentacion
        aroma = Aroma.objects.get(nombre="arroz")
        peso = Presentacion.objects.get(nombre="100g")
        self.producto = ProductoTerminado.objects.create(
            nombre="Jabon Test", aroma=aroma, peso=peso,
            tipo="jabon", stock_disponible=10, precio_costo=1, precio_venta=5,
        )

        # Datos extra para compras/producción
        from inventario.models import CategoriaMateria, MateriaPrima, StockMateriaPrima
        from produccion.models import FormulaProducto
        from datetime import date, timedelta

        self.cat = CategoriaMateria.objects.create(nombre="BaseTest", descripcion="", tipo="base")
        self.insumo = MateriaPrima.objects.create(
            id_categoria=self.cat, nombre="GlicerinaTest", unidad_medida="kg", observaciones=""
        )
        self.insumo2 = MateriaPrima.objects.create(
            id_categoria=self.cat, nombre="AromaTest", unidad_medida="ml", observaciones=""
        )
        self.stock = StockMateriaPrima.objects.create(
            id_insumo=self.insumo, lote="L1", cantidad_disponible=100,
            fecha_vencimiento=date.today() + timedelta(days=30)
        )
        self.stock2 = StockMateriaPrima.objects.create(
            id_insumo=self.insumo2, lote="L2", cantidad_disponible=50,
            fecha_vencimiento=date.today() + timedelta(days=30)
        )
        FormulaProducto.objects.create(id_producto=self.producto, id_insumo=self.insumo, cantidad=0.1)
        FormulaProducto.objects.create(id_producto=self.producto, id_insumo=self.insumo2, cantidad=5)

    # 1. Compra: insumo sin stock previo -> crea fila y suma
    def test_compra_suma_stock(self):
        from inventario.models import MateriaPrima, StockMateriaPrima
        from compras.models import Proveedor
        cfab = auth_client(self.fabril)
        # Insumo nuevo SIN fila en StockMateriaPrima
        insumo_nuevo = MateriaPrima.objects.create(
            id_categoria=self.cat, nombre="NuevoInsumo", unidad_medida="kg", observaciones=""
        )
        # Crear proveedor para el test
        proveedor = Proveedor.objects.create(nombre="Proveedor Test", contacto="", telefono="", email="")
        resp = cfab.post("/api/compras/sp/registrar-compra/", {
            "id_proveedor": proveedor.id_proveedor,
            "numero_factura": "F-TEST-001",
            "detalles": [{
                "id_insumo": insumo_nuevo.id_insumo,
                "cantidad": 25,
                "precio_unitario": "10.00",
                "lote": "L-NEW",
                "fecha_vencimiento": "2026-12-31",
            }]
        }, format="json")
        self.assertEqual(resp.status_code, 201, resp.json())
        st = StockMateriaPrima.objects.get(id_insumo=insumo_nuevo, lote="L-NEW")
        self.assertEqual(st.cantidad_disponible, 25)

    # 2. Producción: consume insumos y suma producto terminado
    def test_produccion_consume_insumos_y_suma_producto(self):
        from produccion.models import OrdenProduccion
        cfab = auth_client(self.fabril)

        # Crear orden de producción para 10 jabones
        orden = OrdenProduccion.objects.create(
            id_producto=self.producto, cantidad_producir=10
        )

        resp = cfab.post("/api/produccion/sp/registrar-produccion/", {
            "id_orden": orden.id_orden,
            "cantidad_producida": 10,
            "detalles": [
                {"id_insumo": self.insumo.id_insumo, "cantidad": "1.0000", "lote_usado": "L1"},
                {"id_insumo": self.insumo2.id_insumo, "cantidad": "50.0000", "lote_usado": "L2"},
            ],
            "responsable": "Test Fabril",
        }, format="json")
        self.assertEqual(resp.status_code, 201, resp.json())

        # Verificar stock insumos bajó
        self.stock.refresh_from_db()
        self.stock2.refresh_from_db()
        self.assertEqual(self.stock.cantidad_disponible, 99)   # 100 - 1.0
        self.assertEqual(self.stock2.cantidad_disponible, 0)   # 50 - 50

        # Verificar stock producto subió
        self.producto.refresh_from_db()
        self.assertEqual(self.producto.stock_disponible, 20)   # 10 inicial + 10 producidos

        # Verificar orden actualizada
        orden.refresh_from_db()
        self.assertEqual(orden.cantidad_producida, 10)
        self.assertEqual(orden.estado, "completada")

    # 3. Producción: cliente no puede (403)
    def test_produccion_cliente_403(self):
        ca = auth_client(self.cliente_a)
        from produccion.models import OrdenProduccion
        orden = OrdenProduccion.objects.create(id_producto=self.producto, cantidad_producir=5)
        resp = ca.post("/api/produccion/sp/registrar-produccion/", {
            "id_orden": orden.id_orden, "cantidad_producida": 5, "detalles": []
        }, format="json")
        self.assertEqual(resp.status_code, 403)

    # 4. Confirmar pedido -> crea Venta + DetalleVenta
    def test_confirmar_pedido_crea_venta(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]
        ca.post("/api/ventas/carritos/", {
            "id_pedido": pid, "id_producto": self.producto.id_producto, "cantidad": 2
        }, format="json")

        cfab = auth_client(self.fabril)
        resp = cfab.patch(f"/api/ventas/pedidos/{pid}/", {"estado": "confirmado"}, format="json")
        self.assertEqual(resp.status_code, 200)

        # Verificar Venta creada
        from ventas.models import Venta, DetalleVenta
        venta = Venta.objects.get(id_pedido=pid)
        self.assertEqual(venta.total_venta, 10.00)  # 2 * 5.00
        self.assertEqual(venta.tipo_venta, "online")

        # Verificar DetalleVenta
        detalles = DetalleVenta.objects.filter(id_venta=venta)
        self.assertEqual(detalles.count(), 1)
        det = detalles.first()
        self.assertEqual(det.cantidad, 2)
        self.assertEqual(det.precio_unitario, 5.00)
        self.assertEqual(det.costo_unitario, 1.00)

    # 5. Cliente NO puede crear Venta (403)
    def test_cliente_no_puede_crear_venta(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]
        resp = ca.post("/api/ventas/ventas/", {
            "id_pedido": pid, "tipo_venta": "online"
        }, format="json")
        self.assertEqual(resp.status_code, 403)

    # 6. Fabril PUEDE confirmar pago (update estado)
    def test_fabril_puede_confirmar_pago(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]
        # Cliente declara pago
        resp = ca.post("/api/ventas/pagos/", {
            "id_pedido": pid, "metodo_pago": "efectivo", "monto": "10.00"
        }, format="json")
        self.assertEqual(resp.status_code, 201)
        pago_id = resp.json()["id_pago"]
        self.assertEqual(resp.json()["estado"], "pendiente")

        # Fabril confirma el pago
        cfab = auth_client(self.fabril)
        resp = cfab.patch(f"/api/ventas/pagos/{pago_id}/", {"estado": "confirmado"}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["estado"], "confirmado")

        # Verificar sincronización Pedido.estado_pago
        from ventas.models import Pedido
        pedido = Pedido.objects.get(pk=pid)
        self.assertEqual(pedido.estado_pago, "pagado")

    # 7. No editar carrito de pedido confirmado
    def test_no_editar_carrito_confirmado(self):
        ca = auth_client(self.cliente_a)
        ped = ca.post("/api/ventas/pedidos/", {}, format="json")
        pid = ped.json()["id_pedido"]
        carrito = ca.post("/api/ventas/carritos/", {
            "id_pedido": pid, "id_producto": self.producto.id_producto, "cantidad": 1
        }, format="json")
        cid = carrito.json()["id_carrito"]

        # Fabril confirma
        cfab = auth_client(self.fabril)
        cfab.patch(f"/api/ventas/pedidos/{pid}/", {"estado": "confirmado"}, format="json")

        # Cliente intenta modificar carrito -> 403
        resp = ca.patch(f"/api/ventas/carritos/{cid}/", {"cantidad": 5}, format="json")
        self.assertEqual(resp.status_code, 403)

        # Cliente intenta borrar carrito -> 403
        resp = ca.delete(f"/api/ventas/carritos/{cid}/")
        self.assertEqual(resp.status_code, 403)
