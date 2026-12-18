// packages/shared/features/fabril/pos/screens/DetallePedidoScreen.tsx
// Detalle de pedido — Cabecera, líneas, pagos, envíos. Acciones confirmar/cambiar estado.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { obtenerPedido, listarDetallesVenta, listarPagos, listarEnvios, crearPago, cambiarEstadoPedido } from "../api/pos.api";
import { ESTADO_PEDIDO_CONFIG, ESTADO_PAGO_CONFIG, ESTADO_ENVIO_CONFIG, METODOS_PAGO } from "../types";
import type { PedidoUI, DetalleVentaUI, PagoUI, EnvioUI } from "../types";

interface DetallePedidoScreenProps { routeParams?: { pedidoId: number }; }

export const DetallePedidoScreen: React.FC<DetallePedidoScreenProps> = ({ routeParams }) => {
  const { volver, parametros } = useNavegacion();
  const pedidoId = (routeParams ?? parametros ?? {}).pedidoId as number;

  const [pedido, setPedido] = useState<PedidoUI | null>(null);
  const [detalles, setDetalles] = useState<DetalleVentaUI[]>([]);
  const [pagos, setPagos] = useState<PagoUI[]>([]);
  const [envios, setEnvios] = useState<EnvioUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalPago, setModalPago] = useState(false);
  const [formData, setFormData] = useState({ monto: '', metodo_pago: 'efectivo', referencia: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!pedidoId) return;
    try {
      setLoading(true);
      const [p, d, pg, e] = await Promise.all([
        obtenerPedido(pedidoId), listarDetallesVenta(pedidoId), listarPagos(pedidoId), listarEnvios({ id_pedido: pedidoId }),
      ]);
      setPedido(p);
      setDetalles(d);
      setPagos(pg);
      setEnvios(e.results);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar pedido');
    } finally {
      setLoading(false);
    }
  }, [pedidoId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCambiarEstado = async (estado: string) => {
    try {
      const actualizado = await cambiarEstadoPedido(pedidoId, estado);
      setPedido(actualizado);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al cambiar estado');
    }
  };

  const validatePago = (): boolean => {
    const errs: Record<string, string> = {};
    if (!formData.monto || Number(formData.monto) <= 0) errs.monto = 'Monto inválido';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCrearPago = async () => {
    if (!validatePago()) return;
    setFormLoading(true);
    try {
      await crearPago({ id_pedido: pedidoId, monto: Number(formData.monto), metodo_pago: formData.metodo_pago, referencia: formData.referencia || undefined });
      setModalPago(false);
      setFormData({ monto: '', metodo_pago: 'efectivo', referencia: '' });
      fetchData();
    } catch (err: unknown) {
      setFormErrors({ submit: err instanceof Error ? err.message : 'Error al registrar pago' });
    } finally {
      setFormLoading(false);
    }
  };

  if (loading && !pedido) return <View style={styles.loadingContainer}><Text style={styles.loadingText}>Cargando pedido...</Text></View>;
  if (!pedido) return <View style={styles.loadingContainer}><Text style={styles.loadingText}>Pedido no encontrado</Text><TouchableOpacity onPress={() => volver()} style={BASE_STYLES.btnSecondary}><Text style={BASE_STYLES.btnSecondaryText}>Volver</Text></TouchableOpacity></View>;

  const estado = (pedido.estado || 'pendiente').toLowerCase();
  const estadoCfg = ESTADO_PEDIDO_CONFIG[estado as keyof typeof ESTADO_PEDIDO_CONFIG] || ESTADO_PEDIDO_CONFIG.pendiente;

  const detalleColumns = [
    { key: 'producto_nombre', header: 'Producto', flexBasis: 0.3 },
    { key: 'cantidad', header: 'Cantidad', flexBasis: 0.12 },
    { key: 'precio_unitario', header: 'Precio', flexBasis: 0.15, render: (d: DetalleVentaUI) => `S/${Number(d.precio_unitario).toFixed(2)}` },
    { key: 'subtotal', header: 'Subtotal', flexBasis: 0.15, render: (d: DetalleVentaUI) => `S/${Number(d.subtotal).toFixed(2)}` },
  ];

  const pagoColumns = [
    { key: 'fecha_pago', header: 'Fecha', flexBasis: 0.2, render: (p: PagoUI) => p.fecha_pago?.split('T')[0] },
    { key: 'metodo_pago', header: 'Método', flexBasis: 0.18 },
    { key: 'monto', header: 'Monto', flexBasis: 0.18, render: (p: PagoUI) => `S/${Number(p.monto).toFixed(2)}` },
    { key: 'estado', header: 'Estado', flexBasis: 0.2, render: (p: PagoUI) => {
      const c = ESTADO_PAGO_CONFIG[p.estado as keyof typeof ESTADO_PAGO_CONFIG] || ESTADO_PAGO_CONFIG.pendiente;
      return <View style={[styles.badge, { backgroundColor: PALETA[c.badge] }]}><Text style={[styles.badgeText, { color: PALETA[c.badgeText] }]}>{c.label}</Text></View>;
    }},
  ];

  const envioColumns = [
    { key: 'numero_pedido', header: 'Pedido', flexBasis: 0.16 },
    { key: 'direccion', header: 'Dirección', flexBasis: 0.26 },
    { key: 'tipo_envio', header: 'Tipo', flexBasis: 0.14 },
    { key: 'estado', header: 'Estado', flexBasis: 0.18, render: (e: EnvioUI) => {
      const c = ESTADO_ENVIO_CONFIG[e.estado as keyof typeof ESTADO_ENVIO_CONFIG] || ESTADO_ENVIO_CONFIG.pendiente;
      return <View style={[styles.badge, { backgroundColor: PALETA[c.badge] }]}><Text style={[styles.badgeText, { color: PALETA[c.badgeText] }]}>{c.label}</Text></View>;
    }},
    { key: 'responsable', header: 'Responsable', flexBasis: 0.18 },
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
              <Text style={BASE_STYLES.title}>Pedido #{pedido.numero_pedido}</Text>
              <Text style={BASE_STYLES.subtitle}>{pedido.cliente_nombre || 'Mostrador'}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: PALETA[estadoCfg.badge] }]}>
            <Text style={[styles.badgeText, { color: PALETA[estadoCfg.badgeText] }]}>{estadoCfg.label}</Text>
          </View>
        </View>

        {error && <View style={styles.errorBanner}><Text style={styles.errorText}>{error}</Text></View>}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Información</Text>
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>Fecha</Text><Text style={styles.infoValue}>{pedido.fecha_pedido?.split('T')[0]}</Text></View>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>Método de Pago</Text><Text style={styles.infoValue}>{pedido.metodo_pago}</Text></View>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>Subtotal</Text><Text style={styles.infoValue}>S/${Number(pedido.subtotal).toFixed(2)}</Text></View>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>IVA</Text><Text style={styles.infoValue}>S/${Number(pedido.iva).toFixed(2)}</Text></View>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>Descuento</Text><Text style={styles.infoValue}>S/${Number(pedido.descuento).toFixed(2)}</Text></View>
            <View style={styles.infoItem}><Text style={styles.infoLabel}>Total</Text><Text style={[styles.infoValue, styles.totalValue]}>S/${Number(pedido.total).toFixed(2)}</Text></View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Líneas del Pedido ({detalles.length})</Text>
          <InventarioTable data={detalles} columns={detalleColumns} emptyMessage="Sin líneas" loading={loading} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Pagos ({pagos.length})</Text>
            <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => setModalPago(true)} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>+ Registrar Pago</Text>
            </TouchableOpacity>
          </View>
          <InventarioTable data={pagos} columns={pagoColumns} emptyMessage="Sin pagos registrados" loading={loading} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Envíos ({envios.length})</Text>
          <InventarioTable data={envios} columns={envioColumns} emptyMessage="Sin envíos" loading={loading} />
        </View>

        <View style={styles.actionsCard}>
          <TouchableOpacity style={[BASE_STYLES.btnPrimary, styles.actionBtn]} onPress={() => handleCambiarEstado('confirmado')} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>Confirmar Pedido</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[BASE_STYLES.btnSecondary, styles.actionBtn]} onPress={() => handleCambiarEstado('cancelado')} activeOpacity={0.8}>
            <Text style={[BASE_STYLES.btnSecondaryText, styles.cancelText]}>Cancelar Pedido</Text>
          </TouchableOpacity>
        </View>

        <Modal visible={modalPago} animationType="slide" transparent={true} onRequestClose={() => setModalPago(false)}>
          <View style={styles.modalOverlay} onTouchStart={() => setModalPago(false)}>
            <View style={[styles.modalContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Registrar Pago</Text>
                <TouchableOpacity onPress={() => setModalPago(false)} style={styles.modalClose}><Ionicons name="close" size={24} color={PALETA.muted} /></TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={styles.modalForm}>
                <FormField label="Monto *" value={formData.monto} onChangeText={v => setFormData(p => ({ ...p, monto: v }))} placeholder="0.00" keyboardType="decimal-pad" required error={formErrors.monto} />
                <Text style={BASE_STYLES.label}>Método de Pago</Text>
                <View style={styles.segmented}>
                  {METODOS_PAGO.map(m => (
                    <TouchableOpacity key={m.value} style={[styles.segment, formData.metodo_pago === m.value && styles.segmentActive]} onPress={() => setFormData(p => ({ ...p, metodo_pago: m.value }))} activeOpacity={0.7}>
                      <Text style={[styles.segmentText, formData.metodo_pago === m.value && styles.segmentTextActive]}>{m.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <FormField label="Referencia (opcional)" value={formData.referencia} onChangeText={v => setFormData(p => ({ ...p, referencia: v }))} placeholder="N° de comprobante" />
              </ScrollView>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => setModalPago(false)}><Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text></TouchableOpacity>
                <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={handleCrearPago} disabled={formLoading}><Text style={BASE_STYLES.btnPrimaryText}>{formLoading ? 'Guardando...' : 'Guardar Pago'}</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  backBtn: { padding: 8 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  errorBanner: { backgroundColor: PALETA.roseBg, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13 },
  card: { ...BASE_STYLES.card, gap: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 8 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  infoItem: { minWidth: 140, flex: 1 },
  infoLabel: { fontSize: 12, color: PALETA.muted, marginBottom: 4 },
  infoValue: { fontSize: 14, color: PALETA.charcoal, fontWeight: '500' },
  totalValue: { color: PALETA.greenText, fontWeight: '700' },
  actionsCard: { ...BASE_STYLES.card, flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1 },
  cancelText: { color: PALETA.roseText },
  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  segment: { flex: 1, minWidth: 96, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, alignItems: 'center' },
  segmentActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
  segmentText: { fontSize: 12, color: PALETA.charcoal },
  segmentTextActive: { color: PALETA.white },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 16 },
  loadingText: { fontSize: 16, color: PALETA.muted },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  modalContent: { ...BASE_STYLES.card, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalClose: { padding: 8 },
  modalForm: { gap: 16, maxHeight: 400 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 16 },
});