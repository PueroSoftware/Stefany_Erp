# backend/compras/reportes.py
# Reportes y estadísticas del módulo Compras.
# Endpoint: /api/reportes/compras/

from django.db.models import Sum, Count, Avg
from django.db.models.functions import TruncMonth
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from compras.models import CompraMateriaPrima, DetalleCompra
from core.permissions import IsFabril


class ComprasReporteView(APIView):
    permission_classes = [IsAuthenticated, IsFabril]

    def get(self, request):
        # KPIs principales
        total_compras = CompraMateriaPrima.objects.count()
        total_invertido = CompraMateriaPrima.objects.aggregate(total=Sum('total'))['total'] or 0
        promedio_compra = CompraMateriaPrima.objects.aggregate(promedio=Avg('total'))['promedio'] or 0
        compras_pendientes = CompraMateriaPrima.objects.filter(estado='pendiente').count()
        compras_recibidas = CompraMateriaPrima.objects.filter(estado='recibida').count()
        compras_canceladas = CompraMateriaPrima.objects.filter(estado='cancelada').count()

        # Compras por mes (últimos 6 meses)
        compras_por_mes = (
            CompraMateriaPrima.objects
            .annotate(mes=TruncMonth('fecha_compra'))
            .values('mes')
            .annotate(total=Sum('total'), cantidad=Count('id_compra'))
            .order_by('-mes')[:6]
        )

        # Top 5 proveedores por volumen
        top_proveedores = (
            CompraMateriaPrima.objects
            .values('id_proveedor', 'id_proveedor__nombre')
            .annotate(total_comprado=Sum('total'), cantidad_compras=Count('id_compra'))
            .order_by('-total_comprado')[:5]
        )

        # Materias primas más compradas
        top_materias = (
            DetalleCompra.objects
            .values('id_insumo', 'id_insumo__nombre')
            .annotate(total_cantidad=Sum('cantidad'), total_invertido=Sum('subtotal'))
            .order_by('-total_invertido')[:10]
        )

        return Response({
            'kpis': {
                'total_compras': total_compras,
                'total_invertido': float(total_invertido),
                'promedio_compra': float(promedio_compra),
                'compras_pendientes': compras_pendientes,
                'compras_recibidas': compras_recibidas,
                'compras_canceladas': compras_canceladas,
            },
            'compras_por_mes': list(compras_por_mes),
            'top_proveedores': list(top_proveedores),
            'top_materias': list(top_materias),
        })
