// packages/shared/features/fabril/production/screens/DetalleOrdenScreen.tsx
// Pantalla DETALLE DE ORDEN DE PRODUCCIÓN - Cabecera + fases + insumos + mermas + seguimiento.
// Funcionalidad: Ver orden completa, cambiar estado (iniciar, completar, cancelar).

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { obtenerOrdenProduccion, listarFasesOrden, listarMermasProduccion, listarSeguimientos, iniciarOrden, completarOrden, cancelarOrden, crearSeguimiento } from "../api/production.api";
import { ESTADO_ORDEN_CONFIG } from "../types";
import type { OrdenProduccionUI, FaseProduccionUI, MermaProduccionUI, SeguimientoProduccionUI } from "../types";

interface DetalleOrdenScreenProps {
  routeParams?: {
    ordenId: number;
  };
}

export const DetalleOrdenScreen: React.FC<DetalleOrdenScreenProps> = ({ routeParams }) => {
  const { volver, reemplazar, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const ordenId = rawParams.ordenId as number;

  const [orden, setOrden] = useState<OrdenProduccionUI | null>(null);
  const [fases, setFases] = useState<FaseProduccionUI[]>([]);
  const [mermas, setMermas] = useState<MermaProduccionUI[]>([]);
  const [seguimientos, setSeguimientos] = useState<SeguimientoProduccionUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    evento: '',
    descripcion: '',
    responsable: '',
    observaciones: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (!ordenId) return;
    try {
      if (!isRefresh) setLoading(true);
      const [o, f, m, s] = await Promise.all([
        obtenerOrdenProduccion(ordenId),
        listarFasesOrden(ordenId),
        listarMermasProduccion({ id_orden: ordenId, page_size: 50 }),
        listarSeguimientos(ordenId),
      ]);
      setOrden(o);
      setFases(f);
      setMermas(extraerResultados(m));
      setSeguimientos(s);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar orden');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ordenId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

  const handleEstadoChange = async (nuevoEstado: string) => {
    if (!orden) return;
    try {
      let actualizada;
      if (nuevoEstado === 'en_proceso') actualizada = await iniciarOrden(orden.id_orden);
      else if (nuevoEstado === 'completada') actualizada = await completarOrden(orden.id_orden);
      else if (nuevoEstado === 'cancelada') actualizada = await cancelarOrden(orden.id_orden);
      else return;
      setOrden(actualizada);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al cambiar estado');
    }
  };

  const validateSeguimiento = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.evento.trim()) newErrors.evento = 'Evento obligatorio';
    if (!formData.descripcion.trim()) newErrors.descripcion = 'Descripción obligatoria';
    if (!formData.responsable.trim()) newErrors.responsable = 'Responsable obligatorio';
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleSubmitSeguimiento = async () => {
    if (!validateSeguimiento()) return;
    setFormLoading(true);
    try {
      await crearSeguimiento({
        id_orden: orden!.id_orden,
        evento: formData.evento.trim(),
        descripcion: formData.descripcion.trim(),
        responsable: formData.responsable.trim(),
        observaciones: formData.observaciones.trim() || undefined,
      });
      setModalVisible(false);
      setFormData({ evento: '', descripcion: '', responsable: '', observaciones: '' });
      fetchData();
    } catch (err: unknown) {
      setFormErrors({ submit: err instanceof Error ? err.message : 'Error al guardar' });
    } finally {
      setFormLoading(false);
    }
  };

  if (loading && !orden) {
    return <View style={styles.loadingContainer}><Text style={styles.loadingText}>Cargando orden...</Text></View>;
  }

  if (!orden) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Orden no encontrada</Text>
        <TouchableOpacity onPress={() => volver()} style={BASE_STYLES.btnSecondary} activeOpacity={0.8}>
          <Text style={BASE_STYLES.btnSecondaryText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const estado = (orden.estado || 'pendiente').toLowerCase();
  const estadoConfig = ESTADO_ORDEN_CONFIG[estado as keyof typeof ESTADO_ORDEN_CONFIG] || ESTADO_ORDEN_CONFIG.pendiente;

  const faseColumns = [
    { key: 'nombre_fase', header: 'Fase', flexBasis: 0.2 },
    { key: 'orden', header: 'Orden', flexBasis: 0.1 },
    { key: 'estado', header: 'Estado', flexBasis: 0.15 },
    { key: 'fecha_inicio', header: 'Inicio', flexBasis: 0.15, render: (f: any) => f.fecha_inicio?.split('T')[0] || '—' },
    { key: 'fecha_fin', header: 'Fin', flexBasis: 0.15, render: (f: any) => f.fecha_fin?.split('T')[0] || '—' },
    { key: 'observaciones', header: 'Observaciones', flexBasis: 0.25 },
  ];

  const mermaColumns = [
    { key: 'fecha_deteccion', header: 'Fecha', flexBasis: 0.15, render: (m: any) => m.fecha_deteccion?.split('T')[0] },
    { key: 'insumo_nombre', header: 'Materia Prima', flexBasis: 0.2 },
    { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
    { key: 'motivo', header: 'Motivo', flexBasis: 0.2 },
    { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
    { key: 'procesado', header: 'Estado', flexBasis: 0.1, render: (m: any) => m.procesado ? 'Procesado' : 'Pendiente' },
  ];

  const seguimientoColumns = [
    { key: 'fecha', header: 'Fecha', flexBasis: 0.15, render: (s: any) => s.fecha?.split('T')[0] },
    { key: 'evento', header: 'Evento', flexBasis: 0.15 },
    { key: 'descripcion', header: 'Descripción', flexBasis: 0.3 },
    { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
    { key: 'observaciones', header: 'Observaciones', flexBasis: 0.25 },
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
              <Text style={BASE_STYLES.title}>Orden #{orden.numero_orden}</Text>
              <Text style={BASE_STYLES.subtitle}>{orden.producto_nombre || 'Producto'}</Text>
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
              <Text style={styles.infoLabel}>Producto</Text>
              <Text style={styles.infoValue}>{orden.producto_nombre || `ID: ${orden.id_producto}`}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Cantidad a Producir</Text>
              <Text style={styles.infoValue}>{orden.cantidad_producir} {orden.cantidad_producida !== undefined ? ` (Producida: ${orden.cantidad_producida})` : ''}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Fecha Programada</Text>
              <Text style={styles.infoValue}>{orden.fecha_programada?.split('T')[0] || '—'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Prioridad</Text>
              <Text style={styles.infoValue}>{orden.prioridad?.charAt(0).toUpperCase() + orden.prioridad?.slice(1) || '—'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Responsable</Text>
              <Text style={styles.infoValue}>{orden.responsable || '—'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Fecha Inicio</Text>
              <Text style={styles.infoValue}>{orden.fecha_inicio?.split('T')[0] || '—'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Fecha Fin</Text>
              <Text style={styles.infoValue}>{orden.fecha_fin?.split('T')[0] || '—'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Costo Total</Text>
              <Text style={styles.infoValue}>S/${Number(orden.costo_total || 0).toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Fases */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fases de Producción ({fases.length})</Text>
          <InventarioTable
            data={fases}
            columns={faseColumns}
            emptyMessage="No hay fases registradas"
            loading={loading}
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        </View>

        {/* Mermas */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Mermas ({mermas.length})</Text>
            <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => {}} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>+ Registrar Merma</Text>
            </TouchableOpacity>
          </View>
          <InventarioTable
            data={mermas}
            columns={mermaColumns}
            emptyMessage="No hay mermas registradas"
            loading={loading}
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        </View>

        {/* Seguimiento */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Seguimiento ({seguimientos.length})</Text>
            <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => { setModalVisible(true); }} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>+ Agregar Seguimiento</Text>
            </TouchableOpacity>
          </View>
          <InventarioTable
            data={seguimientos}
            columns={seguimientoColumns}
            emptyMessage="No hay seguimientos registrados"
            loading={loading}
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        </View>

        {/* Acciones de estado */}
        {estado === 'pendiente' && (
          <View style={styles.actionsCard}>
            <TouchableOpacity style={[BASE_STYLES.btnPrimary, styles.actionBtn]} onPress={() => handleEstadoChange('en_proceso')} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>Iniciar Producción</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[BASE_STYLES.btnSecondary, styles.actionBtn, styles.btnCancel]} onPress={() => handleEstadoChange('cancelada')} activeOpacity={0.8}>
              <Text style={[BASE_STYLES.btnSecondaryText, styles.btnCancelText]}>Cancelar Orden</Text>
            </TouchableOpacity>
          </View>
        )}
        {estado === 'en_proceso' && (
          <View style={styles.actionsCard}>
            <TouchableOpacity style={[BASE_STYLES.btnPrimary, styles.actionBtn]} onPress={() => handleEstadoChange('completada')} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>Marcar como Completada</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[BASE_STYLES.btnSecondary, styles.actionBtn, styles.btnCancel]} onPress={() => handleEstadoChange('cancelada')} activeOpacity={0.8}>
              <Text style={[BASE_STYLES.btnSecondaryText, styles.btnCancelText]}>Cancelar Orden</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Modal Agregar Seguimiento */}
        <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay} onTouchStart={() => setModalVisible(false)}>
            <View style={[styles.modalContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Agregar Seguimiento</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalClose} activeOpacity={0.7}>
                  <Ionicons name="close" size={24} color={PALETA.muted} />
                </TouchableOpacity>
              </View>
              {formErrors.submit && (
                <View style={styles.modalError}>
                  <Text style={styles.modalErrorText}>{formErrors.submit}</Text>
                </View>
              )}
              <ScrollView contentContainerStyle={styles.modalForm}>
                <FormField
                  label="Evento *"
                  value={formData.evento}
                  onChangeText={v => handleFormChange('evento', v)}
                  placeholder="Ej: Inicio de fase, Incidencia, Finalización"
                  required
                  error={formErrors.evento}
                />
                <FormField
                  label="Descripción *"
                  value={formData.descripcion}
                  onChangeText={v => handleFormChange('descripcion', v)}
                  placeholder="Descripción detallada del evento"
                  multiline
                  numberOfLines={3}
                  required
                  error={formErrors.descripcion}
                />
                <FormField
                  label="Responsable *"
                  value={formData.responsable}
                  onChangeText={v => handleFormChange('responsable', v)}
                  placeholder="Nombre del responsable"
                  required
                  error={formErrors.responsable}
                />
                <FormField
                  label="Observaciones (opcional)"
                  value={formData.observaciones}
                  onChangeText={v => handleFormChange('observaciones', v)}
                  placeholder="Observaciones adicionales"
                  multiline
                  numberOfLines={3}
                />
              </ScrollView>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => setModalVisible(false)} activeOpacity={0.8}>
                  <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[BASE_STYLES.btnPrimary, formLoading && styles.btnLoading]} onPress={handleSubmitSeguimiento} disabled={formLoading} activeOpacity={0.88}>
                  <Text style={BASE_STYLES.btnPrimaryText}>{formLoading ? 'Guardando...' : 'Guardar Seguimiento'}</Text>
                </TouchableOpacity>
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
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  infoItem: { minWidth: 140, flex: 1 },
  infoLabel: { fontSize: 12, color: PALETA.muted, marginBottom: 4 },
  infoValue: { fontSize: 14, color: PALETA.charcoal, fontWeight: '500' },
  actionsCard: { ...BASE_STYLES.card, flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  actionBtn: { flex: 1 },
  btnCancel: { borderColor: PALETA.roseText },
  btnCancelText: { color: PALETA.roseText },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 16 },
  loadingText: { fontSize: 16, color: PALETA.muted },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  modalContent: { backgroundColor: PALETA.white, borderRadius: 16, padding: 16, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalClose: { padding: 8 },
  modalError: { backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12, marginBottom: 12 },
  modalErrorText: { color: PALETA.roseText, fontSize: 13, textAlign: 'center' },
  modalForm: { gap: 16, maxHeight: 400 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 16 },
  btnLoading: { opacity: 0.8 },
});

function extraerResultados<T>(respuesta: RespuestaPaginada<T> | T[]): T[] {
  if (Array.isArray(respuesta)) return respuesta;
  return respuesta.results ?? [];
}

interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}