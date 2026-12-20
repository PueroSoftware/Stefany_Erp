// packages/shared/features/fabril/inventory/screens/StockLotesScreen.tsx
// Pantalla STOCK/LOTES de una Materia Prima.
// Lista lotes con cantidad disponible, reservada, vencimiento, ubicación, estado.

import React, { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "../components/styles";
import { InventarioTable } from "../components/InventarioTable";
import { listarStock } from "../api/inventory.api";

interface StockLotesScreenProps {
  routeParams?: {
    insumoId: number;
    insumoNombre: string;
  };
}

export const StockLotesScreen: React.FC<StockLotesScreenProps> = ({ routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const rawParams = (routeParams ?? parametros ?? {}) as any;
  const insumoId = Number(rawParams.insumoId ?? rawParams.id_insumo ?? 0);
  const insumoNombre = String(rawParams.insumoNombre ?? rawParams.nombre ?? 'Materia Prima');

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (isRefresh = false) => {
    if (!insumoId) return;
    try {
      if (!isRefresh) setLoading(true);
      const response = await listarStock({ id_insumo: insumoId, page_size: 100 });
      setData(response.results);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar lotes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [insumoId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = () => { setRefreshing(true); fetchData(true); };

  const handleBack = () => volver();

  const columns = [
    { key: 'lote', header: 'Lote', flexBasis: 0.15 },
    { key: 'cantidad_disponible', header: 'Disponible', flexBasis: 0.12 },
    { key: 'cantidad_reservada', header: 'Reservada', flexBasis: 0.12 },
    { key: 'fecha_entrada', header: 'Entrada', flexBasis: 0.15, render: (item: any) => item.fecha_entrada ? item.fecha_entrada.split('T')[0] : '—' },
    { key: 'fecha_vencimiento', header: 'Vencimiento', flexBasis: 0.15, render: (item: any) => item.fecha_vencimiento ? item.fecha_vencimiento.split('T')[0] : '—' },
    { key: 'ubicacion', header: 'Ubicación', flexBasis: 0.15 },
    { key: 'estado', header: 'Estado', flexBasis: 0.12 },
    { key: 'precio_compra', header: 'Precio Compra', flexBasis: 0.12, render: (item: any) => item.precio_compra ? `S/${Number(item.precio_compra).toFixed(2)}` : '—' },
  ];

  const stockTotal = data.reduce((acc, l) => acc + Number(l.cantidad_disponible || 0) + Number(l.cantidad_reservada || 0), 0);
  const disponible = data.reduce((acc, l) => acc + Number(l.cantidad_disponible || 0), 0);
  const reservado = data.reduce((acc, l) => acc + Number(l.cantidad_reservada || 0), 0);

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
            </TouchableOpacity>
            <View>
              <Text style={BASE_STYLES.title}>Lotes de Stock</Text>
              <Text style={BASE_STYLES.subtitle}>{insumoNombre}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View style={[BASE_STYLES.badgeCount, { backgroundColor: PALETA.creamTab }]}>
              <Text style={BASE_STYLES.badgeCountText}>Total: {stockTotal.toFixed(2)}</Text>
            </View>
            <View style={[BASE_STYLES.badgeCount, { backgroundColor: PALETA.greenBg }]}>
              <Text style={[BASE_STYLES.badgeCountText, { color: PALETA.greenText }]}>Disponible: {disponible.toFixed(2)}</Text>
            </View>
            <View style={[BASE_STYLES.badgeCount, { backgroundColor: PALETA.blueBg }]}>
              <Text style={[BASE_STYLES.badgeCountText, { color: PALETA.blueText }]}>Reservado: {reservado.toFixed(2)}</Text>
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

        <InventarioTable
          data={data}
          columns={columns}
          emptyMessage={`No hay lotes para ${insumoNombre}`}
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      </View>
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 200 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  backBtn: { padding: 8 },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, flex: 1 },
  errorClose: { padding: 4 },
});
