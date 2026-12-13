// src/features/fabril/dashboard/screens/DashboardScreen.tsx
// =====================================================================
// PANTALLA DASHBOARD FABRIL — Tarjetas de navegación + resumen rápido.
// Usa ScreenVariants.dashboard (maxWidth 1400) + fabril API.
// Principio Single Responsibility: SOLO UI dashboard + fetch resumen.
// Delega HTTP a fabril.api.ts, navegación a useNavegacion, auth a useAuth.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useAuth } from "../../../../features/auth";
import { useNavegacion } from "../../../../navegacion/ContextoNavegacion";
import { colores } from "../../../../tema/colores";
import { Screen, ScreenVariants } from "../../../../shared/layout";
import { listarMateriasPrimas, listarCompras, listarOrdenesProduccion, listarVentas } from "../../api/fabril.api";
import { TARJETAS_DASHBOARD, type DashboardResumen } from "../../types";

export function DashboardScreen() {
  const { usuario } = useAuth();
  const { reemplazar } = useNavegacion();
  const [resumen, setResumen] = useState<DashboardResumen>({ materias: 0, compras: 0, ordenes: 0, ventas: 0 });

  useEffect(() => {
    Promise.all([listarMateriasPrimas(), listarCompras(), listarOrdenesProduccion(), listarVentas()])
      .then(([m, c, o, v]) => setResumen({ materias: m.length, compras: c.length, ordenes: o.length, ventas: v.length }))
      .catch(() => {});
  }, []);

  return (
    <ScreenVariants.dashboard backgroundColor="crema">
      <ScrollView style={styles.contenedor} contentContainerStyle={styles.scroll}>
        <View style={styles.cabecera}>
          <Text style={styles.titulo}>Hola, {usuario?.nombre ?? "Administrador"}</Text>
          <Text style={styles.subtitulo}>Panel del area fabril</Text>
        </View>
        <View style={styles.grid}>
          {TARJETAS_DASHBOARD.map((t) => (
            <TouchableOpacity key={t.nombre} style={styles.tarjeta} onPress={() => reemplazar(t.nombre)}>
              <View style={styles.circulo}><Text style={styles.inicial}>{t.titulo.charAt(0)}</Text></View>
              <Text style={styles.tarjetaTitulo}>{t.titulo}</Text>
              <Text style={styles.tarjetaDesc}>{t.descripcion}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.estadisticas}>
          <Text style={styles.estadisticasTitulo}>Resumen rapido</Text>
          {[
            { etiqueta: "Materias primas", valor: resumen.materias },
            { etiqueta: "Compras registradas", valor: resumen.compras },
            { etiqueta: "Ordenes de produccion", valor: resumen.ordenes },
            { etiqueta: "Ventas", valor: resumen.ventas },
          ].map((fila) => (
            <View key={fila.etiqueta} style={styles.filaEstadistica}>
              <Text style={styles.filaEtiqueta}>{fila.etiqueta}</Text>
              <Text style={styles.filaValor}>{fila.valor}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenVariants.dashboard>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  cabecera: { marginBottom: 20 },
  titulo: { fontSize: 22, fontWeight: "700", color: colores.texto.oscuro },
  subtitulo: { fontSize: 14, color: colores.texto.atenuado },
  grid: { gap: 12 },
  tarjeta: { backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colores.borde },
  circulo: { width: 40, height: 40, borderRadius: 20, backgroundColor: colores.verde.menta, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  inicial: { fontSize: 18, fontWeight: "700", color: colores.verde.sabio },
  tarjetaTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro },
  tarjetaDesc: { fontSize: 12, color: colores.texto.atenuado, marginTop: 2 },
  estadisticas: { marginTop: 24, backgroundColor: colores.fondo.blanco, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colores.borde },
  estadisticasTitulo: { fontSize: 16, fontWeight: "700", color: colores.texto.oscuro, marginBottom: 8 },
  filaEstadistica: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colores.borde },
  filaEtiqueta: { color: colores.texto.atenuado },
  filaValor: { fontWeight: "700", color: colores.texto.oscuro },
});