// packages/shared/features/fabril/pos/screens/ReciboScreen.tsx
// Recibo — Comprobante de venta (estilo ticket) con datos del pedido y totales.

import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { obtenerPedido, listarDetallesVenta } from "../api/pos.api";
import type { PedidoUI, DetalleVentaUI } from "../types";

interface ReciboScreenProps {
  routeParams?: { pedidoId: number; total: number; vuelto: number; metodoPago: string };
}

export const ReciboScreen: React.FC<ReciboScreenProps> = ({ routeParams }) => {
  const { reemplazar, parametros } = useNavegacion();
  const params = (routeParams ?? parametros ?? {}) as { pedidoId: number; total: number; vuelto: number; metodoPago: string };
  const [pedido, setPedido] = useState<PedidoUI | null>(null);
  const [detalles, setDetalles] = useState<DetalleVentaUI[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.pedidoId) return;
    Promise.all([obtenerPedido(params.pedidoId), listarDetallesVenta(params.pedidoId)])
      .then(([p, d]) => { setPedido(p); setDetalles(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.pedidoId]);

  const nuevaVenta = () => reemplazar('pos');

  return (
    <ScreenVariants.form backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.titulo}>Recibo de Venta</Text>
          <Text style={styles.subtitulo}>Comprobante generado satisfactoriamente</Text>
        </View>

        <View style={styles.exitoIcono}>
          <Ionicons name="checkmark-circle" size={56} color={PALETA.greenText} />
          <Text style={styles.exitoTexto}>¡Venta registrada!</Text>
        </View>

        <View style={styles.ticket}>
          <View style={styles.ticketHeader}>
            <Text style={styles.marca}>KORA POS</Text>
            <Text style={styles.slogan}>Cafetería de Especialidad & Tienda Botánica</Text>
          </View>
          <View style={styles.lineaPunteada} />
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Pedido</Text>
            <Text style={styles.valor}>#{pedido?.numero_pedido ?? params.pedidoId}</Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Fecha</Text>
            <Text style={styles.valor}>{pedido?.fecha_pedido?.split('T')[0] ?? new Date().toISOString().split('T')[0]}</Text>
          </View>
          <View style={styles.fila}>
            <Text style={styles.etiqueta}>Método</Text>
            <Text style={styles.valor}>{params.metodoPago ?? pedido?.metodo_pago}</Text>
          </View>
          <View style={styles.lineaPunteada} />

          {detalles.map((d, i) => (
            <View key={i} style={styles.fila}>
              <Text style={styles.etiqueta}>{d.producto_nombre ?? `Producto ${d.id_producto}`} x{d.cantidad}</Text>
              <Text style={styles.valor}>S/${Number(d.subtotal).toFixed(2)}</Text>
            </View>
          ))}

          <View style={styles.lineaPunteada} />
          <View style={styles.filaTotal}>
            <Text style={styles.etiquetaTotal}>TOTAL</Text>
            <Text style={styles.valorTotal}>S/${(params.total ?? Number(pedido?.total ?? 0)).toFixed(2)}</Text>
          </View>
          {params.vuelto > 0 && (
            <View style={styles.fila}>
              <Text style={styles.etiqueta}>Vuelto</Text>
              <Text style={styles.valor}>S/${params.vuelto.toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.lineaPunteada} />
          <Text style={styles.gracias}>¡Gracias por su compra!</Text>
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={() => reemplazar('pedidos')} activeOpacity={0.8}>
            <Text style={BASE_STYLES.btnSecondaryText}>Ver Pedidos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={BASE_STYLES.btnPrimary} onPress={nuevaVenta} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>Nueva Venta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenVariants.form>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { alignItems: 'center' },
  titulo: { fontSize: 22, fontWeight: '700', color: PALETA.charcoal },
  subtitulo: { fontSize: 13, color: PALETA.muted, marginTop: 2 },
  exitoIcono: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  exitoTexto: { fontSize: 16, fontWeight: '700', color: PALETA.greenText },
  ticket: { backgroundColor: PALETA.white, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: PALETA.creamBorder, ...PALETA.shadowCard },
  ticketHeader: { alignItems: 'center', marginBottom: 12 },
  marca: { fontSize: 20, fontWeight: '700', color: PALETA.charcoal },
  slogan: { fontSize: 10, color: PALETA.muted, marginTop: 2, textAlign: 'center' },
  lineaPunteada: { borderBottomWidth: 1, borderBottomColor: PALETA.creamSand, borderStyle: Platform.OS === 'web' ? 'dashed' : 'solid', marginVertical: 12 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  etiqueta: { fontSize: 13, color: PALETA.slate, flex: 1 },
  valor: { fontSize: 13, fontWeight: '600', color: PALETA.charcoal },
  filaTotal: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  etiquetaTotal: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal },
  valorTotal: { fontSize: 20, fontWeight: '700', color: PALETA.greenText },
  gracias: { textAlign: 'center', fontSize: 12, color: PALETA.muted, marginTop: 8 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});