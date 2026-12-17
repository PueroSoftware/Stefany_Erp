import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion, NombrePantalla } from "@stefany/shared";
import { colores } from "@stefany/shared";

// Definicion de tabs. Cada tab es una pantalla RAIZ (usa reemplazar, no navegar).
const TABS_FABRIL: { nombre: NombrePantalla; icono: keyof typeof Ionicons.glyphMap; etiqueta: string }[] = [
  { nombre: "dashboard", icono: "stats-chart-outline", etiqueta: "Panel" },
  { nombre: "inventario", icono: "cube-outline", etiqueta: "Inventario" },
  { nombre: "compras", icono: "bag-outline", etiqueta: "Insumos" },
  { nombre: "produccion", icono: "construct-outline", etiqueta: "Producción" },
  { nombre: "pos", icono: "cash-outline", etiqueta: "POS" },
  { nombre: "pedidos", icono: "receipt-outline", etiqueta: "Pedidos" },
  { nombre: "usuarios", icono: "people-outline", etiqueta: "Usuarios" },
  { nombre: "categorias", icono: "list-outline", etiqueta: "Maestros" },
  { nombre: "perfil", icono: "person-outline", etiqueta: "Perfil" },
];

// Submenu para Compras
const SUBMENU_COMPRAS: { nombre: NombrePantalla; etiqueta: string }[] = [
  { nombre: "compras", etiqueta: "Compras" },
  { nombre: "proveedor-form", etiqueta: "Nuevo Proveedor" },
  { nombre: "registrar-compra", etiqueta: "Registrar Compra" },
];

// Submenu para Producción
const SUBMENU_PRODUCCION: { nombre: NombrePantalla; etiqueta: string }[] = [
  { nombre: "produccion", etiqueta: "Producción" },
  { nombre: "producto-form", etiqueta: "Nuevo Producto" },
  { nombre: "registrar-produccion", etiqueta: "Registrar Producción" },
];

// Submenu para Ventas / POS
const SUBMENU_POS: { nombre: NombrePantalla; etiqueta: string }[] = [
  { nombre: "pos", etiqueta: "Punto de Venta" },
  { nombre: "pedidos", etiqueta: "Pedidos" },
  { nombre: "pagos", etiqueta: "Pagos" },
  { nombre: "envios", etiqueta: "Envíos" },
];

// Submenu para Usuarios
const SUBMENU_USUARIOS: { nombre: NombrePantalla; etiqueta: string }[] = [
  { nombre: "usuarios", etiqueta: "Usuarios" },
  { nombre: "lista-clientes", etiqueta: "Clientes" },
  { nombre: "usuario-form", etiqueta: "Nuevo Usuario" },
];

// Mapas exportados para que AppRoutes sepa cuales pantallas son "raiz" (sin boton volver)
export const ES_RAIZ_FABRIL: NombrePantalla[] = Array.from(new Set([
  ...TABS_FABRIL.map((t) => t.nombre),
  ...SUBMENU_COMPRAS.map((t) => t.nombre),
  ...SUBMENU_PRODUCCION.map((t) => t.nombre),
  ...SUBMENU_POS.map((t) => t.nombre),
  ...SUBMENU_USUARIOS.map((t) => t.nombre),
]));

