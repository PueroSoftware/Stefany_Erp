// src/features/catalog/components/HeaderTienda.tsx
// =====================================================================
// HEADER TIENDA — Cabecera global del storefront (frame Figma 12:2).
// Marca centrada, acceso rápido al catálogo y menú principal.
// =====================================================================

import React, { useState } from "react";
import { Image,View, Text, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colores } from "@stefany/shared";
import { useNavegacion, NombrePantalla } from "../../../navegacion/ContextoNavegacion";

const ENLACES: { nombre: NombrePantalla; etiqueta: string }[] = [
  { nombre: "inicio", etiqueta: "Inicio" },
  { nombre: "catalogo", etiqueta: "Catálogo" },
];
const LOGO_MARCA = require("../../../assets/marca/isologo.png");

export function HeaderTienda() {
  const { pantalla, reemplazar } = useNavegacion();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const irA = (nombre: NombrePantalla) => {
    setMenuAbierto(false);
    reemplazar(nombre);
  };

  return (
    <View style={styles.header}>
      <View style={styles.barra}>
        <TouchableOpacity style={styles.identidad} onPress={() => irA("inicio")} activeOpacity={0.8}>
         <Image source ={ LOGO_MARCA} style={styles.logo} />
          <Text style={styles.eslogan}>JABONES Y VELAS ARTESANALES</Text>
        </TouchableOpacity>

        <View style={styles.acciones}>
          <TouchableOpacity
            onPress={() => irA("catalogo")}
            style={styles.vistaRapida}
            accessibilityLabel="Ver catálogo"
          >
            <Text style={styles.vistaRapidaTexto}>Vista rápida</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMenuAbierto(true)}
            style={styles.iconoBtn}
            accessibilityLabel="Abrir menú"
          >
            <Ionicons name="menu-outline" size={15} color={colores.texto.oscuro} />
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={menuAbierto}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuAbierto(false)}
      >
        <View style={styles.overlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={() => setMenuAbierto(false)}
          />
          <View style={styles.menu}>
            <Text style={styles.menuTitulo}>Menú</Text>
            {ENLACES.map((enlace) => (
              <TouchableOpacity
                key={enlace.nombre}
                style={[styles.menuItem, pantalla === enlace.nombre && styles.menuItemActivo]}
                onPress={() => irA(enlace.nombre)}
              >
                <Text style={styles.menuItemTexto}>{enlace.etiqueta}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colores.fondo.blanco,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  barra: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    height: 64,
    width: "100%",
    alignSelf: "center",
  },
  identidad: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  marca: {
    fontSize: 16,
    fontWeight: "600",
    color: colores.texto.oscuro,
    letterSpacing: 1.2,
    textAlign: "center",
  },
  eslogan: {
    fontSize: 14,
    color: colores.texto.atenuado,
    marginTop: 2,
    letterSpacing: 0.8,
    textAlign: "center",
  },
  acciones: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    zIndex: 1,
  },
  vistaRapida: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colores.fondo.crema,
  },
  vistaRapidaTexto: { fontSize: 13, color: colores.texto.oscuro },
  iconoBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F0EFEC",
    justifyContent: "center",
    alignItems: "center",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  menu: {
    width: "80%",
    maxWidth: 320,
    backgroundColor: colores.fondo.blanco,
    borderRadius: 12,
    padding: 16,
  },
  menuTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: colores.texto.oscuro,
    marginBottom: 12,
  },
  menuItem: { paddingVertical: 10, paddingHorizontal: 8, borderRadius: 8 },
  menuItemActivo: { backgroundColor: colores.verde.menta },
  menuItemTexto: { fontSize: 14, color: colores.texto.oscuro },

  logo:{
    width:48,
    height:48,
    resizeMode: "contain",
    marginBottom: 4,
  },
});
