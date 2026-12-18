// packages/shared/features/fabril/purchases/screens/DetalleCompraScreen.tsx
// Pantalla DETALLE DE COMPRA - Cabecera + líneas detalle + acciones.
// Funcionalidad: Ver compra completa, recibir, cancelar.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { obtenerCompra, listarDetallesCompra, recibirCompra, cancelarCompra } from "../api/purchases.api";
import { ESTADO_COMPRA_CONFIG } from "../types";
import type { CompraUI } from "../types";

interface DetalleCompraScreenProps {
    routeParams?: {
        compraId: number;
    };
}

export const DetalleCompraScreen: React.FC<DetalleCompraScreenProps> = ({ routeParams }) => {
    const { volver, reemplazar, parametros } = useNavegacion();
    const rawParams = routeParams ?? parametros ?? {};
    const compraId = rawParams.compraId as number;

    const [compra, setCompra] = useState<CompraUI | null>(null);
    const [detalles, setDetalles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const fetchData = useCallback(async (isRefresh = false) => {
        if (!compraId) return;
        try {
            if (!isRefresh) setLoading(true);
            const [c, d] = await Promise.all([
                obtenerCompra(compraId),
                listarDetallesCompra(compraId),
            ]);
            setCompra(c);
            setDetalles(d);
            setError('');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Error al cargar compra');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [compraId]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleRefresh = () => { setRefreshing(true); fetchData(true); };

    const handleRecibir = async () => {
        if (!compra) return;
        try {
            await recibirCompra(compra.id_compra);
            fetchData();
        } catch (err: unknown) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Error al recibir');
        }
    };

    const handleCancelar = async () => {
        if (!compra) return;
        Alert.alert(
            'Confirmar',
            '¿Cancelar esta compra? Esta acción no se puede deshacer.',
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Sí, cancelar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await cancelarCompra(compra.id_compra);
                            fetchData();
                        } catch (err: unknown) {
                            Alert.alert('Error', err instanceof Error ? err.message : 'Error al cancelar');
                        }
                    },
                },
            ]
        );
    };

    if (loading && !compra) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Cargando compra...</Text>
            </View>
        );
    }

    if (!compra) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Compra no encontrada</Text>
                <TouchableOpacity onPress={() => volver()} style={BASE_STYLES.btnSecondary} activeOpacity={0.8}>
                    <Text style={BASE_STYLES.btnSecondaryText}>Volver</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const estado = (compra.estado || 'pendiente').toLowerCase();
    const estadoConfig = ESTADO_COMPRA_CONFIG[estado as keyof typeof ESTADO_COMPRA_CONFIG] || ESTADO_COMPRA_CONFIG.pendiente;
    const total = Number(compra.total || 0);
    const subtotal = Number(compra.subtotal || 0);
    const iva = Number(compra.iva || 0);
    const descuento = Number(compra.descuento || 0);

    const columns = [
        { key: 'insumo_nombre', header: 'Materia Prima', flexBasis: 0.25 },
        { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
        { key: 'precio_unitario', header: 'Precio', flexBasis: 0.12, render: (d: any) => `S/${Number(d.precio_unitario).toFixed(2)}` },
        { key: 'subtotal', header: 'Subtotal', flexBasis: 0.12, render: (d: any) => `S/${Number(d.subtotal).toFixed(2)}` },
        { key: 'lote', header: 'Lote', flexBasis: 0.12 },
        { key: 'fecha_vencimiento', header: 'Vencimiento', flexBasis: 0.14, render: (d: any) => d.fecha_vencimiento?.split('T')[0] || '—' },
        { key: 'observaciones', header: 'Observaciones', flexBasis: 0.15 },
    ];

    return (
        <ScreenVariants.dashboard backgroundColor="crema">
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
                            <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
                        </TouchableOpacity>
                        <View>
                            <Text style={BASE_STYLES.title}>Compra #{compra.numero_factura}</Text>
                            <Text style={BASE_STYLES.subtitle}>Detalle completo</Text>
                        </View>
                    </View>
                    <View style={styles.headerRight}>
                        <View style={[styles.badge, { backgroundColor: PALETA[estadoConfig.badge] }]}>
                            <Text style={[styles.badgeText, { color: PALETA[estadoConfig.badgeText] }]}>{estadoConfig.label}</Text>
                        </View>
                    </View>
                </View>

                {error && (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity onPress={() => setError('')} style={styles.errorClose}>
                            <Ionicons name="close" size={18} color={PALETA.roseText} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Información cabecera */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Información</Text>
                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Proveedor</Text>
                            <Text style={styles.infoValue}>{compra.proveedor_nombre || `ID: ${compra.id_proveedor}`}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Tipo Factura</Text>
                            <Text style={styles.infoValue}>{compra.tipo_factura?.charAt(0).toUpperCase() + compra.tipo_factura?.slice(1)}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Fecha Compra</Text>
                            <Text style={styles.infoValue}>{compra.fecha_compra?.split('T')[0] || '—'}</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Text style={styles.infoLabel}>Fecha Recepción</Text>
                            <Text style={styles.infoValue}>{compra.fecha_recepcion?.split('T')[0] || 'Pendiente'}</Text>
                        </View>
                    </View>
                </View>

                {/* Líneas detalle */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Líneas de Compra ({detalles.length})</Text>
                    <InventarioTable
                        data={detalles}
                        columns={columns}
                        emptyMessage="No hay líneas en esta compra"
                        loading={loading}
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                    />
                </View>

                {/* Totales */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Resumen</Text>
                    <View style={styles.totales}>
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Subtotal</Text>
                            <Text style={styles.totalValue}>S/${subtotal.toFixed(2)}</Text>
                        </View>
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>IVA</Text>
                            <Text style={styles.totalValue}>S/${iva.toFixed(2)}</Text>
                        </View>
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Descuento</Text>
                            <Text style={[styles.totalValue, styles.descuento]}>-S/${descuento.toFixed(2)}</Text>
                        </View>
                        <View style={[styles.totalRow, styles.totalFinal]}>
                            <Text style={[styles.totalLabel, styles.totalFinalLabel]}>Total</Text>
                            <Text style={[styles.totalValue, styles.totalFinalValue]}>S/${total.toFixed(2)}</Text>
                        </View>
                    </View>
                </View>

                {/* Acciones */}
                {estado === 'pendiente' && (
                    <View style={styles.actionsCard}>
                        <TouchableOpacity style={[BASE_STYLES.btnPrimary, styles.actionBtn]} onPress={handleRecibir} activeOpacity={0.88}>
                            <Text style={BASE_STYLES.btnPrimaryText}>Marcar como Recibida</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[BASE_STYLES.btnSecondary, styles.actionBtn, styles.btnCancel]} onPress={handleCancelar} activeOpacity={0.8}>
                            <Text style={[BASE_STYLES.btnSecondaryText, styles.btnCancelText]}>Cancelar Compra</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </ScreenVariants.dashboard>
    );
};

const styles = StyleSheet.create({
    scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    backBtn: { padding: 8 },
    badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
    badgeText: { fontSize: 12, fontWeight: '700' },
    errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
    errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
    errorClose: { padding: 4 },
    card: { ...BASE_STYLES.card, gap: 16 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 8 },
    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
    infoItem: { minWidth: 140, flex: 1 },
    infoLabel: { fontSize: 12, color: PALETA.muted, marginBottom: 4 },
    infoValue: { fontSize: 14, color: PALETA.charcoal, fontWeight: '500' },
    totales: { gap: 12 },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: PALETA.creamBorder },
    totalLabel: { fontSize: 14, color: PALETA.muted },
    totalValue: { fontSize: 16, color: PALETA.charcoal, fontWeight: '600' },
    descuento: { color: PALETA.greenText },
    totalFinal: { borderBottomWidth: 0, paddingTop: 16 },
    totalFinalLabel: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
    totalFinalValue: { fontSize: 22, fontWeight: '700', color: PALETA.greenText },
    actionsCard: { ...BASE_STYLES.card, flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
    actionBtn: { flex: 1 },
    btnCancel: { borderColor: PALETA.roseText },
    btnCancelText: { color: PALETA.roseText },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 16 },
    loadingText: { fontSize: 16, color: PALETA.muted },
});