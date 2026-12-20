// packages/shared/features/fabril/maestros/screens/MaestroWrappers.tsx
// Wrappers que conectan la ruta actual con la config correcta del maestro.
// Single Responsibility: Resolver config por nombre de ruta y pasársela al componente genérico.

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useNavegacion, NombrePantalla } from "@/navigation";
import { MAESTROS_CONFIG, MaestroConfig } from "../types";
import { MaestroListScreen } from "./MaestroListScreen";
import { MaestroFormScreen } from "./MaestroFormScreen";

// Mapea nombre de ruta (ej: "categorias", "categorias-form") a MaestroConfig
const getConfigFromRoute = (pantalla: NombrePantalla): MaestroConfig | null => {
  // Lista: "categorias", "aromas", "presentaciones", "colores"
  // Form: "categorias-form", "aromas-form", "presentaciones-form", "colores-form"
  const base = pantalla.replace('-form', '');
  return MAESTROS_CONFIG[base as keyof typeof MAESTROS_CONFIG] ?? null;
};

const errorStyles = StyleSheet.create({
  container: { padding: 16, alignItems: 'center', justifyContent: 'center', flex: 1 },
  text: { color: 'red', fontSize: 14, textAlign: 'center' },
});

// Wrapper para lista: inyecta config basado en ruta actual
export const MaestroListWrapper: React.FC = () => {
  const { pantalla } = useNavegacion();
  const config = getConfigFromRoute(pantalla);

  if (!config) {
    return (
      <View style={errorStyles.container}>
        <Text style={errorStyles.text}>Maestro no configurado: {pantalla}</Text>
      </View>
    );
  }

  return <MaestroListScreen config={config} />;
};

// Wrapper para formulario: inyecta config + params (item, modo)
export const MaestroFormWrapper: React.FC = () => {
  const { pantalla, parametros } = useNavegacion();
  const config = getConfigFromRoute(pantalla);

  if (!config) {
    return (
      <View style={errorStyles.container}>
        <Text style={errorStyles.text}>Maestro no configurado: {pantalla}</Text>
      </View>
    );
  }

  return <MaestroFormScreen config={config} routeParams={parametros} />;
};