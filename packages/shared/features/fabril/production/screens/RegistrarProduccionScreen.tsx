// packages/shared/features/fabril/production/screens/RegistrarProduccionScreen.tsx
// Registrar producción MANUAL por fases (6 fases fijas).
// - Listas cerradas (dropdown modal) para Producto y Materia Prima.
// - Cantidades manuales (Requerida/Usada). Se descuenta lo "Usada" al confirmar.

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, TextInput, Modal, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { registrarProduccion } from "../api/production.api";
import { listarProductosTerminados } from "../api/production.api";
import { listarMateriasPrimas } from "@/features/fabril/api/fabril.api";
import { FASES_PRODUCCION } from "../types";
import type { ProductoTerminadoUI } from "../types";
import type { MateriaPrima } from "@/types/inventario";

interface FaseFormData {
  nombre_fase: string;
  orden: number;
  insumos: Array<{
    id_insumo: number;
    insumo_nombre: string;
    insumo_unidad: string;
    cantidad_requerida: number;
    cantidad_utilizada: number;
  }>;
}

const PRIORIDADES = [
  { value: 'baja', label: 'Baja' },
  { value: 'normal', label: 'Normal' },
  { value: 'alta', label: 'Alta' },
  { value: 'urgente', label: 'Urgente' },
] as const;

type SelectOption = { value: string | number; label: string; sub?: string };

