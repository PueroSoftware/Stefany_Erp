// packages/shared/features/fabril/pos/screens/POSCheckoutScreen.tsx
// Checkout POS — Datos del pedido + confirmación de venta.
// Crea pedido → líneas carrito → pago. Navega a Recibo.

import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField } from "@/features/fabril/maestros/components/FormField";
import { crearPedido, crearLineaCarrito, crearPago } from "../api/pos.api";
import { METODOS_PAGO, type ItemCarritoPOS } from "../types";

interface POSCheckoutScreenProps {
  routeParams?: { carrito: ItemCarritoPOS[]; canal: string; total: number };
}

export const POSCheckoutScreen: React.FC<POSCheckoutScreenProps> = ({ routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const params = (routeParams ?? parametros ?? {}) as { carrito: ItemCarritoPOS[]; canal: string; total: number };
  const carrito = params.carrito ?? [];
  const canal = params.canal ?? 'mostrador';
  const total = params.total ?? carrito.reduce((a, i) => a + i.subtotal, 0);

  const [contacto, setContacto] = useState('');
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [montoRecibido, setMontoRecibido] = useState(String(total));
  const [referencia, setReferencia] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const vuelto = Number(montoRecibido) - total;

  const handleConfirmar = async () => {
    if (carrito.length === 0) { Alert.alert('Error', 'El carrito está vacío'); return; }
    if (Number(montoRecibido) < total) { setErrors({ monto: 'Monto insuficiente' }); return; }
    setLoading(true);
    try {
      // 1. Crear pedido (id_usuario del cajero autenticado — backend usa el token)
      const pedido = await crearPedido({
        id_usuario: 1,
        metodo_pago: metodoPago,
        estado_pago: metodoPago === 'efectivo' ? 'pagado' : 'pendiente',
        contacto_envio: contacto || undefined,
      });
      // 2. Crear líneas de carrito
      for (const item of carrito) {
        await crearLineaCarrito({
          id_pedido: pedido.id_pedido,
          id_producto: item.id_producto,
          cantidad: item.cantidad,
          precio_unitario: item.precio,
        });
      }
      // 3. Registrar pago
      await crearPago({
        id_pedido: pedido.id_pedido,
        monto: Number(montoRecibido),
        metodo_pago: metodoPago,
        referencia: referencia || undefined,
      });
      navegar('recibo', { pedidoId: pedido.id_pedido, total, vuelto, metodoPago });
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error al confirmar venta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenVariants.form backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => volver()} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
          </TouchableOpacity>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>Checkout</Text>
            <Text style={styles.subtitle}>Canal: {canal} · {carrito.length} productos</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumen de Compra</Text>
          {carrito.map(item => (
            <View key={item.id_producto} style={styles.resumenRow}>
              <Text style={styles.resumenNombre} numberOfLines={1}>{item.producto_nombre} x{item.cantidad}</Text>
              <Text style={styles.resumenMonto}>S/${item.subtotal.toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValor}>S/${total.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Datos del Pedido</Text>
          <FormField label="Contacto / Cliente (opcional)" value={contacto} onChangeText={setContacto} placeholder="Nombre o celular" />
          <Text style={styles.label}>Método de Pago</Text>
          <View style={styles.segmented}>
            {METODOS_PAGO.map(m => (
              <TouchableOpacity key={m.value} style={[styles.segment, metodoPago === m.value && styles.segmentActive]} onPress={() => setMetodoPago(m.value)} activeOpacity={0.7}>
                <Text style={[styles.segmentText, metodoPago === m.value && styles.segmentTextActive]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <FormField label="Monto Recibido *" value={montoRecibido} onChangeText={setMontoRecibido} placeholder="0.00" keyboardType="decimal-pad" required error={errors.monto} />
          <FormField label="Referencia (opcional)" value={referencia} onChangeText={setReferencia} placeholder="N° de transacción" />
          <View style={styles.vueltoRow}>
            <Text style={styles.vueltoLabel}>Vuelto</Text>
            <Text style={[styles.vueltoValor, vuelto < 0 && styles.vueltoNegativo]}>S/${vuelto.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => volver()} disabled={loading} activeOpacity={0.8}>
            <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[BASE_STYLES.btnPrimary, loading && styles.btnLoading]} onPress={handleConfirmar} disabled={loading} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>{loading ? 'Procesando...' : 'Confirmar Venta'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenVariants.form>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  titleWrapper: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: PALETA.charcoal },
  subtitle: { fontSize: 13, color: PALETA.muted, marginTop: 2 },
  card: { ...BASE_STYLES.card, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 8 },
  resumenRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  resumenNombre: { fontSize: 13, color: PALETA.slate, flex: 1 },
  resumenMonto: { fontSize: 13, fontWeight: '600', color: PALETA.charcoal },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: PALETA.creamBorder },
  totalLabel: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal },
  totalValor: { fontSize: 20, fontWeight: '700', color: PALETA.greenText },
  label: { fontSize: 12, fontWeight: '600', color: PALETA.slate, marginBottom: 6 },
  segmented: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: { flex: 1, minWidth: 96, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 8, backgroundColor: PALETA.creamBg, borderWidth: 1, borderColor: PALETA.creamBorder, alignItems: 'center' },
  segmentActive: { backgroundColor: PALETA.slate, borderColor: PALETA.slate },
  segmentText: { fontSize: 12, color: PALETA.charcoal },
  segmentTextActive: { color: PALETA.white },
  vueltoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: PALETA.creamBorder },
  vueltoLabel: { fontSize: 14, fontWeight: '700', color: PALETA.charcoal },
  vueltoValor: { fontSize: 18, fontWeight: '700', color: PALETA.greenText },
  vueltoNegativo: { color: PALETA.roseText },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  btnLoading: { opacity: 0.8 },
});