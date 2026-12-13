// src/shared/layout/Container.tsx
// Componente de contenedor responsive con ancho máximo centrado.
// Soluciona el problema "todo agrandado en web" limitando el ancho de lectura
// y proporcionando padding consistente en todos los breakpoints.

import React from "react";
import { View, StyleSheet, Platform, useWindowDimensions, ViewStyle } from "react-native";
import { colores } from "../../tema/colores";

export interface ContainerProps {
  children: React.ReactNode;
  /** Ancho máximo del contenedor (default: 1100px - óptimo para lectura) */
  maxWidth?: number;
  /** Padding horizontal en móvil (default: 16) */
  paddingHorizontal?: number;
  /** Padding horizontal en tablet (default: 24) */
  paddingHorizontalTablet?: number;
  /** Padding horizontal en desktop (default: 32) */
  paddingHorizontalDesktop?: number;
  /** Si true, elimina el padding horizontal (útil para full-bleed sections) */
  fullBleed?: boolean;
  /** Estilos adicionales (compatibles con ViewStyle de RN) */
  style?: ViewStyle | ViewStyle[];
  /** testID para testing */
  testID?: string;
}

/**
 * Container - Clase contenedora que implementa el patrón "Wrapper/Container" de POO.
 * Encapsula la lógica de responsive design y proporciona una API consistente
 * para limitar el ancho de contenido en web sin afectar mobile.
 * 
 * Responsabilidad única: Layout horizontal + centrado + padding responsive.
 * No conoce nada de negocio, solo presentación estructural.
 */
export const Container: React.FC<ContainerProps> = ({
  children,
  maxWidth = 1100,
  paddingHorizontal = 16,
  paddingHorizontalTablet = 24,
  paddingHorizontalDesktop = 32,
  fullBleed = false,
  style,
  testID,
}) => {
  const { width } = useWindowDimensions();
  
  // Determinar breakpoint actual (lógica encapsulada)
  const isDesktop = Platform.OS === "web" && width >= 1024;
  const isTablet = Platform.OS === "web" && width >= 768 && width < 1024;
  const isMobile = !isDesktop && !isTablet;

  // Calcular padding según breakpoint (polimorfismo de comportamiento por plataforma)
  const currentPadding = fullBleed 
    ? 0 
    : isDesktop 
      ? paddingHorizontalDesktop 
      : isTablet 
        ? paddingHorizontalTablet 
        : paddingHorizontal;

  const containerStyle: ViewStyle[] = [
    styles.container,
    { maxWidth, paddingHorizontal: currentPadding },
    style as ViewStyle,
  ];

  return (
    <View style={containerStyle} testID={testID}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignSelf: "center", // Centra el contenedor cuando maxWidth < viewport
    // En RN web, maxWidth + alignSelf:center = centrado horizontal automático
  },
});

/**
 * Helper tipado para crear variantes de Container preconfiguradas.
 * Patrón Factory Method para variaciones comunes.
 */
export const ContainerVariants = {
  /** Contenedor estándar para pantallas de contenido */
  screen: (props: Omit<ContainerProps, "maxWidth">) => (
    <Container maxWidth={1100} {...props} />
  ),
  /** Contenedor ancho para dashboards/tablas */
  wide: (props: Omit<ContainerProps, "maxWidth">) => (
    <Container maxWidth={1400} {...props} />
  ),
  /** Contenedor estrecho para formularios/login */
  narrow: (props: Omit<ContainerProps, "maxWidth">) => (
    <Container maxWidth={520} {...props} />
  ),
  /** Sin límite de ancho (full bleed) */
  full: (props: Omit<ContainerProps, "maxWidth" | "fullBleed">) => (
    <Container maxWidth={9999} fullBleed={true} {...props} />
  ),
};