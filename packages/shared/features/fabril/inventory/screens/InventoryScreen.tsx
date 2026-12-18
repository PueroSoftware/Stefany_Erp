// src/features/fabril/inventory/screens/InventoryScreen.tsx
// =====================================================================
// PANTALLA INVENTARIO — Lista de materias primas con stock real y estado.
// Permite descuento manual por lote (abre modal simple).
// =====================================================================

import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Pressable, Modal, TextInput, Alert, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colores } from "@/theme/colors";
import { ScreenVariants } from "@/layout/Screen";
import { listarMateriasPrimas, listarStock } from "@/features/fabril";
import { api } from "@/api/client";
import type { MateriaPrima, StockMateriaPrima } from "@/types";
import { useNavegacion } from "@/navigation/ContextoNavegacion";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";

export function InventoryScreen() {
  const { navegar } = useNavegacion();
  const [materias, setMaterias] = useState<MateriaPrima[]>([]);
  const [stock, setStock] = useState<StockMateriaPrima[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [insumoSel, setInsumoSel] = useState<MateriaPrima | null>(null);
  const [lotesSel, setLotesSel] = useState<StockMateriaPrima[]>([]);
  const [loteId, setLoteId] = useState<number>(0);
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState<'produccion' | 'venta' | 'ajuste' | 'perdida' | 'devolucion'>('produccion');
  const [obs, setObs] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [m, s] = await Promise.all([listarMateriasPrimas(), listarStock()]);
      setMaterias(m);
      setStock(s);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const stockPorInsumo = useMemo(() => {
    const map = new Map<number, { disponible: number; lotes: number }>();
    for (const s of stock) {
      const id = s.id_insumo;
      const prev = map.get(id) || { disponible: 0, lotes: 0 };
      const disp = Number(s.cantidad_disponible || 0);
      map.set(id, { disponible: prev.disponible + disp, lotes: prev.lotes + (s.estado === "disponible" ? 1 : 0) });
    }
    return map;
  }, [stock]);

  const resumen = useMemo(() => {
    const total = materias.length;
    const activos = materias.filter((m) => m.activo).length;
    const bajo = materias.filter((m) => (stockPorInsumo.get(m.id_insumo)?.disponible || 0) <= Number(m.stock_minimo || 0)).length;
    return { total, activos, bajo };
  }, [materias, stockPorInsumo]);

  const abrirDescuento = (insumo: MateriaPrima) => {
    const lotes = stock.filter((s) => s.id_insumo === insumo.id_insumo && s.estado === 'disponible' && Number(s.cantidad_disponible) > 0);
    setInsumoSel(insumo);
    setLotesSel(lotes);
    setLoteId(lotes[0]?.id_stock || 0);
    setCantidad('');
    setMotivo('produccion');
    setObs('');
    setModalVisible(true);
  };

  const confirmarDescuento = async () => {
    if (!insumoSel || !loteId) { Alert.alert('Falta lote', 'Seleccione un lote.'); return; }
    const n = Number(cantidad);
    if (!n || n <= 0) { Alert.alert('Cantidad inválida', 'Ingrese una cantidad mayor a 0.'); return; }
    const lote = lotesSel.find(l => l.id_stock === loteId);
    if (lote && n > Number(lote.cantidad_disponible)) {
      Alert.alert('Stock insuficiente', `Disponible en lote: ${lote.cantidad_disponible} ${insumoSel.unidad_medida}.`);
      return;
    }
    setGuardando(true);
    try {
      await api.post(`/inventario/stock-materias-primas/${loteId}/descontar/`, {
        cantidad: n,
        motivo,
        observaciones: obs,
      });
      setModalVisible(false);
      await cargar();
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.detail || e?.message || 'No se pudo descontar.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) return <ActivityIndicator size="large" style={styles.centrado} color={colores.verde.sabio} />;

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={styles.lista}
        data={materias}
        keyExtractor={(m) => String(m.id_insumo)}
        ListHeaderComponent={
          <View>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.titulo}>Inventario de Insumos</Text>
                <Text style={styles.subtitulo}>Materias primas, stock disponible y lotes</Text>
              </View>
            </View>
            <View style={styles.kpis}>
              <View style={styles.kpi}><Text style={styles.kpiNum}>{resumen.total}</Text><Text style={styles.kpiLabel}>Insumos</Text></View>
              <View style={styles.kpi}><Text style={styles.kpiNum}>{resumen.activos}</Text><Text style={styles.kpiLabel}>Activos</Text></View>
              <View style={[styles.kpi, resumen.bajo > 0 && styles.kpiWarn]}><Text style={[styles.kpiNum, resumen.bajo > 0 && styles.kpiNumWarn]}>{resumen.bajo}</Text><Text style={styles.kpiLabel}>Stock bajo</Text></View>
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={styles.vacio}>No hay materias primas registradas</Text>}
        renderItem={({ item }) => {
          const info = stockPorInsumo.get(item.id_insumo) || { disponible: 0, lotes: 0 };
          const bajo = info.disponible <= Number(item.stock_minimo || 0);
          return (
            <View style={styles.fila}>
              <Pressable style={{ flex: 1 }} onPress={() => navegar("stock-lotes", { id_insumo: item.id_insumo, nombre: item.nombre })}>
                <Text style={styles.nombre}>{item.nombre}</Text>
                <Text style={styles.detalle}>
                  Stock: {info.disponible} {item.unidad_medida} · Lotes: {info.lotes} · Min/Max: {item.stock_minimo}/{item.stock_maximo}
                </Text>
              </Pressable>
              <View style={styles.badges}>
                <View style={[styles.badge, { backgroundColor: bajo ? "#FDECEA" : "#EDF5F0" }]}>
                  <Text style={[styles.badgeTexto, { color: bajo ? "#C0392B" : "#43524E" }]}>{bajo ? "Bajo" : "OK"}</Text>
                </View>
                <Pressable style={styles.btnDescontar} onPress={() => abrirDescuento(item)}>
                  <Text style={styles.btnDescontarText}>Descontar</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Descontar stock</Text>
                <Text style={styles.modalSub}>{insumoSel?.nombre} ({insumoSel?.unidad_medida})</Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)}><Ionicons name="close" size={22} color={PALETA.muted} /></Pressable>
            </View>
            <ScrollView>
              <Text style={styles.label}>Lote</Text>
              <View style={styles.lotesWrap}>
                {lotesSel.length === 0 ? <Text style={styles.vacioInline}>Sin lotes disponibles</Text> : lotesSel.map(l => (
                  <Pressable key={l.id_stock} style={[styles.loteChip, loteId === l.id_stock && styles.loteChipActive]} onPress={() => setLoteId(l.id_stock)}>
                    <Text style={[styles.loteChipText, loteId === l.id_stock && styles.loteChipTextActive]}>{l.lote}</Text>
                    <Text style={[styles.loteChipSub, loteId === l.id_stock && styles.loteChipTextActive]}>Disp: {l.cantidad_disponible}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Cantidad a descontar</Text>
              <TextInput style={styles.input} value={cantidad} onChangeText={setCantidad} keyboardType="decimal-pad" placeholder={`0.00 ${insumoSel?.unidad_medida || ''}`} placeholderTextColor={PALETA.muted} />

              <Text style={styles.label}>Motivo</Text>
              <View style={styles.lotesWrap}>
                {(['produccion','venta','ajuste','perdida','devolucion'] as const).map(m => (
                  <Pressable key={m} style={[styles.motivoChip, motivo === m && styles.motivoChipActive]} onPress={() => setMotivo(m)}>
                    <Text style={[styles.motivoChipText, motivo === m && styles.motivoChipTextActive]}>{m}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Observación (opcional)</Text>
              <TextInput style={[styles.input, { height: 70 }]} value={obs} onChangeText={setObs} multiline placeholder="Ej: consumo manual para muestra" placeholderTextColor={PALETA.muted} />
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable style={BASE_STYLES.btnSecondary} onPress={() => setModalVisible(false)}><Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text></Pressable>
              <Pressable style={[BASE_STYLES.btnPrimary, guardando && { opacity: 0.7 }]} onPress={confirmarDescuento} disabled={guardando}>
                <Text style={BASE_STYLES.btnPrimaryText}>{guardando ? 'Guardando...' : 'Confirmar descuento'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenVariants.dashboard>
  );
}

const styles = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 24 },
  centrado: { flex: 1, justifyContent: "center" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, gap: 12 },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro },
  subtitulo: { fontSize: 12, color: colores.texto.atenuado, marginTop: 2 },
  kpis: { flexDirection: "row", gap: 10, marginBottom: 14 },
  kpi: { flex: 1, backgroundColor: colores.fondo.blanco, borderWidth: 1, borderColor: colores.borde, borderRadius: 10, padding: 10 },
  kpiWarn: { backgroundColor: "#FFF8F6", borderColor: "#F5D5D0" },
  kpiNum: { fontSize: 20, fontWeight: "700", color: colores.texto.oscuro },
  kpiNumWarn: { color: "#C0392B" },
  kpiLabel: { fontSize: 11, color: colores.texto.atenuado, marginTop: 2 },
  fila: { flexDirection: "row", alignItems: "center", backgroundColor: colores.fondo.blanco, padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: colores.borde, gap: 10 },
  nombre: { fontSize: 15, fontWeight: "600", color: colores.texto.oscuro },
  detalle: { fontSize: 12, color: colores.texto.atenuado, marginTop: 2 },
  badges: { flexDirection: "row", gap: 8, alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeTexto: { fontSize: 11, fontWeight: "700" },
  btnDescontar: { backgroundColor: PALETA.slate, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 },
  btnDescontarText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  vacio: { textAlign: "center", color: colores.texto.atenuado, marginTop: 40 },
  // modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, maxHeight: '85%', gap: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalSub: { fontSize: 12, color: PALETA.muted, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: PALETA.slate, marginTop: 8, marginBottom: 6 },
  lotesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  loteChip: { borderWidth: 1, borderColor: PALETA.creamBorder, backgroundColor: PALETA.creamBg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, minWidth: 90 },
  loteChipActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
  loteChipText: { fontSize: 12, fontWeight: '700', color: PALETA.charcoal },
  loteChipSub: { fontSize: 10, color: PALETA.muted, marginTop: 2 },
  loteChipTextActive: { color: '#fff' },
  input: { borderWidth: 1, borderColor: PALETA.creamBorder, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: PALETA.charcoal },
  motivoChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: PALETA.creamTab },
  motivoChipActive: { backgroundColor: PALETA.charcoal },
  motivoChipText: { fontSize: 12, color: PALETA.charcoal, fontWeight: '600' },
  motivoChipTextActive: { color: PALETA.creamSand },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  vacioInline: { color: PALETA.muted, fontSize: 12 },
});