export function BarraTabs({ esFabril }: { esFabril: boolean }) {
  const { pantalla, reemplazar } = useNavegacion();
  const tabs = TABS_FABRIL;
  const [submenuVisible, setSubmenuVisible] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);

  const esCompras = pantalla === "compras" || pantalla === "proveedor-form" || pantalla === "registrar-compra";
  const esProduccion = pantalla === "produccion" || pantalla === "producto-form" || pantalla === "registrar-produccion";
  const esPOS = pantalla === "pos" || pantalla === "pedidos" || pantalla === "detalle-pedido" || pantalla === "pagos" || pantalla === "envios" || pantalla === "recibo" || pantalla === "pos-checkout" || pantalla === "ventas";
  const esUsuarios = pantalla === "usuarios" || pantalla === "lista-clientes" || pantalla === "usuario-form";

  return (
    <View style={styles.barra}>
      {tabs.map((tab) => {
        const activo = 
          pantalla === tab.nombre || 
          (tab.nombre === "compras" && esCompras) || 
          (tab.nombre === "produccion" && esProduccion) ||
          ((tab.nombre === "pos" || tab.nombre === "pedidos") && esPOS) ||
          (tab.nombre === "usuarios" && esUsuarios);
        const color = activo ? colores.verde.sabio : colores.texto.atenuado;
        return (
          <TouchableOpacity
            key={tab.nombre}
            style={styles.tab}
            onPress={() => {
              if (tab.nombre === "compras") {
                setActiveSubmenu(activeSubmenu === "compras" ? null : "compras");
              } else if (tab.nombre === "produccion") {
                setActiveSubmenu(activeSubmenu === "produccion" ? null : "produccion");
              } else if (tab.nombre === "pos") {
                setActiveSubmenu(activeSubmenu === "pos" ? null : "pos");
              } else if (tab.nombre === "usuarios") {
                setActiveSubmenu(activeSubmenu === "usuarios" ? null : "usuarios");
              } else {
                setActiveSubmenu(null);
                reemplazar(tab.nombre);
              }
            }}
          >
            <Ionicons name={tab.icono} size={20} color={color} />
            <Text style={[styles.etiqueta, { color }, activo && styles.etiquetaActiva]}>{tab.etiqueta}</Text>
            {tab.nombre === "compras" && activeSubmenu === "compras" && (
              <View style={styles.submenu}>
                {SUBMENU_COMPRAS.map((item) => (
                  <TouchableOpacity
                    key={item.nombre}
                    style={styles.submenuItem}
                    onPress={() => {
                      setActiveSubmenu(null);
                      reemplazar(item.nombre);
                    }}
                  >
                    <Text style={styles.submenuTexto}>{item.etiqueta}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {tab.nombre === "produccion" && activeSubmenu === "produccion" && (
              <View style={styles.submenu}>
                {SUBMENU_PRODUCCION.map((item) => (
                  <TouchableOpacity
                    key={item.nombre}
                    style={styles.submenuItem}
                    onPress={() => {
                      setActiveSubmenu(null);
                      reemplazar(item.nombre);
                    }}
                  >
                    <Text style={styles.submenuTexto}>{item.etiqueta}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {tab.nombre === "pos" && activeSubmenu === "pos" && (
              <View style={styles.submenu}>
                {SUBMENU_POS.map((item) => (
                  <TouchableOpacity
                    key={item.nombre}
                    style={styles.submenuItem}
                    onPress={() => {
                      setActiveSubmenu(null);
                      reemplazar(item.nombre);
                    }}
                  >
                    <Text style={styles.submenuTexto}>{item.etiqueta}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {tab.nombre === "usuarios" && activeSubmenu === "usuarios" && (
              <View style={styles.submenu}>
                {SUBMENU_USUARIOS.map((item) => (
                  <TouchableOpacity
                    key={item.nombre}
                    style={styles.submenuItem}
                    onPress={() => {
                      setActiveSubmenu(null);
                      reemplazar(item.nombre);
                    }}
                  >
                    <Text style={styles.submenuTexto}>{item.etiqueta}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.fondo.blanco,
    paddingVertical: 8,
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 2 },
  etiqueta: { fontSize: 10, marginTop: 2 },
  etiquetaActiva: { fontWeight: "700" },
  submenu: {
    position: "absolute",
    bottom: 50,
    backgroundColor: colores.fondo.blanco,
    borderRadius: 8,
    padding: 8,
    minWidth: 160,
    borderWidth: 1,
    borderColor: colores.borde,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  submenuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  submenuTexto: {
    fontSize: 14,
    color: colores.texto.oscuro,
  },
});
