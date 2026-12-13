// src/features/catalog/screens/ProductDetailScreen.tsx
// =====================================================================
// PANTALLA DETALLE PRODUCTO — Selección de aromas (regla: cantidad * aromas_por_unidad).
// Basado en mockup: parámetros fijos + contador cantidad + grilla aromas con +/- + validación.
// Principio Single Responsibility: SOLO UI detalle + lógica selección aromas.
// Delega carrito a useCarritoStore, navegación a useNavegacion.
// =====================================================================

import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { colores } from "../../../tema/colores";
import { estiloBoton } from "../../../tema/tipografia";
import { ProductoCatalogo, ItemCarrito } from "../../../models/producto";
import { useCarritoStore } from "../../../features/cart";
import { Screen, ScreenVariants } from "../../../shared/layout";

type Parametros = { producto: ProductoCatalogo };

export function ProductDetailScreen() {
  const { parametros, volver } = useNavegacion();
  const { agregarItem } = useCarritoStore();
  const producto = parametros.producto as ProductoCatalogo | undefined;

  const [cantidad, setCantidad] = useState(1);
  const [aromasSeleccionados, setAromasSeleccionados] = useState<number[]>([]);
  const [error, setError] = useState("");

  // Total de aromas requeridos = cantidad * aromas_por_unidad
  const requeridos = producto ? cantidad * (producto.aromas_por_unidad ?? 1) : 0;
  const completado = aromasSeleccionados.length === requeridos && requeridos > 0;

  // Resetear selección si cambia la cantidad
  useEffect(() => {
    setAromasSeleccionados([]);
    setError("");
  }, [cantidad]);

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
    Alert.alert("Añadido", `${producto.nombre} x${cantidad} → carrito`);
    volver();
  };

  if (!producto) {
    return (
      <ScreenVariants.content backgroundColor="crema">
        <View style={styles.contenedor}>
          <Text style={styles.titulo}>Cargando…</Text>
        </View>
      </ScreenVariants.content>
    );
  }

  return (
    <ScreenVariants.content backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Foto + info básica */}
        <View style={styles.header}>
          <View style={styles.fotoGrande}>
            <Text style={styles.fotoIcon}>🧼</Text>
          </View>
          <View style={styles.infoHeader}>
            <Text style={styles.nombre}>{producto.nombre}</Text>
            <Text style={styles.descripcion}>{producto.descripcion}</Text>
            <View style={styles.chips}>
              <Text style={[styles.chip, { backgroundColor: colores.verde.menta }]}>{producto.tipo}</Text>
              {producto.peso && <Text style={[styles.chip, { backgroundColor: colores.acento.floral }]}>{producto.peso}</Text>}
            </View>
            <Text style={styles.precio}>${Number(producto.precio_venta).toFixed(2)}</Text>
          </View>
        </View>

        {/* Parámetros fijos (del mockup) */}
        <View style={styles.seccion}>
          <Text style={styles.seccionTitulo}>Parámetros</Text>
          <View style={styles.paramGrid}>
            <View style={styles.param}>
              <Text style={styles.paramLabel}>Peso</Text>
              <Text style={styles.paramValor}>{producto.peso ?? "100 g"}</Text>
            </View>
            <View style={styles.param}>
              <Text style={styles.paramLabel}>Base</Text>
              <Text style={styles.paramValor}>Glicerina vegetal</Text>
            </View>
            <View style={styles.param}>
              <Text style={styles.paramLabel}>Duración</Text>
              <Text style={styles.paramValor}>20-25 usos</Text>
            </View>
          </View>
        </View>

        {/* Cantidad + regla aromas */}
        <View style={styles.seccion}>
          <View style={styles.cantidadRow}>
            <Text style={styles.cantidadLabel}>Cantidad</Text>
            <View style={styles.cantidadControl}>
              <TouchableOpacity style={styles.btnCircle} onPress={() => setCantidad(Math.max(1, cantidad - 1))}>
                <Text style={styles.btnCircleText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.cantidadValor}>{cantidad}</Text>
              <TouchableOpacity style={styles.btnCircle} onPress={() => setCantidad(cantidad + 1)}>
                <Text style={styles.btnCircleText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Regla explicativa */}
          <Text style={styles.regla}>
            Cada unidad requiere <Text style={styles.reglaBold}>{producto.aromas_por_unidad} aroma</Text>
            {producto.aromas_por_unidad > 1 ? "s" : ""} → total <Text style={styles.reglaBold}>{requeridos}</Text>
          </Text>

          {/* Estado distribución */}
          <View style={[styles.estado, completado && styles.estadoOk]}>
            <Text style={styles.estadoTexto}>
              Aromas asignados <Text style={styles.estadoNumero}>{aromasSeleccionados.length}</Text> /
              <Text style={styles.estadoNumero}>{requeridos}</Text> requeridos
            </Text>
            {completado && <Text style={styles.estadoCheck}>✓ Distribución completa de aromas</Text>}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          {/* Grilla de aromas */}
          <Text style={styles.seccionTitulo}>Elige tus aromas</Text>
          <View style={styles.aromaGrid}>
            {producto.aromas.map((aroma) => (
              <TouchableOpacity
                key={aroma.id}
                style={[
                  styles.aromaCard,
                  aromasSeleccionados.includes(aroma.id) && styles.aromaCardSelected,
                ]}
                onPress={() => toggleAroma(aroma.id)}
              >
                <Text style={[
                  styles.aromaNombre,
                  aromasSeleccionados.includes(aroma.id) && styles.aromaNombreSelected,
                ]}>
                  {aroma.nombre}
                </Text>
                {aromasSeleccionados.includes(aroma.id) && (
                  <View style={styles.checkCircle}><Text style={styles.checkText}>✓</Text></View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Botón agregar */}
        <TouchableOpacity
          style={[styles.botonAgregar, !completado && styles.botonDisabled]}
          onPress={handleAgregar}
          disabled={!completado}
          activeOpacity={0.8}
        >
          <Text style={[styles.botonAgregarTexto, !completado && styles.botonAgregarTextoDisabled]}>
            Añadir al carrito
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, paddingHorizontal: 16 },
  titulo: { fontSize: 20, fontWeight: "700", color: colores.texto.oscuro, textAlign: "center", marginVertical: 24 },
  scroll: { paddingBottom: 100 },
  header: { flexDirection: "row", gap: 16, marginBottom: 20 },
  fotoGrande: { width: 120, height: 120, borderRadius: 12, backgroundColor: colores.fondo.crema, justifyContent: "center", alignItems: "center" },
  fotoIcon: { fontSize: 56 },
  infoHeader: { flex: 1 },
  nombre: { fontSize: 20, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 4 },
  descripcion: { fontSize: 13, color: colores.texto.atenuado, lineHeight: 18, marginBottom: 8 },
  chips: { flexDirection: "row", gap: 6, marginBottom: 8 },
  chip: { fontSize: 10, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, color: colores.texto.claro },
  precio: { fontSize: 22, fontWeight: "700", color: colores.verde.sabio },

  seccion: { marginBottom: 20 },
  seccionTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 12 },

  paramGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  param: { flex: 1, minWidth: 90 },
  paramLabel: { fontSize: 11, color: colores.texto.atenuado, marginBottom: 2 },
  paramValor: { fontSize: 13, fontWeight: "600", color: colores.texto.oscuro },

  cantidadRow: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8 },
  cantidadLabel: { fontSize: 15, fontWeight: "600", color: colores.texto.oscuro, width: 80 },
  cantidadControl: { flexDirection: "row", alignItems: "center", gap: 12 },
  btnCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: colores.verde.menta, justifyContent: "center", alignItems: "center" },
  btnCircleText: { fontSize: 20, fontWeight: "700", color: colores.texto.claro },
  cantidadValor: { fontSize: 18, fontWeight: "700", color: colores.texto.oscuro, minWidth: 30, textAlign: "center" },

  regla: { fontSize: 12, color: colores.texto.atenuado, marginBottom: 4, lineHeight: 18 },
  reglaBold: { fontWeight: "700", color: colores.texto.oscuro },

  estado: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 8, backgroundColor: colores.fondo.blanco, borderWidth: 1, borderColor: colores.borde, marginBottom: 12 },
  estadoOk: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  estadoTexto: { fontSize: 12, color: colores.texto.oscuro },
  estadoNumero: { fontWeight: "700", color: colores.verde.sabio },
  estadoCheck: { fontSize: 12, fontWeight: "700", color: colores.verde.sabio },

  error: { color: "#C62828", fontSize: 12, marginBottom: 8, fontWeight: "600" },

  aromaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  aromaCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colores.borde,
    backgroundColor: colores.fondo.blanco,
    minWidth: 90,
    alignItems: "center",
  },
  aromaCardSelected: { borderColor: colores.verde.sabio, backgroundColor: "#F0FFF0" },
  aromaNombre: { fontSize: 12, fontWeight: "600", color: colores.texto.oscuro, textAlign: "center" },
  aromaNombreSelected: { color: colores.verde.sabio },
  checkCircle: { position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: colores.verde.sabio, justifyContent: "center", alignItems: "center" },
  checkText: { fontSize: 11, fontWeight: "700", color: colores.texto.claro },

  botonAgregar: { padding: 16, borderRadius: 10, backgroundColor: colores.verde.sabio, alignItems: "center", marginTop: 8 },
  botonDisabled: { backgroundColor: colores.verde.menta, opacity: 0.6 },
  botonAgregarTexto: { fontSize: 16, fontWeight: "700", color: colores.texto.claro },
  botonAgregarTextoDisabled: { color: colores.texto.atenuado },
});