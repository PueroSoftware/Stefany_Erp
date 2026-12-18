// packages/shared/features/fabril/pos/screens/POSScreen.tsx
// Pantalla principal PUNTO DE VENTA — Catálogo de productos + carrito lateral.
// Basado en wireframe Pos-wireframe-Index.svg.

import React, { useEffect, useState, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { listarProductosTerminados } from "@/features/fabril/production/api/production.api";
import { CANALES_POS, type ItemCarritoPOS } from "../types";
import type { ProductoTerminado } from "@/types/producto";

// Grupo de productos POS: agrupado por tipo + presentación, con aromas como variantes
interface GrupoProducto {
  id_producto: number;
  nombreBase: string;
  tipo: string;
  id_presentacion: number | null;
  precioBase: number;
  aromas: Array<{
    id_producto: number;
    nombreAroma: string;
    precio: number;
    stock: number;
  }>;
}

export const POSScreen: React.FC = () => {
  const { reemplazar, navegar } = useNavegacion();
  const [productos, setProductos] = useState<ProductoTerminado[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [canal, setCanal] = useState('mostrador');
  const [carrito, setCarrito] = useState<ItemCarritoPOS[]>([]);
  const [loading, setLoading] = useState(true);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState<GrupoProducto | null>(null);

  useEffect(() => {
    listarProductosTerminados({ page_size: 100 })
      .then(res => setProductos(res.results))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // POS: agrupar SOLO por tipo + presentación (grupo principal).
  // Los aromas se listan como variantes dentro de cada grupo (con stock, no precio suelto).
  const productosGenerales = useMemo(() => {
    const gruposMap = new Map<string, GrupoProducto>();

    const aromasConocidos = [
      'Lavanda', 'Coco', 'Limón', 'Limon', 'Rosa', 'Vainilla', 'Canela',
      'Naranja', 'Menta', 'Sándalo', 'Sandalo', 'Jazmín', 'Jazmin'
    ];

    for (const p of productos) {
      if (!p.activo) continue;

      const presentacionKey = (p as any).id_presentacion ?? (p as any).peso ?? '';
      const grupoKey = `${p.tipo}|${presentacionKey}`;

      // Extraer aroma del nombre: "Jabón Lavanda 100g" -> base "Jabón 100g", aroma "Lavanda"
      let nombreBase = p.nombre;
      let nombreAroma = 'Sin aroma';
      for (const aroma of aromasConocidos) {
        const regex = new RegExp(`\\s+${aroma}\\b`, 'i');
        if (regex.test(p.nombre)) {
          nombreAroma = aroma;
          nombreBase = p.nombre.replace(regex, '').replace(/\s{2,}/g, ' ').trim();
          break;
        }
      }

      if (!gruposMap.has(grupoKey)) {
        gruposMap.set(grupoKey, {
          id_producto: p.id_producto,
          nombreBase,
          tipo: p.tipo,
          id_presentacion: (p as any).id_presentacion ?? null,
          precioBase: Number(p.precio_venta),
          aromas: [],
        });
      }

      const grupo = gruposMap.get(grupoKey)!;
      grupo.aromas.push({
        id_producto: p.id_producto,
        nombreAroma,
        precio: Number(p.precio_venta),
        stock: p.stock_disponible,
      });
    }

    return Array.from(gruposMap.values());
  }, [productos]);

  const productosFiltrados = useMemo(() =>
    productosGenerales.filter(g => g.nombreBase.toLowerCase().includes(busqueda.toLowerCase())),
    [productosGenerales, busqueda]
  );

  const mostrarSelectorAroma = (grupo: GrupoProducto) => {
    setGrupoSeleccionado(grupo);
  };

  const cerrarSelectorAroma = () => {
    setGrupoSeleccionado(null);
  };

  const agregarAromaAlCarrito = (grupo: GrupoProducto, aroma: GrupoProducto['aromas'][0]) => {
    const key = `${grupo.id_producto}|${aroma.id_producto}`;
    setCarrito(prev => {
      const existe = prev.find(i => (i as any).keyAroma === key);
      if (existe) {
        return prev.map(i =>
          (i as any).keyAroma === key
            ? { ...i, cantidad: i.cantidad + 1, subtotal: (i.cantidad + 1) * i.precio }
            : i
        );
      }
      return [...prev, {
        id_producto: aroma.id_producto,
        producto_nombre: `${grupo.nombreBase} ${aroma.nombreAroma}`,
        precio: aroma.precio,
        cantidad: 1,
        subtotal: aroma.precio,
        keyAroma: key,
      }];
    });
    cerrarSelectorAroma();
  };

  const cambiarCantidad = (id_producto: number, delta: number) => {
    setCarrito(prev => prev.map(i => {
      if (i.id_producto !== id_producto) return i;
      const nuevaCantidad = i.cantidad + delta;
      return { ...i, cantidad: nuevaCantidad, subtotal: nuevaCantidad * i.precio };
    }).filter(i => i.cantidad > 0));
  };

  const total = carrito.reduce((acc, i) => acc + i.subtotal, 0);
  const totalItems = carrito.reduce((acc, i) => acc + i.cantidad, 0);

  const irACheckout = () => {
    if (carrito.length === 0) return;
    navegar('pos-checkout', { carrito, canal, total });
  };

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <View style={styles.contenedor}>
        <View style={styles.principal}>
          <View style={styles.barraSuperior}>
            <View style={styles.canales}>
              {CANALES_POS.map(c => (
                <TouchableOpacity key={c.value} style={[styles.canal, canal === c.value && styles.canalActivo]} onPress={() => setCanal(c.value)} activeOpacity={0.8}>
                  <Text style={[styles.canalTexto, canal === c.value && styles.canalTextoActivo]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.buscador}>
              <Ionicons name="search" size={18} color={PALETA.muted} />
              <TextInput style={styles.buscadorInput} placeholder="Buscar producto..." value={busqueda} onChangeText={setBusqueda} placeholderTextColor={PALETA.muted} />
            </View>
          </View>

          <Text style={styles.seccionTitulo}>Productos ({productosFiltrados.length})</Text>
          {loading ? (
            <Text style={styles.vacio}>Cargando productos...</Text>
          ) : productosFiltrados.length === 0 ? (
            <Text style={styles.vacio}>No hay productos disponibles</Text>
          ) : (
            <ScrollView contentContainerStyle={styles.grid}>
              {productosFiltrados.map(grupo => (
                <TouchableOpacity
                  key={grupo.id_producto}
                  style={styles.tarjetaProducto}
                  onPress={() => mostrarSelectorAroma(grupo)}
                  activeOpacity={0.8}
                >
                  <View style={styles.productoIcono}><Ionicons name="flower-outline" size={28} color={PALETA.slate} /></View>
                  <Text style={styles.productoNombre} numberOfLines={2}>{grupo.nombreBase}</Text>
                  <Text style={styles.productoPrecio}>S/${grupo.precioBase.toFixed(2)}</Text>
                  <View style={styles.aromasBadge}>
                    <Text style={styles.aromasBadgeTexto}>{grupo.aromas.length} aromas</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.carrito}>
          <View style={styles.carritoHeader}>
            <Text style={styles.carritoTitulo}>Carrito</Text>
            <View style={styles.carritoCount}><Text style={styles.carritoCountTexto}>{totalItems}</Text></View>
          </View>
          {carrito.length === 0 ? (
            <View style={styles.carritoVacio}>
              <Ionicons name="cart-outline" size={40} color={PALETA.creamBorder} />
              <Text style={styles.vacio}>Agregue productos al carrito</Text>
            </View>
          ) : (
            <ScrollView style={styles.carritoLista}>
              {carrito.map(item => (
                <View key={item.id_producto} style={styles.carritoItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemNombre} numberOfLines={1}>{item.producto_nombre}</Text>
                    <Text style={styles.itemPrecio}>S/${item.precio.toFixed(2)} c/u</Text>
                  </View>
                  <View style={styles.contador}>
                    <TouchableOpacity onPress={() => cambiarCantidad(item.id_producto, -1)} activeOpacity={0.7}><Ionicons name="remove-circle-outline" size={20} color={PALETA.roseText} /></TouchableOpacity>
                    <Text style={styles.contadorTexto}>{item.cantidad}</Text>
                    <TouchableOpacity onPress={() => cambiarCantidad(item.id_producto, 1)} activeOpacity={0.7}><Ionicons name="add-circle-outline" size={20} color={PALETA.greenText} /></TouchableOpacity>
                  </View>
                  <Text style={styles.itemSubtotal}>S/${item.subtotal.toFixed(2)}</Text>
                </View>
              ))}
            </ScrollView>
          )}
          <View style={styles.carritoFooter}>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValor}>S/${total.toFixed(2)}</Text></View>
            <TouchableOpacity style={[BASE_STYLES.btnPrimary, styles.checkoutBtn, carrito.length === 0 && styles.btnDeshabilitado]} onPress={irACheckout} disabled={carrito.length === 0} activeOpacity={0.88}>
              <Text style={BASE_STYLES.btnPrimaryText}>Continuar al Pago</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => reemplazar('pedidos')} activeOpacity={0.7}>
              <Text style={styles.linkPedidos}>Ver Pedidos</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {grupoSeleccionado && (
        <Modal visible={true} animationType="slide" transparent={true} onRequestClose={cerrarSelectorAroma}>
          <View style={styles.modalOverlay} onStartShouldSetResponder={() => true}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{grupoSeleccionado.nombreBase}</Text>
                <TouchableOpacity onPress={cerrarSelectorAroma} activeOpacity={0.7}>
                  <Ionicons name="close" size={24} color={PALETA.muted} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalSubtitle}>Seleccione aroma y cantidad</Text>
              <ScrollView style={styles.modalList}>
                {grupoSeleccionado.aromas.map(aroma => (
                  <View key={aroma.id_producto} style={styles.modalAromaItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalAromaNombre}>{aroma.nombreAroma}</Text>
                      <Text style={styles.modalAromaStock}>Stock: {aroma.stock}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => agregarAromaAlCarrito(grupoSeleccionado, aroma)}
                      style={styles.modalAromaAddBtn}
                      activeOpacity={0.7}
                      disabled={aroma.stock <= 0}
                    >
                      <Ionicons name="add" size={22} color={aroma.stock > 0 ? PALETA.white : PALETA.muted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </ScreenVariants.dashboard>
  );
};

const styles = StyleSheet.create({
  contenedor: { flex: 1, flexDirection: 'row', gap: 16, padding: 16, paddingBottom: 40 },
  principal: { flex: 2 },
  carrito: { flex: 1, minWidth: 280, backgroundColor: PALETA.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: PALETA.creamBorder, ...PALETA.shadowCard },
  barraSuperior: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginBottom: 16 },
  canales: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  canal: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: PALETA.creamTab },
  canalActivo: { backgroundColor: PALETA.charcoal },
  canalTexto: { fontSize: 12, color: PALETA.charcoal, fontWeight: '600' },
  canalTextoActivo: { color: PALETA.creamSand },
  buscador: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PALETA.white, borderWidth: 1, borderColor: PALETA.creamBorder, borderRadius: 999, paddingHorizontal: 14, height: 40, flex: 1, minWidth: 200 },
  buscadorInput: { flex: 1, fontSize: 13, color: PALETA.charcoal },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tarjetaProducto: { width: '31%', minWidth: 120, backgroundColor: PALETA.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: PALETA.creamBorder, position: 'relative', ...PALETA.shadowSoft },
  productoIcono: { alignItems: 'center', justifyContent: 'center', height: 50, marginBottom: 8 },
  productoNombre: { fontSize: 13, fontWeight: '600', color: PALETA.charcoal, minHeight: 32 },
  productoPrecio: { fontSize: 14, fontWeight: '700', color: PALETA.greenText, marginTop: 4 },
  agregarBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: PALETA.slate, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  vacio: { color: PALETA.muted, fontSize: 13, textAlign: 'center', padding: 20 },
  carritoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  carritoTitulo: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  carritoCount: { backgroundColor: PALETA.slate, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  carritoCountTexto: { color: PALETA.white, fontSize: 13, fontWeight: '700' },
  carritoVacio: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 60 },
  carritoLista: { flex: 1 },
  carritoItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: PALETA.creamBorder },
  itemNombre: { fontSize: 13, fontWeight: '600', color: PALETA.charcoal },
  itemPrecio: { fontSize: 11, color: PALETA.muted },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  contadorTexto: { fontSize: 13, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  itemSubtotal: { fontSize: 13, fontWeight: '700', color: PALETA.charcoal, minWidth: 60, textAlign: 'right' },
  carritoFooter: { gap: 12, paddingTop: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: PALETA.creamBorder },
  totalLabel: { fontSize: 16, fontWeight: '700', color: PALETA.charcoal },
  totalValor: { fontSize: 22, fontWeight: '700', color: PALETA.greenText },
  checkoutBtn: { width: '100%' },
  btnDeshabilitado: { opacity: 0.5 },
  linkPedidos: { textAlign: 'center', color: PALETA.slate, fontSize: 13, fontWeight: '600', paddingVertical: 8 },
  aromasBadge: { position: 'absolute', bottom: 8, left: 8, backgroundColor: PALETA.slate, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  aromasBadgeTexto: { fontSize: 10, fontWeight: '700', color: PALETA.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: PALETA.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '75%', ...PALETA.shadowCard },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: PALETA.charcoal },
  modalSubtitle: { fontSize: 13, color: PALETA.muted, marginBottom: 12 },
  modalList: { maxHeight: 300 },
  modalAromaItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: PALETA.creamBorder },
  modalAromaNombre: { fontSize: 14, fontWeight: '600', color: PALETA.charcoal },
  modalAromaStock: { fontSize: 12, color: PALETA.muted },
  modalAromaAddBtn: { padding: 10, backgroundColor: PALETA.slate, borderRadius: 10 },
});