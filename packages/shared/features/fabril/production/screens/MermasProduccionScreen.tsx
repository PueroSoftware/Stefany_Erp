// packages/shared/features/fabril/production/screens/MermasProduccionScreen.tsx
// Pantalla MERMAS DE PRODUCCIÓN - Lista + Form crear merma + procesar.
// Funcionalidad: Registrar mermas de una orden de producción, marcar como procesadas.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, TextInput, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarMermasProduccion, crearMermaProduccion, procesarMermaProduccion } from "../api/production.api";
import { MERMA_PRODUCCION_CAMPOS } from "../types";

interface MermasProduccionScreenProps {
  routeParams?: {
    ordenId?: number;
  };
}

export const MermasProduccionScreen: React.FC<MermasProduccionScreenProps> = ({ routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const ordenId = rawParams.ordenId as number | undefined;

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modal crear merma
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    id_orden: ordenId ? String(ordenId) : '',
    id_insumo: '',
    cantidad: '',
    motivo: '',
    responsable: '',
    observaciones: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const response = await listarMermasProduccion({ 
        id_orden: ordenId, 
        page_size: 50 
      });
      setData(response.results);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar mermas');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ordenId]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

  const validateMerma = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.id_orden) newErrors.id_orden = 'Seleccione orden de producción';
    if (!formData.id_insumo) newErrors.id_insumo = 'Seleccione materia prima';
    if (!formData.cantidad || Number(formData.cantidad) <= 0) newErrors.cantidad = 'Cantidad inválida';
    if (!formData.motivo.trim()) newErrors.motivo = 'Motivo obligatorio';
    if (!formData.responsable.trim()) newErrors.responsable = 'Responsable obligatorio';
    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleCreateMerma = async () => {
    if (!validateMerma()) return;
    setFormLoading(true);
    try {
      await crearMermaProduccion({
        id_orden: Number(formData.id_orden),
        id_insumo: Number(formData.id_insumo),
        cantidad: Number(formData.cantidad),
        motivo: formData.motivo.trim(),
        responsable: formData.responsable.trim(),
        observaciones: formData.observaciones.trim() || undefined,
      });
      setModalVisible(false);
      setFormData({ id_orden: ordenId ? String(ordenId) : '', id_insumo: '', cantidad: '', motivo: '', responsable: '', observaciones: '' });
      fetchData();
    } catch (err: unknown) {
      setFormErrors({ submit: err instanceof Error ? err.message : 'Error al crear merma' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleProcesar = async (id: number) => {
    try {
      await procesarMermaProduccion(id);
      fetchData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al procesar');
    }
  };

  const columns = [
    { key: 'fecha_deteccion', header: 'Fecha', flexBasis: 0.12, render: (item: any) => item.fecha_deteccion?.split('T')[0] },
    { key: 'orden_numero', header: 'Orden', flexBasis: 0.12 },
    { key: 'insumo_nombre', header: 'Materia Prima', flexBasis: 0.2 },
    { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
    { key: 'motivo', header: 'Motivo', flexBasis: 0.18 },
    { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
    { key: 'procesado', header: 'Estado', flexBasis: 0.1, render: (item: any) => item.procesado ? 'Procesado' : 'Pendiente' },
    { key: 'acciones', header: 'Acción', flexBasis: 0.12, render: (item: any) => (
      <View style={styles.actionsCell}>
        {!item.procesado && (
          <TouchableOpacity onPress={() => handleProcesar(item.id_merma_produccion)} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Procesar">
            <Ionicons name="checkmark-circle-outline" size={20} color={PALETA.greenText} />
          </TouchableOpacity>
        )}
      </View>
    )},
  ];

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={BASE_STYLES.title}>Mermas de Producción</Text>
              <Text style={BASE_STYLES.subtitle}>Pérdidas, desperdicios y ajustes en producción</Text>
            </View>
          </View>
          <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => { setModalVisible(true); }} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>+ Registrar Merma</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError('')} style={styles.errorClose}>
              <Ionicons name="close" size={18} color={PALETA.roseText} />
            </TouchableOpacity>
          </View>
        )}

        <InventarioTable
          data={data}
          columns={columns}
          emptyMessage="No hay mermas registradas"
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />

        {/* Modal Crear Merma */}
        <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay} onTouchStart={() => setModalVisible(false)}>
            <View style={[styles.modalContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Registrar Merma de Producción</Text>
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
                  label="Orden de Producción *"
                  value={formData.id_orden}
                  onChangeText={v => handleFormChange('id_orden', v)}
                  placeholder="ID de orden de producción"
                  keyboardType="numeric"
                  required
                  error={formErrors.id_orden}
                />
                <FormField
                  label="Materia Prima *"
                  value={formData.id_insumo}
                  onChangeText={v => handleFormChange('id_insumo', v)}
                  placeholder="ID de materia prima"
                  keyboardType="numeric"
                  required
                  error={formErrors.id_insumo}
                />
                <FormField
                  label="Cantidad *"
                  value={formData.cantidad}
                  onChangeText={v => handleFormChange('cantidad', v)}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  required
                  error={formErrors.cantidad}
                />
                <FormField
                  label="Motivo *"
                  value={formData.motivo}
                  onChangeText={v => handleFormChange('motivo', v)}
                  placeholder="Ej: Desperdicio, Rotura, Vencimiento"
                  required
                  error={formErrors.motivo}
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
                  placeholder="Detalles adicionales"
                  multiline
                  numberOfLines={3}
                />
              </ScrollView>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => setModalVisible(false)} activeOpacity={0.8}>
                  <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[BASE_STYLES.btnPrimary, formLoading && styles.btnLoading]} onPress={handleCreateMerma} disabled={formLoading} activeOpacity={0.88}>
                  <Text style={BASE_STYLES.btnPrimaryText}>{formLoading ? 'Guardando...' : 'Crear Merma'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScreenVariants.dashboard>
  );
};

const columns = [
  { key: 'fecha_deteccion', header: 'Fecha', flexBasis: 0.12, render: (item: any) => item.fecha_deteccion?.split('T')[0] },
  { key: 'orden_numero', header: 'Orden', flexBasis: 0.12 },
  { key: 'insumo_nombre', header: 'Materia Prima', flexBasis: 0.2 },
  { key: 'cantidad', header: 'Cantidad', flexBasis: 0.1 },
  { key: 'motivo', header: 'Motivo', flexBasis: 0.18 },
  { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
  { key: 'procesado', header: 'Estado', flexBasis: 0.1, render: (item: any) => item.procesado ? 'Procesado' : 'Pendiente' },
  { key: 'acciones', header: 'Acción', flexBasis: 0.12, render: (item: any) => (
    <View style={styles.actionsCell}>
      {!item.procesado && (
        <TouchableOpacity onPress={() => {}} style={styles.actionBtn} activeOpacity={0.7} accessibilityLabel="Procesar">
          <Ionicons name="checkmark-circle-outline" size={20} color={PALETA.greenText} />
        </TouchableOpacity>
      )}
    </View>
  )},
];

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
  errorClose: { padding: 4 },
  actionsCell: { justifyContent: 'center', alignItems: 'flex-end', paddingRight: 16 },
  actionBtn: { padding: 6, borderRadius: 8 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  modalContent: { ...BASE_STYLES.card, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalClose: { padding: 8 },
  modalError: { backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12, marginBottom: 12 },
  modalErrorText: { color: PALETA.roseText, fontSize: 13, textAlign: 'center' },
  modalForm: { gap: 16, maxHeight: 400 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 16 },
  btnLoading: { opacity: 0.8 },
});