// packages/shared/features/fabril/purchases/screens/RegistrarCompraScreen.tsx
// Formulario TRANSACCIONAL para registrar compra (cabecera + líneas dinámicas).
// Flujo: Cabecera (proveedor, factura, tipo) + N líneas (insumo, cantidad, precio, lote, vencimiento, obs).
// POST /api/compras/sp/registrar-compra/ (transaccional en backend).

import React, { useEffect, useState, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Modal, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarProveedores, registrarCompra } from "../api/purchases.api";
import { TIPOS_FACTURA } from "../types";
import { listarMateriasPrimas } from "@/features/fabril/api/fabril.api";
import type { Proveedor } from "@/types/inventario";
import type { MateriaPrima } from "@/types/inventario";

interface LineaCompra {
    id: string;
    id_insumo: number;
    insumo_nombre: string;
    cantidad: number;
    precio_unitario: number;
    lote: string;
    fecha_vencimiento: string;
    observaciones: string;
}

export const RegistrarCompraScreen: React.FC = () => {
    const { reemplazar, volver } = useNavegacion();
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [materias, setMaterias] = useState<MateriaPrima[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    // Modales para selectores
    const [proveedorModal, setProveedorModal] = useState(false);
    const [materiaModal, setMateriaModal] = useState(false);

    // Cabecera
    const [cabecera, setCabecera] = useState({
        id_proveedor: 0,
        numero_factura: '',
        tipo_factura: 'factura',
    });

    // Líneas dinámicas
    const [lineas, setLineas] = useState<LineaCompra[]>([]);
    const [nuevaLinea, setNuevaLinea] = useState<LineaCompra>({
        id: '',
        id_insumo: 0,
        insumo_nombre: '',
        cantidad: 0,
        precio_unitario: 0,
        lote: '',
        fecha_vencimiento: new Date().toISOString().split('T')[0],
        observaciones: '',
    });

    useEffect(() => {
        Promise.all([listarProveedores(), listarMateriasPrimas()])
            .then(([p, m]) => {
                setProveedores(p.results);
                setMaterias(m);
            })
            .catch(() => { });
    }, []);

    // Opciones para los modales de selección
    const proveedorOptions = useMemo(() => proveedores.map(p => ({
        value: p.id_proveedor,
        label: p.nombre,
    })), [proveedores]);

    const materiaOptions = useMemo(() => materias.map(m => ({
        value: m.id_insumo,
        label: m.nombre,
        sub: `Unidad: ${m.unidad_medida} · Stock: ${m.stock_minimo}`,
    })), [materias]);

    const handleCabeceraChange = (field: string, value: string | number) => {
        setCabecera(prev => ({ ...prev, [field]: value }));
    };

    const handleNuevaLineaChange = (field: keyof LineaCompra, value: string | number) => {
        setNuevaLinea(prev => ({ ...prev, [field]: value }));
    };

    const handleInsumoSelect = (insumoId: number) => {
        const insumo = materias.find(m => m.id_insumo === insumoId);
        setNuevaLinea(prev => ({
            ...prev,
            id_insumo: insumoId,
            insumo_nombre: insumo?.nombre ?? '',
        }));
    };

    const agregarLinea = () => {
        setErrorMsg("");
        if (!nuevaLinea.id_insumo || nuevaLinea.cantidad <= 0 || nuevaLinea.precio_unitario < 0) {
            setErrorMsg('Complete materia prima, cantidad > 0 y precio ≥ 0');
            return;
        }
        const nueva: LineaCompra = {
            ...nuevaLinea,
            id: Date.now().toString(),
        };
        setLineas(prev => [...prev, nueva]);
        setNuevaLinea({
            id: '',
            id_insumo: 0,
            insumo_nombre: '',
            cantidad: 0,
            precio_unitario: 0,
            lote: '',
            fecha_vencimiento: new Date().toISOString().split('T')[0],
            observaciones: '',
        });
    };

    const eliminarLinea = (id: string) => {
        setLineas(prev => prev.filter(l => l.id !== id));
    };

    const handleSubmit = async () => {
        setSubmitted(true);
        setErrorMsg("");
        if (!cabecera.id_proveedor || !cabecera.numero_factura.trim()) {
            setErrorMsg('Proveedor y número de factura son obligatorios');
            return;
        }
        if (lineas.length === 0) {
            setErrorMsg('Agregue al menos una línea de detalle');
            return;
        }

        setLoading(true);
        try {
            await registrarCompra({
                id_proveedor: cabecera.id_proveedor,
                numero_factura: cabecera.numero_factura.trim(),
                tipo_factura: cabecera.tipo_factura,
                detalles: lineas.map(l => ({
                    id_insumo: l.id_insumo,
                    cantidad: l.cantidad,
                    precio_unitario: l.precio_unitario,
                    lote: l.lote || undefined,
                    fecha_vencimiento: l.fecha_vencimiento || undefined,
                    observaciones: l.observaciones || undefined,
                })),
            });
            reemplazar('compras');
        } catch (err: unknown) {
            setErrorMsg(err instanceof Error ? err.message : 'Error al registrar compra');
        } finally {
            setLoading(false);
        }
    };

    const totalCompra = lineas.reduce((acc, l) => acc + (l.cantidad * l.precio_unitario), 0);

    const columns = [
        { key: 'insumo_nombre', header: 'Materia Prima', flexBasis: 0.3 },
        { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
        { key: 'precio_unitario', header: 'Precio', flexBasis: 0.12, render: (l: LineaCompra) => `S/${l.precio_unitario.toFixed(2)}` },
        { key: 'subtotal', header: 'Subtotal', flexBasis: 0.12, render: (l: LineaCompra) => `S/${(l.cantidad * l.precio_unitario).toFixed(2)}` },
        { key: 'lote', header: 'Lote', flexBasis: 0.12 },
        { key: 'fecha_vencimiento', header: 'Vencimiento', flexBasis: 0.14 },
        {
            key: 'acciones', header: 'Acción', flexBasis: 0.1, render: (l: LineaCompra) => (
                <TouchableOpacity onPress={() => eliminarLinea(l.id)} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Eliminar línea">
                    <Ionicons name="trash-outline" size={18} color={PALETA.roseText} />
                </TouchableOpacity>
            )
        },
    ];

    return (
        <ScreenVariants.dashboard backgroundColor="crema">
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
                            <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
                        </TouchableOpacity>
                        <View>
                            <Text style={BASE_STYLES.title}>Registrar Compra</Text>
                            <Text style={BASE_STYLES.subtitle}>Transaccional: cabecera + líneas detalle</Text>
                        </View>
                    </View>
                    <View style={styles.headerRight}>
                        <View style={[BASE_STYLES.badgeCount, { backgroundColor: PALETA.greenBg }]}>
                            <Text style={[BASE_STYLES.badgeCountText, { color: PALETA.greenText }]}>Total: S/${totalCompra.toFixed(2)}</Text>
                        </View>
                    </View>
                </View>

                {!!errorMsg && (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorBannerText}>{errorMsg}</Text>
                    </View>
                )}

                {/* Cabecera: Tipo Factura arriba según diseño aprobado */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Cabecera</Text>
                    <View style={styles.formRow}>
                        <View style={styles.formCol}>
                            <Text style={BASE_STYLES.label}>Tipo Factura *</Text>
                            <View style={styles.segmented}>
                                {TIPOS_FACTURA.map(({ value, label }) => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[styles.segment, cabecera.tipo_factura === value && styles.segmentActive]}
                                        onPress={() => handleCabeceraChange('tipo_factura', value)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={[styles.segmentText, cabecera.tipo_factura === value && styles.segmentTextActive]}>
                                            {label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>
                    <View style={styles.formRow}>
                        <View style={styles.formCol}>
                            <Text style={BASE_STYLES.label}>Proveedor *</Text>
                            <TouchableOpacity
                                style={[styles.selectField, submitted && !cabecera.id_proveedor && { borderColor: PALETA.roseText }]}
                                onPress={() => setProveedorModal(true)}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.selectFieldText, !cabecera.id_proveedor && styles.selectPlaceholder]}>
                                    {cabecera.id_proveedor
                                        ? proveedores.find(p => p.id_proveedor === cabecera.id_proveedor)?.nombre
                                        : 'Seleccionar proveedor...'}
                                </Text>
                                <Ionicons name="chevron-down" size={18} color={PALETA.muted} />
                            </TouchableOpacity>
                            {submitted && !cabecera.id_proveedor && <Text style={styles.errorText}>Obligatorio</Text>}
                        </View>
                        <View style={styles.formCol}>
                            <FormField
                                label="N° Factura"
                                value={cabecera.numero_factura}
                                onChangeText={v => handleCabeceraChange('numero_factura', v)}
                                placeholder="FAC-001"
                                required
                                error={submitted && !cabecera.numero_factura ? 'Obligatorio' : undefined}
                            />
                        </View>
                    </View>
                </View>

                {/* Nueva línea */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Agregar Línea</Text>
                    <View style={styles.formRow}>
                        <View style={styles.formCol}>
                            <Text style={BASE_STYLES.label}>Materia Prima *</Text>
                            <TouchableOpacity
                                style={[styles.selectField, submitted && !nuevaLinea.id_insumo && { borderColor: PALETA.roseText }]}
                                onPress={() => setMateriaModal(true)}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.selectFieldText, !nuevaLinea.id_insumo && styles.selectPlaceholder]}>
                                    {nuevaLinea.insumo_nombre || 'Seleccionar materia prima...'}
                                </Text>
                                <Ionicons name="chevron-down" size={18} color={PALETA.muted} />
                            </TouchableOpacity>
                            {submitted && !nuevaLinea.id_insumo && <Text style={styles.errorText}>Obligatorio</Text>}
                        </View>
                        <View style={styles.formCol}>
                            <FormField
                                label="Cantidad"
                                value={String(nuevaLinea.cantidad)}
                                onChangeText={v => handleNuevaLineaChange('cantidad', Number(v) || 0)}
                                placeholder="0.00"
                                keyboardType="decimal-pad"
                                required
                                error={submitted && nuevaLinea.cantidad <= 0 ? 'Inválida' : undefined}
                            />
                        </View>
                    </View>
                    <View style={styles.formRow}>
                        <View style={styles.formCol}>
                            <FormField
                                label="Precio Unitario"
                                value={String(nuevaLinea.precio_unitario)}
                                onChangeText={v => handleNuevaLineaChange('precio_unitario', Number(v) || 0)}
                                placeholder="0.00"
                                keyboardType="decimal-pad"
                                required
                                error={submitted && nuevaLinea.precio_unitario < 0 ? 'Inválido' : undefined}
                            />
                        </View>
                        <View style={styles.formCol}>
                            <FormField
                                label="Lote"
                                value={nuevaLinea.lote}
                                onChangeText={v => handleNuevaLineaChange('lote', v)}
                                placeholder="Lote opcional"
                            />
                        </View>
                    </View>
                    <View style={styles.formRow}>
                        <View style={styles.formCol}>
                            <FormField
                                label="Fecha Vencimiento"
                                value={nuevaLinea.fecha_vencimiento}
                                onChangeText={v => handleNuevaLineaChange('fecha_vencimiento', v)}
                                placeholder="YYYY-MM-DD"
                                keyboardType="default"
                            />
                        </View>
                        <View style={styles.formCol}>
                            <FormField
                                label="Observaciones"
                                value={nuevaLinea.observaciones}
                                onChangeText={v => handleNuevaLineaChange('observaciones', v)}
                                placeholder="Observaciones"
                                multiline
                                numberOfLines={2}
                            />
                        </View>
                    </View>
                    <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={agregarLinea} activeOpacity={0.8}>
                        <Text style={BASE_STYLES.btnSecondaryText}>+ Agregar Línea</Text>
                    </TouchableOpacity>
                </View>

                {/* Tabla de líneas */}
                {lineas.length > 0 && (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Líneas de Compra ({lineas.length})</Text>
                        <InventarioTable
                            data={lineas}
                            columns={columns}
                            emptyMessage="No hay líneas"
                        />
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Total:</Text>
                            <Text style={styles.totalValue}>S/${totalCompra.toFixed(2)}</Text>
                        </View>
                    </View>
                )}

                {/* Botones finales */}
                <View style={styles.buttonRow}>
                    <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => volver()} disabled={loading} activeOpacity={0.8}>
                        <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[BASE_STYLES.btnPrimary, loading && styles.btnLoading]} onPress={handleSubmit} disabled={loading} activeOpacity={0.88}>
                        <Text style={BASE_STYLES.btnPrimaryText}>{loading ? 'Registrando...' : 'Registrar Compra'}</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Modal Proveedor */}
            <Modal visible={proveedorModal} transparent animationType="fade" onRequestClose={() => setProveedorModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Seleccionar Proveedor</Text>
                            <TouchableOpacity onPress={() => setProveedorModal(false)} activeOpacity={0.7}>
                                <Ionicons name="close" size={22} color={PALETA.muted} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={proveedorOptions}
                            keyExtractor={item => String(item.value)}
                            keyboardShouldPersistTaps="handled"
                            style={{ maxHeight: 420 }}
                            ListEmptyComponent={<Text style={styles.emptyList}>Sin proveedores</Text>}
                            renderItem={({ item }) => {
                                const selected = String(item.value) === String(cabecera.id_proveedor);
                                return (
                                    <TouchableOpacity
                                        style={[styles.optionRow, selected && styles.optionRowActive]}
                                        onPress={() => { handleCabeceraChange('id_proveedor', Number(item.value)); setProveedorModal(false); }}
                                        activeOpacity={0.8}
                                    >
                                        <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>{item.label}</Text>
                                        {selected && <Ionicons name="checkmark" size={18} color={PALETA.white} />}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    </View>
                </View>
            </Modal>

            {/* Modal Materia Prima */}
            <Modal visible={materiaModal} transparent animationType="fade" onRequestClose={() => setMateriaModal(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Seleccionar Materia Prima</Text>
                            <TouchableOpacity onPress={() => setMateriaModal(false)} activeOpacity={0.7}>
                                <Ionicons name="close" size={22} color={PALETA.muted} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={materiaOptions}
                            keyExtractor={item => String(item.value)}
                            keyboardShouldPersistTaps="handled"
                            style={{ maxHeight: 420 }}
                            ListEmptyComponent={<Text style={styles.emptyList}>Sin materias primas</Text>}
                            renderItem={({ item }) => {
                                const selected = String(item.value) === String(nuevaLinea.id_insumo);
                                return (
                                    <TouchableOpacity
                                        style={[styles.optionRow, selected && styles.optionRowActive]}
                                        onPress={() => { handleInsumoSelect(Number(item.value)); setMateriaModal(false); }}
                                        activeOpacity={0.8}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>{item.label}</Text>
                                            <Text style={[styles.optionSub, selected && styles.optionLabelActive]}>{item.sub}</Text>
                                        </View>
                                        {selected && <Ionicons name="checkmark" size={18} color={PALETA.white} />}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    </View>
                </View>
            </Modal>

        </ScreenVariants.dashboard>
    );
};

const styles = StyleSheet.create({
    scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    backBtn: { padding: 8 },
    card: { ...BASE_STYLES.card, gap: 16 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 8 },
    formRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
    formCol: { flex: 1, minWidth: 200 },
    selectField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, paddingHorizontal: 12, minHeight: 44 },
    selectFieldText: { flex: 1, fontSize: 14, color: PALETA.charcoal },
    selectPlaceholder: { color: PALETA.muted },
    errorText: { fontSize: 12, color: PALETA.roseText },
    errorBanner: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
    errorBannerText: { fontSize: 13, color: PALETA.roseText, fontWeight: '600' },
    segmented: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
    segment: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, alignItems: 'center' },
    segmentActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
    segmentText: { fontSize: 13, color: PALETA.charcoal, fontWeight: '500' },
    segmentTextActive: { color: PALETA.white },
    totalRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 16, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: PALETA.creamBorder },
    totalLabel: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal },
    totalValue: { fontSize: 20, fontWeight: '700', color: PALETA.greenText },
    buttonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
    btnLoading: { opacity: 0.8 },
    actionBtn: { padding: 6, borderRadius: 8 },
    // Modales
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 16 },
    modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    modalTitle: { fontSize: 17, fontWeight: '700', color: PALETA.charcoal },
    optionRow: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: PALETA.creamBorder, backgroundColor: PALETA.creamBg, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
    optionRowActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
    optionLabel: { fontSize: 14, fontWeight: '600', color: PALETA.charcoal },
    optionSub: { fontSize: 11, color: PALETA.muted, marginTop: 2 },
    optionLabelActive: { color: '#fff' },
    emptyList: { textAlign: 'center', color: PALETA.muted, padding: 20 },
});