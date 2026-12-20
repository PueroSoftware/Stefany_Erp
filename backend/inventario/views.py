from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from core.permissions import IsFabril

from .models import (
    CategoriaMateria,
    MateriaPrima,
    MermaStock,
    MovimientoStock,
    StockMateriaPrima,
)
from .serializers import (
    CategoriaMateriaSerializer,
    MateriaPrimaSerializer,
    MermaStockSerializer,
    MovimientoStockSerializer,
    StockMateriaPrimaSerializer,
)


class CategoriaMateriaViewSet(viewsets.ModelViewSet):
    queryset = CategoriaMateria.objects.all()
    serializer_class = CategoriaMateriaSerializer
    permission_classes = [IsFabril]


class MateriaPrimaViewSet(viewsets.ModelViewSet):
    queryset = MateriaPrima.objects.all()
    serializer_class = MateriaPrimaSerializer
    permission_classes = [IsFabril]


class StockMateriaPrimaViewSet(viewsets.ModelViewSet):
    queryset = StockMateriaPrima.objects.all()
    serializer_class = StockMateriaPrimaSerializer
    permission_classes = [IsFabril]

    @action(detail=True, methods=["post"], url_path="descontar")
    @transaction.atomic
    def descontar(self, request, pk=None):
        """Descuento manual de stock por lote (FIFO no, lote específico)."""
        stock = StockMateriaPrima.objects.select_for_update().get(pk=pk)
        cantidad = Decimal(str(request.data.get("cantidad", 0)))
        motivo = (request.data.get("motivo") or "ajuste").strip()
        observaciones = (request.data.get("observaciones") or "").strip()
        usuario = getattr(request.user, "correo", "") or str(request.user)

        if cantidad <= 0:
            raise ValidationError("La cantidad debe ser mayor a 0.")
        if stock.cantidad_disponible < cantidad:
            raise ValidationError(
                f"Stock insuficiente en lote {stock.lote}. Disponible: {stock.cantidad_disponible}, solicitado: {cantidad}."
            )

        anterior = stock.cantidad_disponible
        stock.cantidad_disponible -= cantidad
        if stock.cantidad_disponible == 0:
            stock.estado = "agotado"
        stock.save(update_fields=["cantidad_disponible", "estado"])

        MovimientoStock.objects.create(
            id_insumo=stock.id_insumo,
            tipo_movimiento="salida",
            motivo=motivo if motivo in {"produccion", "venta", "ajuste", "perdida", "devolucion"} else "ajuste",
            cantidad=cantidad,
            stock_anterior=anterior,
            stock_nuevo=stock.cantidad_disponible,
            fecha_movimiento=timezone.now(),
            referencia_id=stock.id_stock,
            referencia_tabla="stock_materia_prima",
            observaciones=observaciones or f"Descuento manual lote {stock.lote}",
            usuario_registro=usuario,
        )

        return Response({
            "ok": True,
            "id_stock": stock.id_stock,
            "lote": stock.lote,
            "cantidad_descontada": str(cantidad),
            "stock_anterior": str(anterior),
            "stock_nuevo": str(stock.cantidad_disponible),
            "estado": stock.estado,
        }, status=status.HTTP_200_OK)


class MermaStockViewSet(viewsets.ModelViewSet):
    queryset = MermaStock.objects.all()
    serializer_class = MermaStockSerializer
    permission_classes = [IsFabril]


class MovimientoStockViewSet(viewsets.ModelViewSet):
    queryset = MovimientoStock.objects.all()
    serializer_class = MovimientoStockSerializer
    permission_classes = [IsFabril]
