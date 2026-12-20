// src/shared/layout/Screen.tsx
// Componente de pantalla base que compone: SafeAreaView + StatusBar + Container.
// Proporciona una estructura consistente para todas las pantallas de la app.
// Patrón Composite de POO: compone primitivas de RN en una abstracción de alto nivel.

import React from "react";
import { SafeAreaView, StatusBar, StyleSheet, Platform, View, StyleProp, ViewStyle } from "react-native";
import { Container, ContainerProps } from "./Container";
import { colores } from "../theme/colors";
import { useTema } from "../theme/ThemeProvider";

export interface ScreenProps extends Omit<ContainerProps, "children"> {
  children: React.ReactNode;
  /** Color de fondo de la pantalla (default: crema del tema) */
  backgroundColor?: "blanco" | "crema";
  /** Estilo de la StatusBar (default: dark-content) */
  statusBarStyle?: "dark-content" | "light-content";
  /** Si true, oculta la StatusBar (p.ej. splash screens) */
  statusBarHidden?: boolean;
  /** Si true, usa SafeAreaView (default: true). Desactivar para modales full-screen */
  useSafeArea?: boolean;
  /** Contenido adicional para renderizar fuera del Container (p.ej. FloatingActionButton) */
  floatingContent?: React.ReactNode;
  /** Callback al montar (para analytics, tracking, etc.) */
  onMount?: () => void;
}

/**
 * Screen - Componente base de pantalla que encapsula la estructura común.
 * 
 * Jerarquía de composición (Composite Pattern):
 *   Screen
 *   ├── StatusBar (configurable)
 *   └── SafeAreaView (opcional)
 *       └── Container (maxWidth centrado + padding responsive)
 *           └── children (contenido de la pantalla)
 *           └── floatingContent (opcional, superpuesto)
 * 
 * Responsabilidades:
 * - Manejar SafeArea insets (notch, home indicator, status bar)
 * - Configurar StatusBar según tema/pantalla
 * - Proporcionar Container centrado con maxWidth (fix web "agrandado")
 * - Fondo consistente según tema
 * - Punto de extensión para floating content (FAB, carrito flotante, etc.)
 * 
 * Principio Open/Closed: extensible via props sin modificar el componente.
 * Principio Single Responsibility: solo estructura de pantalla, sin lógica de negocio.
 */
export const Screen: React.FC<ScreenProps> = ({
  children,
  backgroundColor = "crema",
  statusBarStyle = "dark-content",
  statusBarHidden = false,
  useSafeArea = true,
  floatingContent,
  onMount,
  // Container props (spread)
  maxWidth,
  paddingHorizontal,
  paddingHorizontalTablet,
  paddingHorizontalDesktop,
  fullBleed,
  style,
  testID,
}) => {
  const { colores: temaColores } = useTema();
  const bgColor = temaColores.fondo[backgroundColor];

  // Efecto de ciclo de vida encapsulado
  React.useEffect(() => {
    onMount?.();
  }, [onMount]);

  const containerStyle = StyleSheet.flatten([styles.containerFlex, style]);
  const content = (
    <Container
      maxWidth={maxWidth}
      paddingHorizontal={paddingHorizontal}
      paddingHorizontalTablet={paddingHorizontalTablet}
      paddingHorizontalDesktop={paddingHorizontalDesktop}
      fullBleed={fullBleed}
      style={containerStyle}
      testID={testID}
    >
      {children}
    </Container>
  );

  const withSafeArea = useSafeArea ? (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bgColor }]}>
      <View style={styles.contentWrap}>{content}</View>
      {floatingContent}
    </SafeAreaView>
  ) : (
    <View style={[styles.safeArea, { backgroundColor: bgColor }]}>
      <View style={styles.contentWrap}>{content}</View>
      {floatingContent}
    </View>
  );

  // StatusBar backgroundColor no soportado en web (react-native-web)
  const statusBarProps = Platform.OS === "web"
    ? { barStyle: statusBarStyle, translucent: false, hidden: statusBarHidden }
    : { barStyle: statusBarStyle, backgroundColor: bgColor, translucent: Platform.OS === "ios", hidden: statusBarHidden };

  return (
    <>
      <StatusBar {...statusBarProps} />
      {withSafeArea}
    </>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // Background se aplica via style prop para soportar tema dinámico
  },
  contentWrap: {
    flex: 1,
    minHeight: 0,
  },
  containerFlex: {
    flex: 1,
    minHeight: 0,
  },
});

/**
 * Variantes preconfiguradas de Screen (Factory Methods).
 * Permiten crear pantallas tipadas semánticamente sin repetir props.
 */
export const ScreenVariants = {
  /** Pantalla estándar de contenido (catálogo, detalle, historial, etc.) */
  content: (props: Omit<ScreenProps, "maxWidth">) => (
    <Screen maxWidth={1100} {...props} />
  ),
  /** Pantalla de formulario/login/registro (ancho estrecho centrado) */
  form: (props: Omit<ScreenProps, "maxWidth">) => (
    <Screen maxWidth={520} {...props} />
  ),
  /** Pantalla ancha para dashboards, tablas, reportes */
  dashboard: (props: Omit<ScreenProps, "maxWidth">) => (
    <Screen maxWidth={1400} {...props} />
  ),
  /** Pantalla full-bleed (mapas, galerías, landing) */
  full: (props: Omit<ScreenProps, "maxWidth" | "fullBleed">) => (
    <Screen maxWidth={9999} fullBleed={true} {...props} />
  ),
  /** Pantalla sin SafeArea (modales, overlays) */
  modal: (props: Omit<ScreenProps, "useSafeArea">) => (
    <Screen useSafeArea={false} {...props} />
  ),
};

/**
 * Hook personalizado para acceder a la configuración de pantalla actual.
 * Útil para componentes que necesitan adaptarse al contenedor padre.
 */
export const useScreenConfig = () => {
  // En el futuro podríamos exponer el contexto del Screen actual
  // para que hijos sepan si están en container narrow/wide/full
  return {
    // placeholder para futura API de contexto
  };
};