function SelectField({
  label, valueLabel, placeholder, onPress, required, error,
}: { label: string; valueLabel?: string; placeholder: string; onPress: () => void; required?: boolean; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={BASE_STYLES.label}>{label}{required ? ' *' : ''}</Text>
      <TouchableOpacity style={[styles.selectField, !!error && { borderColor: PALETA.roseText }]} onPress={onPress} activeOpacity={0.8}>
        <Text style={[styles.selectFieldText, !valueLabel && styles.selectPlaceholder]} numberOfLines={1}>
          {valueLabel || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={PALETA.muted} />
      </TouchableOpacity>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

function SelectModal({
  visible, title, options, selectedValue, onSelect, onClose, searchable,
}: {
  visible: boolean; title: string; options: SelectOption[]; selectedValue?: string | number;
  onSelect: (opt: SelectOption) => void; onClose: () => void; searchable?: boolean;
}) {
  const [q, setQ] = useState('');
  useEffect(() => { if (visible) setQ(''); }, [visible]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return options;
    return options.filter(o => o.label.toLowerCase().includes(t) || (o.sub || '').toLowerCase().includes(t));
  }, [options, q]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={22} color={PALETA.muted} /></TouchableOpacity>
          </View>
          {searchable && (
            <View style={styles.searchWrap}>
              <Ionicons name="search-outline" size={18} color={PALETA.muted} />
              <TextInput style={styles.searchInput} value={q} onChangeText={setQ} placeholder="Buscar..." placeholderTextColor={PALETA.muted} />
            </View>
          )}
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.value)}
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 420 }}
            ListEmptyComponent={<Text style={styles.emptyList}>Sin resultados</Text>}
            renderItem={({ item }) => {
              const selected = String(item.value) === String(selectedValue);
              return (
                <TouchableOpacity style={[styles.optionRow, selected && styles.optionRowActive]} onPress={() => onSelect(item)} activeOpacity={0.8}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>{item.label}</Text>
                    {!!item.sub && <Text style={[styles.optionSub, selected && styles.optionLabelActive]}>{item.sub}</Text>}
                  </View>
                  {selected && <Ionicons name="checkmark" size={18} color={PALETA.white} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

export const RegistrarProduccionScreen: React.FC = () => {
  const { reemplazar, volver } = useNavegacion();
  const [productos, setProductos] = useState<ProductoTerminadoUI[]>([]);
  const [materias, setMaterias] = useState<MateriaPrima[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [cabecera, setCabecera] = useState({
    id_producto: 0,
    cantidad_producir: '',
    fecha_programada: new Date().toISOString().split('T')[0],
    prioridad: 'normal',
    responsable: '',
  });

  const [fases, setFases] = useState<FaseFormData[]>(FASES_PRODUCCION.map(f => ({
    nombre_fase: f.nombre,
    orden: f.orden,
    insumos: [],
  })));

  // Selectors
  const [productoModal, setProductoModal] = useState(false);
  const [prioridadModal, setPrioridadModal] = useState(false);
  const [insumoPicker, setInsumoPicker] = useState<{ faseIndex: number; insumoIndex: number } | null>(null);

  useEffect(() => {
    Promise.all([listarProductosTerminados({ page_size: 200 }), listarMateriasPrimas()])
      .then(([p, m]) => { setProductos(p.results || []); setMaterias(m || []); })
      .catch(() => {});
  }, []);

  const productoSeleccionado = useMemo(() => productos.find(p => p.id_producto === cabecera.id_producto), [productos, cabecera.id_producto]);

  const handleCabeceraChange = (field: string, value: string | number) => {
    setCabecera(prev => ({ ...prev, [field]: value }));
  };

  const agregarInsumoAFase = (faseIndex: number) => {
    setFases(prev => {
      const next = [...prev];
      next[faseIndex] = { ...next[faseIndex], insumos: [...next[faseIndex].insumos, { id_insumo: 0, insumo_nombre: '', insumo_unidad: '', cantidad_requerida: 0, cantidad_utilizada: 0 }] };
      return next;
    });
  };

  const eliminarInsumoDeFase = (faseIndex: number, insumoIndex: number) => {
    setFases(prev => {
      const next = [...prev];
      next[faseIndex] = { ...next[faseIndex], insumos: next[faseIndex].insumos.filter((_, i) => i !== insumoIndex) };
      return next;
    });
  };

  const handleInsumoCantidad = (faseIndex: number, insumoIndex: number, field: 'cantidad_requerida' | 'cantidad_utilizada', value: string) => {
    const n = value === '' ? 0 : Number(value);
    setFases(prev => {
      const next = [...prev];
      next[faseIndex] = {
        ...next[faseIndex],
        insumos: next[faseIndex].insumos.map((ins, i) => i === insumoIndex ? { ...ins, [field]: isNaN(n) ? 0 : n } : ins),
      };
      return next;
    });
  };

  const seleccionarMateriaPrima = (opt: SelectOption) => {
    if (!insumoPicker) return;
    const mat = materias.find(m => m.id_insumo === Number(opt.value));
    setFases(prev => {
      const next = [...prev];
      const { faseIndex, insumoIndex } = insumoPicker;
      next[faseIndex] = {
        ...next[faseIndex],
        insumos: next[faseIndex].insumos.map((ins, i) => i === insumoIndex ? {
          ...ins,
          id_insumo: Number(opt.value),
          insumo_nombre: mat?.nombre || String(opt.label),
          insumo_unidad: mat?.unidad_medida || '',
        } : ins),
      };
      return next;
    });
    setInsumoPicker(null);
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    if (!cabecera.id_producto || !cabecera.cantidad_producir || !cabecera.fecha_programada || !cabecera.responsable) {
      Alert.alert('Validación', 'Complete los campos obligatorios de la cabecera.');
      return;
    }
    const fasesConInsumos = fases.filter(f => f.insumos.some(i => i.id_insumo && Number(i.cantidad_utilizada) > 0));
    if (fasesConInsumos.length === 0) {
      Alert.alert('Validación', 'Agregue al menos un insumo con cantidad usada mayor a 0.');
      return;
    }
    // validar insumos seleccionados
    for (const f of fases) {
      for (const i of f.insumos) {
        if (i.cantidad_utilizada > 0 && !i.id_insumo) {
          Alert.alert('Validación', `Seleccione la materia prima en la fase "${f.nombre_fase}".`);
          return;
        }
      }
    }

    setLoading(true);
    try {
      await registrarProduccion({
        id_producto: cabecera.id_producto,
        cantidad_producir: Number(cabecera.cantidad_producir),
        fecha_programada: cabecera.fecha_programada,
        prioridad: cabecera.prioridad,
        responsable: cabecera.responsable,
        detalles_fase: fases.map(f => ({
          nombre_fase: f.nombre_fase,
          orden: f.orden,
          insumos: f.insumos.filter(i => i.id_insumo && Number(i.cantidad_utilizada) > 0).map(i => ({
            id_insumo: i.id_insumo,
            cantidad_requerida: Number(i.cantidad_requerida || 0),
            cantidad_utilizada: Number(i.cantidad_utilizada || 0),
          })),
        })).filter(f => f.insumos.length > 0),
      });
      Alert.alert('Listo', 'Producción registrada.');
      reemplazar('produccion');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al registrar producción');
    } finally {
      setLoading(false);
    }
  };

  const productoOptions: SelectOption[] = productos.map(p => ({ value: p.id_producto, label: p.nombre, sub: `Stock: ${p.stock_disponible ?? 0} · S/${Number(p.precio_venta || 0).toFixed(2)}` }));
  const materiaOptions: SelectOption[] = materias.map(m => ({ value: m.id_insumo, label: m.nombre, sub: `Unidad: ${m.unidad_medida} · Min: ${m.stock_minimo}` }));

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={BASE_STYLES.title}>Registrar Producción</Text>
              <Text style={BASE_STYLES.subtitle}>Manual por fases. Seleccione insumos de la lista y registre cantidades usadas.</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Cabecera de la Orden</Text>
          <View style={styles.formRow}>
            <View style={styles.formCol}>
              <SelectField
                label="Producto Terminado"
                required
                placeholder="Seleccionar producto..."
                valueLabel={productoSeleccionado?.nombre}
                onPress={() => setProductoModal(true)}
                error={submitted && !cabecera.id_producto ? 'Seleccione un producto' : undefined}
              />
            </View>
            <View style={styles.formCol}>
              <FormField
                label="Cantidad a Producir *"
                value={String(cabecera.cantidad_producir)}
                onChangeText={v => handleCabeceraChange('cantidad_producir', v)}
                placeholder="Ej: 10"
                keyboardType="numeric"
                required
                error={submitted && !cabecera.cantidad_producir ? 'Obligatorio' : undefined}
              />
            </View>
          </View>
          <View style={styles.formRow}>
            <View style={styles.formCol}>
              <FormField label="Fecha Programada *" value={cabecera.fecha_programada} onChangeText={v => handleCabeceraChange('fecha_programada', v)} placeholder="YYYY-MM-DD" required error={submitted && !cabecera.fecha_programada ? 'Obligatorio' : undefined} />
            </View>
            <View style={styles.formCol}>
              <SelectField label="Prioridad" placeholder="Seleccionar prioridad" valueLabel={PRIORIDADES.find(p => p.value === cabecera.prioridad)?.label} onPress={() => setPrioridadModal(true)} />
            </View>
          </View>
          <View style={styles.formRow}>
            <View style={styles.formCol}>
              <FormField label="Responsable *" value={cabecera.responsable} onChangeText={v => handleCabeceraChange('responsable', v)} placeholder="Nombre del responsable" required error={submitted && !cabecera.responsable ? 'Obligatorio' : undefined} />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fases de Producción</Text>
          <Text style={styles.helpText}>Agregue insumos por fase. "Usada" es la cantidad real que se descontará del inventario.</Text>
          {FASES_PRODUCCION.map((fase, index) => (
            <View key={fase.nombre} style={styles.faseCard}>
              <View style={styles.faseHeader}>
                <Text style={styles.faseNombre}>{index + 1}. {fase.nombre}</Text>
                <TouchableOpacity style={styles.addInsumoBtn} onPress={() => agregarInsumoAFase(index)} activeOpacity={0.8}>
                  <Ionicons name="add" size={16} color={PALETA.slate} />
                  <Text style={styles.addInsumoText}>Insumo</Text>
                </TouchableOpacity>
              </View>

              {fases[index].insumos.length === 0 ? (
                <Text style={styles.emptyFase}>Sin insumos. Use "+ Insumo" para agregar.</Text>
              ) : (
                <View style={{ gap: 8 }}>
                  <View style={styles.insumoHeader}>
                    <Text style={[styles.insumoCol, { flex: 2, textAlign: 'left' }]}>Materia prima</Text>
                    <Text style={styles.insumoCol}>Req.</Text>
                    <Text style={styles.insumoCol}>Usada</Text>
                    <Text style={[styles.insumoCol, { flex: 0.5 }]}> </Text>
                  </View>
                  {fases[index].insumos.map((insumo, i) => (
                    <View key={`${index}-${i}`} style={styles.insumoRow}>
                      <TouchableOpacity style={styles.insumoSelect} onPress={() => setInsumoPicker({ faseIndex: index, insumoIndex: i })} activeOpacity={0.8}>
                        <Text style={[styles.insumoText, !insumo.insumo_nombre && styles.selectPlaceholder]} numberOfLines={1}>
                          {insumo.insumo_nombre ? `${insumo.insumo_nombre}${insumo.insumo_unidad ? ` (${insumo.insumo_unidad})` : ''}` : 'Seleccionar materia prima...'}
                        </Text>
                        <Ionicons name="chevron-down" size={16} color={PALETA.muted} />
                      </TouchableOpacity>
                      <TextInput style={styles.insumoInput} value={insumo.cantidad_requerida ? String(insumo.cantidad_requerida) : ''} onChangeText={v => handleInsumoCantidad(index, i, 'cantidad_requerida', v)} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={PALETA.muted} />
                      <TextInput style={styles.insumoInput} value={insumo.cantidad_utilizada ? String(insumo.cantidad_utilizada) : ''} onChangeText={v => handleInsumoCantidad(index, i, 'cantidad_utilizada', v)} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={PALETA.muted} />
                      <TouchableOpacity onPress={() => eliminarInsumoDeFase(index, i)} style={styles.deleteBtn} activeOpacity={0.7}>
                        <Ionicons name="trash-outline" size={18} color={PALETA.roseText} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => volver()} disabled={loading} activeOpacity={0.8}>
            <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[BASE_STYLES.btnPrimary, loading && styles.btnLoading]} onPress={handleSubmit} disabled={loading} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>{loading ? 'Registrando...' : 'Registrar Producción'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <SelectModal
        visible={productoModal}
        title="Seleccionar producto terminado"
        options={productoOptions}
        selectedValue={cabecera.id_producto}
        searchable
        onClose={() => setProductoModal(false)}
        onSelect={(opt) => { handleCabeceraChange('id_producto', Number(opt.value)); setProductoModal(false); }}
      />
      <SelectModal
        visible={prioridadModal}
        title="Seleccionar prioridad"
        options={PRIORIDADES.map(p => ({ value: p.value, label: p.label }))}
        selectedValue={cabecera.prioridad}
        onClose={() => setPrioridadModal(false)}
        onSelect={(opt) => { handleCabeceraChange('prioridad', String(opt.value)); setPrioridadModal(false); }}
      />
      <SelectModal
        visible={!!insumoPicker}
        title="Seleccionar materia prima"
        options={materiaOptions}
        selectedValue={insumoPicker ? fases[insumoPicker.faseIndex]?.insumos[insumoPicker.insumoIndex]?.id_insumo : undefined}
        searchable
        onClose={() => setInsumoPicker(null)}
        onSelect={seleccionarMateriaPrima}
      />
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 },
  backBtn: { padding: 8 },
  card: { ...BASE_STYLES.card, gap: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 4 },
  helpText: { fontSize: 12, color: PALETA.muted, marginTop: -8 },
  formRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  formCol: { flex: 1, minWidth: 220 },
  selectField: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, paddingHorizontal: 12, minHeight: 44 },
  selectFieldText: { flex: 1, fontSize: 14, color: PALETA.charcoal },
  selectPlaceholder: { color: PALETA.muted },
  errorText: { fontSize: 12, color: PALETA.roseText },
  faseCard: { backgroundColor: PALETA.creamBg, borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: PALETA.creamBorder, gap: 8 },
  faseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faseNombre: { fontSize: 14, fontWeight: '700', color: PALETA.charcoal },
  addInsumoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder },
  addInsumoText: { fontSize: 12, color: PALETA.slate, fontWeight: '600' },
  insumoHeader: { flexDirection: 'row', gap: 8, paddingHorizontal: 4 },
  insumoCol: { flex: 1, fontSize: 11, fontWeight: '700', color: PALETA.muted, textAlign: 'center' },
  insumoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  insumoSelect: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 8, paddingHorizontal: 10, minHeight: 40 },
  insumoText: { flex: 1, fontSize: 13, color: PALETA.charcoal },
  insumoInput: { flex: 1, minHeight: 40, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 8, paddingHorizontal: 8, fontSize: 13, textAlign: 'center', color: PALETA.charcoal },
  deleteBtn: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
  emptyFase: { color: PALETA.muted, fontSize: 12, paddingVertical: 8 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  btnLoading: { opacity: 0.8 },
  // modal select
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: PALETA.charcoal },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 10, paddingHorizontal: 10, marginBottom: 10 },
  searchInput: { flex: 1, height: 40, color: PALETA.charcoal },
  optionRow: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: PALETA.creamBorder, backgroundColor: PALETA.creamBg, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionRowActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
  optionLabel: { fontSize: 14, fontWeight: '600', color: PALETA.charcoal },
  optionSub: { fontSize: 11, color: PALETA.muted, marginTop: 2 },
  optionLabelActive: { color: '#fff' },
  emptyList: { textAlign: 'center', color: PALETA.muted, padding: 20 },
});
