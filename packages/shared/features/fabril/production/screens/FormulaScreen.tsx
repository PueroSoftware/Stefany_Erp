// packages/shared/features/fabril/production/screens/FormulaScreen.tsx
// Pantalla FÓRMULA — Gestión de fórmulas por producto terminado.
// Optimizada: selector buscable de insumos, paginación, memoización.

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert, Modal, TextInput, ScrollView, Keyboard } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { listarFormulas, crearFormula, actualizarFormula, eliminarFormula } from "../api/production.api";
import { api } from "@/api/client";
import type { FormulaUI } from "../types";
import type { MateriaPrima } from "@/types/inventario";

interface FormulaScreenProps {
  routeParams?: {
    productoId: number;
    productoNombre: string;
  };
}

const MATERIAS_PAGE_SIZE = 50;

export const FormulaScreen: React.FC<FormulaScreenProps> = ({ routeParams }) => {
  const { volver, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const productoId = rawParams.productoId as number;
  const productoNombre = rawParams.productoNombre as string;

  const [formulas, setFormulas] = useState<FormulaUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [editingFormula, setEditingFormula] = useState<FormulaUI | null>(null);
  const [formData, setFormData] = useState({
    id_insumo: 0,
    cantidad: '',
    insumo_nombre: '',
    insumo_unidad: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formLoading, setFormLoading] = useState(false);
  // Selector de insumos
  const [selectorSearch, setSelectorSearch] = useState('');
  const [selectorPage, setSelectorPage] = useState(1);
  const [selectorMaterias, setSelectorMaterias] = useState<MateriaPrima[]>([]);
  const [selectorLoading, setSelectorLoading] = useState(false);
  const [selectorHasMore, setSelectorHasMore] = useState(true);

  const fetchFormulas = useCallback(async () => {
    if (!productoId) return;
    try {
      const f = await listarFormulas(productoId);
      setFormulas(f);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [productoId]);

  useEffect(() => { fetchFormulas(); }, [fetchFormulas]);

  // Selector de insumos con paginación y búsqueda
  const fetchSelectorMaterias = useCallback(async (page = 1, search = '', reset = false) => {
    setSelectorLoading(true);
    try {
      const { data } = await api.get("/inventario/materias-primas/", {
        params: { page, page_size: MATERIAS_PAGE_SIZE, search, activo: true },
      });
      const results = Array.isArray(data) ? data : data.results ?? [];
      if (reset) setSelectorMaterias(results);
      else setSelectorMaterias(prev => [...prev, ...results]);
      setSelectorHasMore(!!data.next);
      setSelectorPage(page);
    } catch (err) {
      console.error(err);
    } finally {
      setSelectorLoading(false);
    }
  }, []);

  const handleOpenSelector = () => {
    setSelectorSearch('');
    setSelectorMaterias([]);
    setSelectorPage(1);
    setSelectorHasMore(true);
    fetchSelectorMaterias(1, '', true);
    setSelectorVisible(true);
  };

  const handleSelectorSearch = (text: string) => {
    setSelectorSearch(text);
    setSelectorMaterias([]);
    setSelectorPage(1);
    setSelectorHasMore(true);
    fetchSelectorMaterias(1, text, true);
  };

  const handleSelectorLoadMore = () => {
    if (!selectorLoading && selectorHasMore) {
      fetchSelectorMaterias(selectorPage + 1, selectorSearch, false);
    }
  };

  const pickInsumo = (m: MateriaPrima) => {
    setFormData(prev => ({
      ...prev,
      id_insumo: m.id_insumo,
      insumo_nombre: m.nombre,
      insumo_unidad: m.unidad_medida,
    }));
    setSelectorVisible(false);
    Keyboard.dismiss();
  };

  const validateFormula = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.id_insumo) newErrors.id_insumo = 'Seleccione materia prima';
    if (!formData.cantidad || Number(formData.cantidad) <= 0) newErrors.cantidad = 'Cantidad inválida';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleOpenModal = (formula?: FormulaUI) => {
    if (formula) {
      setEditingFormula(formula);
      setFormData({
        id_insumo: formula.id_insumo,
        cantidad: formula.cantidad,
        insumo_nombre: formula.insumo_nombre || '',
        insumo_unidad: formula.insumo_unidad || '',
      });
    } else {
      setEditingFormula(null);
      setFormData({ id_insumo: 0, cantidad: '', insumo_nombre: '', insumo_unidad: '' });
    }
    setErrors({});
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setEditingFormula(null);
    setFormData({ id_insumo: 0, cantidad: '', insumo_nombre: '', insumo_unidad: '' });
    setErrors({});
  };

  const handleSubmitFormula = async () => {
    if (!validateFormula()) return;
    setFormLoading(true);
    try {
      if (editingFormula) {
        await actualizarFormula(editingFormula.id_formula, { cantidad: Number(formData.cantidad) });
      } else {
        await crearFormula({ id_producto: productoId, id_insumo: formData.id_insumo, cantidad: Number(formData.cantidad) });
      }
      handleCloseModal();
      fetchFormulas();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert(
      'Confirmar',
      '¿Eliminar este insumo de la fórmula?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: async () => {
          try {
            await eliminarFormula(id);
            fetchFormulas();
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Error al eliminar');
          }
        }},
      ]
    );
  };

  // Memo: insumo ya en fórmula (para deshabilitar en selector)
  const insumosEnFormula = useMemo(() => new Set(formulas.map(f => f.id_insumo)), [formulas]);

  if (loading) {
    return <View style={styles.loadingContainer}><Text style={styles.loadingText}>Cargando fórmula...</Text></View>;
  }

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={styles.title}>Fórmula</Text>
              <Text style={styles.subtitle}>{productoNombre}</Text>
            </View>
          </View>
          <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={() => handleOpenModal()} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>+ Agregar Insumo</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>La fórmula define insumos y cantidades por unidad base del producto. En kits, la base se descuenta aquí y las esencias se ajustan manualmente al registrar producción.</Text>
        </View>

        {formulas.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay insumos en la fórmula</Text>
            <Text style={styles.emptySubtext}>Presione "+ Agregar Insumo" para comenzar</Text>
          </View>
        ) : (
          <FlatList
            data={formulas}
            keyExtractor={(f) => String(f.id_formula)}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => handleOpenModal(item)} style={styles.fila} activeOpacity={0.7}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nombre}>{item.insumo_nombre}</Text>
                  <Text style={styles.detalle}>Cantidad: {item.cantidad} {item.insumo_unidad || ''}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id_formula)} style={styles.deleteBtn} activeOpacity={0.7}>
                  <Ionicons name="trash-outline" size={20} color={PALETA.roseText} />
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          />
        )}

        {/* Modal Editar/Agregar */}
        <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={handleCloseModal}>
          <View style={styles.modalOverlay} onTouchStart={handleCloseModal}>
            <View style={[styles.modalContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{editingFormula ? 'Editar Insumo' : 'Agregar Insumo a Fórmula'}</Text>
                <TouchableOpacity onPress={handleCloseModal} style={styles.modalClose} activeOpacity={0.7}>
                  <Ionicons name="close" size={24} color={PALETA.muted} />
                </TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={styles.modalForm}>
                {/* Selector de Materia Prima (buscable) */}
                <View style={styles.selectorRow}>
                  <Text style={styles.selectorLabel}>Materia Prima *</Text>
                  <TouchableOpacity
                    style={[styles.selectorBtn, !formData.id_insumo && styles.selectorBtnEmpty]}
                    onPress={handleOpenSelector}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.selectorBtnText, !formData.id_insumo && styles.selectorBtnTextEmpty]}>
                      {formData.insumo_nombre || 'Buscar y seleccionar insumo…'}
                    </Text>
                    <Ionicons name="chevron-down-outline" size={20} color={PALETA.muted} />
                  </TouchableOpacity>
                </View>
                {!!errors.id_insumo && <Text style={styles.errorText}>{errors.id_insumo}</Text>}
                {formData.id_insumo ? (
                  <View style={styles.chipRow}>
                    <View style={styles.chip}>
                      <Text style={styles.chipText}>{formData.insumo_nombre}</Text>
                      <Text style={styles.chipSub}>{formData.insumo_unidad}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setFormData(prev => ({ ...prev, id_insumo: 0, insumo_nombre: '', insumo_unidad: '' }))} style={styles.chipRemove} activeOpacity={0.7}>
                      <Ionicons name="close" size={16} color={PALETA.roseText} />
                    </TouchableOpacity>
                  </View>
                ) : null}
                <FormField
                  label="Cantidad *"
                  value={String(formData.cantidad)}
                  onChangeText={v => handleFormChange('cantidad', v)}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  required
                  error={errors.cantidad}
                />
              </ScrollView>
              <View style={styles.modalButtons}>
                <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={handleCloseModal} activeOpacity={0.8}>
                  <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[BASE_STYLES.btnPrimary, formLoading && styles.btnLoading]} onPress={handleSubmitFormula} disabled={formLoading} activeOpacity={0.88}>
                  <Text style={BASE_STYLES.btnPrimaryText}>{formLoading ? 'Guardando...' : 'Guardar'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Modal Selector de Insumos (buscable, paginado) */}
        <Modal visible={selectorVisible} animationType="slide" transparent={true} onRequestClose={() => setSelectorVisible(false)}>
          <View style={styles.selectorOverlay} onTouchStart={() => setSelectorVisible(false)}>
            <View style={[styles.selectorContent, BASE_STYLES.card]} onTouchStart={e => e.stopPropagation()}>
              <View style={styles.selectorHeader}>
                <Text style={styles.selectorTitle}>Seleccionar Materia Prima</Text>
                <TouchableOpacity onPress={() => setSelectorVisible(false)} style={styles.selectorClose} activeOpacity={0.7}>
                  <Ionicons name="close" size={24} color={PALETA.muted} />
                </TouchableOpacity>
              </View>
              <View style={styles.selectorSearchWrap}>
                <Ionicons name="search-outline" size={20} color={PALETA.muted} style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar por nombre…"
                  value={selectorSearch}
                  onChangeText={handleSelectorSearch}
                  placeholderTextColor={PALETA.muted}
                  autoFocus
                />
              </View>
              <FlatList
                data={selectorMaterias}
                keyExtractor={m => String(m.id_insumo)}
                onEndReached={handleSelectorLoadMore}
                onEndReachedThreshold={0.3}
                ListFooterComponent={selectorLoading ? <View style={styles.selectorLoading}><Text style={styles.loadingText}>Cargando…</Text></View> : selectorHasMore ? null : <Text style={styles.selectorEnd}>Fin de la lista</Text>}
                ListEmptyComponent={!selectorLoading ? <Text style={styles.selectorEmpty}>No se encontraron insumos</Text> : null}
                renderItem={({ item }) => {
                  const yaUsado = insumosEnFormula.has(item.id_insumo) && (!editingFormula || editingFormula.id_insumo !== item.id_insumo);
                  return (
                    <TouchableOpacity
                      style={[styles.selectorItem, yaUsado && styles.selectorItemDisabled]}
                      onPress={() => !yaUsado && pickInsumo(item)}
                      activeOpacity={0.7}
                      disabled={yaUsado}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.selectorItemName, yaUsado && styles.selectorItemNameDisabled]}>{item.nombre}</Text>
                        <Text style={styles.selectorItemMeta}>Unidad: {item.unidad_medida} · Min: {item.stock_minimo}</Text>
                      </View>
                      {yaUsado ? (
                        <Text style={styles.selectorBadge}>Ya en fórmula</Text>
                      ) : (
                        <Ionicons name="checkmark-outline" size={22} color={PALETA.greenText} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>
        </Modal>
      </View>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  backBtn: { padding: 8 },
  title: { fontSize: 22, fontWeight: '700', color: PALETA.charcoal },
  subtitle: { fontSize: 13, color: PALETA.muted, marginTop: 2 },
  infoBox: { backgroundColor: '#F3F2EF', borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, padding: 10 },
  infoText: { fontSize: 12, color: PALETA.muted, lineHeight: 18 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyText: { fontSize: 16, color: PALETA.muted, marginBottom: 8 },
  emptySubtext: { fontSize: 13, color: PALETA.muted },
  fila: { flexDirection: 'row', alignItems: 'center', backgroundColor: PALETA.white, padding: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: PALETA.creamBorder },
  nombre: { fontSize: 15, fontWeight: '600', color: PALETA.charcoal },
  detalle: { fontSize: 12, color: PALETA.muted, marginTop: 2 },
  deleteBtn: { padding: 8 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: PALETA.muted },
  errorText: { fontSize: 12, color: PALETA.roseText, marginTop: -8 },
  // Modal principal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 16 },
  modalContent: { backgroundColor: PALETA.white, borderRadius: 16, padding: 16, maxHeight: '85%', ...PALETA.shadowCard },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalClose: { padding: 8 },
  modalForm: { gap: 16, maxHeight: 300 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 16 },
  btnLoading: { opacity: 0.8 },
  // Selector fila
  selectorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  selectorLabel: { width: 110, fontSize: 14, color: PALETA.slate, fontWeight: '600' },
  selectorBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, minHeight: 48 },
  selectorBtnEmpty: { backgroundColor: PALETA.creamBg },
  selectorBtnText: { fontSize: 14, color: PALETA.charcoal },
  selectorBtnTextEmpty: { color: PALETA.muted },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -8 },
  chip: { backgroundColor: PALETA.greenBg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '600', color: PALETA.greenText },
  chipSub: { fontSize: 11, color: PALETA.greenText, opacity: 0.8 },
  chipRemove: { padding: 6 },
  // Modal selector
  selectorOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  selectorContent: { backgroundColor: PALETA.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '85%', ...PALETA.shadowCard },
  selectorHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  selectorTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  selectorClose: { padding: 8 },
  selectorSearchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: PALETA.creamBg, borderRadius: 10, paddingHorizontal: 12, marginBottom: 12 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 40, fontSize: 14, color: PALETA.charcoal },
  selectorItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: PALETA.creamBorder, gap: 12 },
  selectorItemDisabled: { opacity: 0.5, backgroundColor: PALETA.creamBg },
  selectorItemName: { fontSize: 15, fontWeight: '600', color: PALETA.charcoal },
  selectorItemNameDisabled: { color: PALETA.muted, textDecorationLine: 'line-through' },
  selectorItemMeta: { fontSize: 11, color: PALETA.muted, marginTop: 2 },
  selectorBadge: { fontSize: 11, fontWeight: '600', color: PALETA.roseText, backgroundColor: PALETA.roseBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  selectorLoading: { padding: 16, alignItems: 'center' },
  selectorEnd: { textAlign: 'center', color: PALETA.muted, padding: 16 },
  selectorEmpty: { textAlign: 'center', color: PALETA.muted, padding: 40 },
});
