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

        # Intentar crear pago con estado="pagado"
        resp = ca.post("/api/ventas/pagos/", {
            "id_pedido": pid,
            "metodo_pago": "efectivo",
            "monto": "10.00",
            "estado": "pagado",
        }, format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()["estado"], "pendiente")
