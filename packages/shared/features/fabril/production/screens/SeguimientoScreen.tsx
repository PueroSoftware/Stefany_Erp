// packages/shared/features/fabril/production/screens/SeguimientoScreen.tsx
// Pantalla SEGUIMIENTO DE PRODUCCIÓN - Timeline de eventos de una orden.
// Funcionalidad: Ver historial cronológico, agregar eventos, filtrar.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, TextInput, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { InventarioTable } from "@/features/fabril/inventory/components/InventarioTable";
import { listarSeguimientos, crearSeguimiento } from "../api/production.api";
import { SEGUIMIENTO_CAMPOS } from "../types";
import type { SeguimientoProduccionUI } from "../types";

interface SeguimientoScreenProps {
  routeParams?: {
    ordenId: number;
    ordenNumero?: string;
  };
}

export const SeguimientoScreen: React.FC<SeguimientoScreenProps> = ({ routeParams }) => {
  const { volver, reemplazar, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const ordenId = rawParams.ordenId as number;
  const ordenNumero = rawParams.ordenNumero as string;

  const [data, setData] = useState<SeguimientoProduccionUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Modal crear seguimiento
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
      const response = await listarSeguimientos(ordenId);
      setData(response);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar seguimientos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ordenId]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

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

  const handleCreateSeguimiento = async () => {
    if (!validateSeguimiento()) return;
    setFormLoading(true);
    try {
      await crearSeguimiento({
        id_orden: ordenId,
        evento: formData.evento.trim(),
        descripcion: formData.descripcion.trim(),
        responsable: formData.responsable.trim(),
        observaciones: formData.observaciones.trim() || undefined,
      });
      setModalVisible(false);
      setFormData({ evento: '', descripcion: '', responsable: '', observaciones: '' });
      fetchData();
    } catch (err: unknown) {
      setFormErrors({ submit: err instanceof Error ? err.message : 'Error al crear seguimiento' });
    } finally {
      setFormLoading(false);
    }
  };

  const columns = [
    { key: 'fecha', header: 'Fecha', flexBasis: 0.15, render: (s: any) => s.fecha?.split('T')[0] },
    { key: 'evento', header: 'Evento', flexBasis: 0.15 },
    { key: 'descripcion', header: 'Descripción', flexBasis: 0.3 },
    { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
    { key: 'observaciones', header: 'Observaciones', flexBasis: 0.25 },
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
              <Text style={BASE_STYLES.title}>Seguimiento de Producción</Text>
              <Text style={BASE_STYLES.subtitle}>Orden #{ordenNumero || ordenId}</Text>
            </View>
          </View>
          <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => { setModalVisible(true); }} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>+ Agregar Evento</Text>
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
          emptyMessage="No hay eventos de seguimiento registrados"
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />

        {/* Modal Crear Seguimiento */}
        <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay} onTouchStart={() => setModalVisible(false)}>
            <View style={[styles.modalContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Agregar Evento de Seguimiento</Text>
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
                <TouchableOpacity style={[BASE_STYLES.btnPrimary, formLoading && styles.btnLoading]} onPress={handleCreateSeguimiento} disabled={formLoading} activeOpacity={0.88}>
                  <Text style={BASE_STYLES.btnPrimaryText}>{formLoading ? 'Guardando...' : 'Guardar Seguimiento'}</Text>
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
  { key: 'fecha', header: 'Fecha', flexBasis: 0.15, render: (s: any) => s.fecha?.split('T')[0] },
  { key: 'evento', header: 'Evento', flexBasis: 0.15 },
  { key: 'descripcion', header: 'Descripción', flexBasis: 0.3 },
  { key: 'responsable', header: 'Responsable', flexBasis: 0.15 },
  { key: 'observaciones', header: 'Observaciones', flexBasis: 0.25 },
];

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
  errorClose: { padding: 4 },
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