// src/features/catalog/components/ModalProducto.tsx
// =====================================================================
// MODAL PRODUCTO — Único punto de selección de aromas del catálogo.
// Recibe el producto por props (no navega) y avisa al padre con onCerrar.
// Regla: requeridos = cantidad * aromas_por_unidad (dato del backend).
// Ya no hay ScreenVariants, useNavegacion ni Alert aquí.
// =====================================================================

import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { colores } from "@stefany/shared";
import type { ProductoCatalogo, ItemCarrito } from "@stefany/shared";
import { useCarritoStore } from "../../cart";
import { imagenProducto } from "../assets";

type Props = {
  visible: boolean;
  producto: ProductoCatalogo | null;
  onCerrar: () => void;
};

export function ModalProducto({ visible, producto, onCerrar }: Props) {
  const { agregarItem } = useCarritoStore();

  // Estado local: lo que el usuario cambia con los botones
  const [cantidad, setCantidad] = useState(1);
  const [aromasSeleccionados, setAromasSeleccionados] = useState<number[]>([]);
  const [error, setError] = useState("");

  // Derivados: se recalculan cada render, NO son estado
  const requeridos = producto ? cantidad * (producto.aromas_por_unidad ?? 1) : 0;
  const completado = requeridos > 0 && aromasSeleccionados.length === requeridos;

  // Al cambiar de producto se reinicia todo (cantidad incluida)
  useEffect(() => {
    setCantidad(1);
  }, [producto]);

  // Si cambia cantidad o producto, la selección anterior ya no sirve
  useEffect(() => {
    setAromasSeleccionados([]);
    setError("");
  }, [cantidad, producto]);

  const toggleAroma = (id: number) => {
    setAromasSeleccionados((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= requeridos) return prev; // límite alcanzado
      return [...prev, id];
    });
    setError("");
  };

  const handleAgregar = () => {
    if (!producto) return;
    if (!completado) {
      setError(`Debes elegir ${requeridos} aroma${requeridos > 1 ? "s" : ""}`);
      return;
    }
    const item: ItemCarrito = {
      id_producto: producto.id_producto,
      codigo_producto: producto.codigo_producto,
      nombre: producto.nombre,
      precio_venta: producto.precio_venta,
      cantidad,
      aromas_seleccionados: aromasSeleccionados,
      peso: producto.peso,
    };
    agregarItem(item);
    onCerrar(); // antes era volver()
  };

  // Guardia DESPUÉS de los hooks (regla de React)
  if (!visible || !producto) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={styles.overlay}>
        {/* Cerrar al tocar fuera del sheet */}
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onCerrar} />

        <View style={styles.sheet}>
          <TouchableOpacity style={styles.botonCerrar} onPress={onCerrar}>
            <Text style={styles.botonCerrarTexto}>×</Text>
          </TouchableOpacity>

          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.marcoImagen}>
              <Image
                source={imagenProducto(producto)}
                style={styles.imagenProducto}
                resizeMode="contain"
                accessibilityLabel={`Imagen de ${producto.nombre}`}
              />
            </View>
            <Text style={styles.nombre}>{producto.nombre}</Text>
            <Text style={styles.descripcion}>{producto.descripcion}</Text>
            <View style={styles.chips}>
              <Text style={[styles.chip, { backgroundColor: colores.verde.menta }]}>
                {producto.peso ?? "100 g"}
              </Text>
              <Text style={[styles.chip, { backgroundColor: colores.acento.floral }]}>
                Base glicerina vegetal
              </Text>
              <Text
                style={[
                  styles.chip,
                  { backgroundColor: colores.acento.miel, color: colores.texto.oscuro },
                ]}
              >
                Duración 20 a 30 usos
              </Text>
            </View>
            <Text style={styles.precio}>${Number(producto.precio_venta).toFixed(2)}</Text>

            <Text style={styles.seccionTitulo}>Parámetros del producto</Text>

            {/* Cantidad */}
            <View style={styles.cantidadRow}>
              <Text style={styles.cantidadLabel}>Cantidad</Text>
              <View style={styles.cantidadControl}>
                <TouchableOpacity
                  style={styles.btnCircle}
                  onPress={() => setCantidad(Math.max(1, cantidad - 1))}
                >
                  <Text style={styles.btnCircleText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.cantidadValor}>{cantidad}</Text>
                <TouchableOpacity
                  style={styles.btnCircle}
                  onPress={() => setCantidad(cantidad + 1)}
                >
                  <Text style={styles.btnCircleText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.helper}>
              Elige los aromas hoy! completa la cantidad seleccionada
            </Text>

            {/* Contador del frame 12:895 */}
            <View style={[styles.estado, completado && styles.estadoOk]}>
              <Text style={styles.estadoTexto}>
                Aromas asignados{" "}
                <Text style={styles.estadoNumero}>{aromasSeleccionados.length}</Text>
                {" / "}
                <Text style={styles.estadoNumero}>requieren {requeridos}</Text>
              </Text>
              {completado && (
                <Text style={styles.estadoCheck}>✓ Distribución completa de aromas</Text>
              )}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            {/* Grilla de aromas — 5 por fila como el diseño */}
            <Text style={styles.seccionTitulo}>Elige tus aromas</Text>
            <View style={styles.aromaGrid}>
              {producto.aromas.map((aroma) => {
                const seleccionado = aromasSeleccionados.includes(aroma.id);
                return (
                  <TouchableOpacity
                    key={aroma.id}
                    style={[styles.aromaCard, seleccionado && styles.aromaCardSelected]}
                    onPress={() => toggleAroma(aroma.id)}
                  >
                    <Text
                      style={[
                        styles.aromaNombre,
                        seleccionado && styles.aromaNombreSelected,
                      ]}
                    >
                      {aroma.nombre}
                    </Text>
                    <View style={styles.aromaBadge}>
                      <Text style={styles.aromaBadgeTexto}>{seleccionado ? "✓" : "+"}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.botonAgregar, !completado && styles.botonDisabled]}
              onPress={handleAgregar}
              disabled={!completado}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.botonAgregarTexto,
                  !completado && styles.botonAgregarTextoDisabled,
                ]}
              >
                Agregar al carrito
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    padding: 16,
  },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    width: "100%",
    maxWidth: 9999,
    maxHeight: "90%",
    backgroundColor: colores.fondo.blanco,
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 8,
  },
  botonCerrar: {
    position: "absolute",
    top: 10,
    right: 16,
    zIndex: 2,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  botonCerrarTexto: { fontSize: 26, lineHeight: 30, color: colores.texto.atenuado },
  scroll: { paddingBottom: 24 },
  marcoImagen: {
    height: 180,
    marginBottom: 14,
    borderRadius: 12,
    backgroundColor: colores.fondo.crema,
    overflow: "hidden",
  },
  imagenProducto: { width: "100%", height: "100%" },

  nombre: {
    fontSize: 22,
    fontWeight: "700",
    color: colores.texto.oscuro,
    marginBottom: 4,
    paddingRight: 32,
  },
  descripcion: { fontSize: 13, color: colores.texto.atenuado, lineHeight: 18, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
  chip: {
    fontSize: 10,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    color: colores.texto.claro,
  },
  precio: { fontSize: 20, fontWeight: "700", color: colores.verde.sabio, marginBottom: 14 },
  seccionTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: colores.texto.oscuro,
    marginTop: 6,
    marginBottom: 10,
  },

  cantidadRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 10 },
  cantidadLabel: { fontSize: 15, fontWeight: "600", color: colores.texto.oscuro, width: 80 },
  cantidadControl: { flexDirection: "row", alignItems: "center", gap: 12 },
  btnCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colores.verde.menta,
    justifyContent: "center",
    alignItems: "center",
  },
  btnCircleText: { fontSize: 20, fontWeight: "700", color: colores.texto.claro },
  cantidadValor: {
    fontSize: 18,
    fontWeight: "700",
    color: colores.texto.oscuro,
    minWidth: 30,
    textAlign: "center",
  },

  helper: { fontSize: 12, color: colores.texto.atenuado, marginBottom: 8, lineHeight: 18 },
  estado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colores.fondo.crema,
    borderWidth: 1,
    borderColor: colores.borde,
    marginBottom: 10,
  },
  estadoOk: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  estadoTexto: { fontSize: 12, color: colores.texto.oscuro },
  estadoNumero: { fontWeight: "700", color: colores.verde.sabio },
  estadoCheck: { fontSize: 12, fontWeight: "700", color: colores.verde.sabio },
  error: { color: "#C62828", fontSize: 12, marginBottom: 8, fontWeight: "600" },

  aromaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  aromaCard: {
    width: "18%",
    minWidth: 84,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colores.borde,
    backgroundColor: colores.fondo.blanco,
    alignItems: "center",
    position: "relative",
  },
  aromaCardSelected: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  aromaNombre: { fontSize: 12, fontWeight: "600", color: colores.texto.oscuro, textAlign: "center" },
  aromaNombreSelected: { color: colores.verde.sabio },
  aromaBadge: {
    position: "absolute",
    top: -6,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colores.verde.sabio,
    justifyContent: "center",
    alignItems: "center",
  },
  aromaBadgeTexto: { fontSize: 11, fontWeight: "700", color: colores.texto.claro },

  botonAgregar: {
    padding: 16,
    borderRadius: 10,
    backgroundColor: colores.verde.sabio,
    alignItems: "center",
    marginTop: 4,
  },
  botonDisabled: { backgroundColor: colores.verde.menta, opacity: 0.7 },
  botonAgregarTexto: { fontSize: 16, fontWeight: "700", color: colores.texto.claro },
  botonAgregarTextoDisabled: { color: colores.texto.atenuado },
});