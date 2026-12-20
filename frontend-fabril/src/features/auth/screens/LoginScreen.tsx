// src/features/auth/screens/LoginScreen.tsx
// =====================================================================
// PANTALLA LOGIN POS FABRIL — Implementación del wireframe Pos-wireframe-Login.svg
// Responsabilidad única (SRP): Renderizar la UI de inicio de sesión,
// validar campos básicos en cliente y delegar autenticación a useAuth()
// y navegación a useNavegacion().
// =====================================================================

import React, { useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useNavegacion } from "@stefany/shared";

// Clave de almacenamiento local para recordar únicamente el correo (nunca la contraseña).
const CLAVE_RECORDAR_CORREO = "fabril_recordar_correo";

// Paleta exacta extraída de Pos-wireframe-Login.svg para mantener fidelidad visual.
const PALETA = {
  carbon: "#1D1D1B",       // Texto principal, botón primario, extremos del degradado
  salviaOscuro: "#465A56", // Centro del degradado, enlaces secundarios, badges
  pizarra: "#6E807F",      // Subtítulos, iconos de ojo, metadatos laterales
  arena: "#EADDCC",        // Bordes, texto sobre fondos oscuros, acentos claros
  inputFondo: "#F5F0EB",   // Superficie cálida de campos de texto
  blanco: "#FFFFFF",       // Superficie de la tarjeta octagonal
  errorTexto: "#B91C1C",   // Rojo accesible para mensajes de validación
  errorFondo: "#FEE2E2",   // Fondo suave de alerta de error
  infoTexto: "#465A56",    // Texto informativo para funciones próximas
  infoFondo: "#F5F0EB",    // Fondo suave para avisos informativos
} as const;

// Lista de beneficios mostrados en el panel izquierdo (evita duplicar JSX).
const CARACTERISTICAS_POS = [
  "Ventas por aroma y presentación",
  "Control de stock en tiempo real",
  "Reportes y estadísticas",
  "Gestión de pedidos y envíos",
] as const;

// Proveedores sociales definidos en el wireframe.
const PROVEEDORES_SOCIALES = [
  { id: "google", etiqueta: "Google", icono: "logo-google" as const },
  { id: "windows", etiqueta: "Windows", icono: "logo-windows" as const },
] as const;

export function LoginScreen() {
  // Estados controlados del formulario; se actualizan en cada pulsación de tecla.
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [recordarme, setRecordarme] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  // Hooks de contexto global: auth para sesión JWT y navegación para cambiar pantalla.
  const { login } = useAuth();
  const { navegar, reemplazar } = useNavegacion();

  // Hook de dimensiones para adaptar columnas y tamaño del octógono al ancho de pantalla.
  const { width } = useWindowDimensions();
  const esEscritorio = width >= 1024;
  const esMovilPequeno = width < 560;

  // Se ejecuta una vez al montar la pantalla para precargar el correo si el usuario activó "Recordarme".
  useEffect(() => {
    let activo = true;
    const cargarCorreoGuardado = async () => {
      try {
        const correoGuardado = await AsyncStorage.getItem(CLAVE_RECORDAR_CORREO);
        if (activo && correoGuardado) {
          setCorreo(correoGuardado);
          setRecordarme(true);
        }
      } catch {
        // Silencioso: si el almacenamiento local falla, el usuario simplemente escribe su correo.
      }
    };
    cargarCorreoGuardado();
    return () => {
      activo = false;
    };
  }, []);

  // Se ejecuta al pulsar "INGRESAR" o presionar Enter en el campo contraseña.
  // Valida en cliente para feedback inmediato antes de enviar la petición HTTP a Django.
  const handleLogin = async () => {
    setError("");
    setAviso("");

    const correoLimpio = correo.trim();
    if (!correoLimpio || !password) {
      setError("Completa todos los campos");
      return;
    }
    if (!correoLimpio.includes("@")) {
      setError("Ingresa un correo electrónico válido");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    setLoading(true);
    try {
      // Delega la llamada POST /api/auth/login/ al contexto AuthContext.
      const usuario = await login(correoLimpio, password);

      // Persiste únicamente el correo (nunca la contraseña) según la preferencia del checkbox.
      if (recordarme) {
        await AsyncStorage.setItem(CLAVE_RECORDAR_CORREO, correoLimpio);
      } else {
        await AsyncStorage.removeItem(CLAVE_RECORDAR_CORREO);
      }

      // Redirige según el rol devuelto y validado por el backend Django.
      reemplazar(usuario.tipo === "fabril" ? "dashboard" : "catalogo");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Credenciales inválidas o error de conexión");
    } finally {
      setLoading(false);
    }
  };

  // Se ejecuta cuando el usuario pulsa opciones aún no implementadas en el backend (OAuth / Reset).
  const mostrarAvisoProximamente = (mensaje: string) => {
    setError("");
    setAviso(mensaje);
  };

  // Estilos exclusivos de web para replicar el degradado del SVG y el recorte octagonal (clip-path).
  const estiloFondoWeb =
    Platform.OS === "web"
      ? ({
        backgroundImage: `linear-gradient(135deg, ${PALETA.carbon} 0%, ${PALETA.salviaOscuro} 50%, ${PALETA.carbon} 100%)`,
      } as unknown as ViewStyle)
      : undefined;

  const corteOctogono = esMovilPequeno ? 28 : 55;
  const estiloSombraOctogonoWeb =
    Platform.OS === "web"
      ? ({
        filter: "drop-shadow(0px 8px 24px rgba(0, 0, 0, 0.28))",
      } as unknown as ViewStyle)
      : undefined;

  const estiloClipOctogonoWeb =
    Platform.OS === "web"
      ? ({
        clipPath: `polygon(${corteOctogono}px 0%, calc(100% - ${corteOctogono}px) 0%, 100% ${corteOctogono}px, 100% calc(100% - ${corteOctogono}px), calc(100% - ${corteOctogono}px) 100%, ${corteOctogono}px 100%, 0% calc(100% - ${corteOctogono}px), 0% ${corteOctogono}px)`,
      } as unknown as ViewStyle)
      : undefined;

  return (
    <View style={[styles.raiz, estiloFondoWeb]}>
      <StatusBar barStyle="light-content" backgroundColor={PALETA.carbon} />

      {/* Círculos decorativos translúcidos del wireframe; pointerEvents="none" evita bloquear clics */}
      <View pointerEvents="none" style={styles.capaDecorativa}>
        <View style={[styles.circuloDecorativo, styles.circuloSuperiorIzquierdo]} />
        <View style={[styles.circuloDecorativo, styles.circuloInferiorDerecho]} />
        <View style={[styles.circuloDecorativo, styles.circuloSuperiorCentro]} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContenido}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.rejillaPrincipal, !esEscritorio && styles.rejillaApilada]}>
          {/* ── COLUMNA IZQUIERDA: Marca y características del POS (visible en escritorio) ── */}
          {esEscritorio && (
            <View style={styles.columnaIzquierda}>
              <Text style={styles.marcaLateral}>FABRIL</Text>
              <View style={styles.lineaAcentoLateral} />
              <Text style={styles.subtituloLateral}>
                Sistema POS para jabones{"\n"}artesanales
              </Text>

              <View style={styles.listaCaracteristicas}>
                {CARACTERISTICAS_POS.map((texto) => (
                  <View key={texto} style={styles.itemCaracteristica}>
                    <View style={styles.circuloCheck}>
                      <Ionicons name="checkmark" size={11} color={PALETA.arena} />
                    </View>
                    <Text style={styles.textoCaracteristica}>{texto}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ── COLUMNA CENTRAL: Tarjeta Octagonal de Login ── */}
          <View style={[styles.envolturaSombraOctogono, estiloSombraOctogonoWeb]}>
            <View
              style={[
                styles.tarjetaOctogono,
                esMovilPequeno && styles.tarjetaOctogonoCompacta,
                estiloClipOctogonoWeb,
              ]}
            >
              {/* Encabezado de marca dentro de la tarjeta */}
              <Text style={styles.logoTarjeta}>FABRIL</Text>
              <Text style={styles.sublogoTarjeta}>Sistema de Punto de Venta</Text>
              <View style={styles.separadorTarjeta} />

              {/* Título del formulario */}
              <Text style={styles.tituloFormulario}>Iniciar Sesión</Text>
              <Text style={styles.subtituloFormulario}>
                Ingresa tus credenciales para continuar
              </Text>

              {/* Mensajes de error o avisos informativos */}
              {!!error && (
                <View style={styles.cajaError}>
                  <Text style={styles.textoError}>{error}</Text>
                </View>
              )}
              {!!aviso && (
                <View style={styles.cajaAviso}>
                  <Text style={styles.textoAviso}>{aviso}</Text>
                </View>
              )}

              {/* Campo: Correo electrónico */}
              <View style={styles.grupoCampo}>
                <Text style={styles.etiqueta}>Correo electrónico</Text>
                <TextInput
                  style={styles.input}
                  value={correo}
                  onChangeText={setCorreo}
                  placeholder="operador@fabril.com"
                  placeholderTextColor={PALETA.pizarra}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  returnKeyType="next"
                />
              </View>

              {/* Campo: Contraseña con botón de mostrar/ocultar */}
              <View style={styles.grupoCampo}>
                <Text style={styles.etiqueta}>Contraseña</Text>
                <View style={styles.contenedorPassword}>
                  <TextInput
                    style={styles.inputPassword}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    placeholderTextColor={PALETA.pizarra}
                    secureTextEntry={!mostrarPassword}
                    autoComplete="password"
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <TouchableOpacity
                    style={styles.botonOjo}
                    onPress={() => setMostrarPassword((prev) => !prev)}
                    accessibilityLabel={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    <Ionicons
                      name={mostrarPassword ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color={PALETA.pizarra}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Fila auxiliar: Recordarme + Olvidé mi contraseña */}
              <View style={styles.filaOpciones}>
                <TouchableOpacity
                  style={styles.botonCheckbox}
                  onPress={() => setRecordarme((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.cajaCheckbox, recordarme && styles.cajaCheckboxActiva]}>
                    {recordarme && <Ionicons name="checkmark" size={11} color={PALETA.arena} />}
                  </View>
                  <Text style={styles.textoRecordarme}>Recordarme</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    mostrarAvisoProximamente(
                      "Para restablecer tu contraseña, contacta al administrador de FABRIL."
                    )
                  }
                >
                  <Text style={styles.enlaceOlvide}>Olvidé mi contraseña</Text>
                </TouchableOpacity>
              </View>

              {/* Botón primario INGRESAR */}
              <TouchableOpacity
                style={[styles.botonIngresar, loading && styles.botonDeshabilitado]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.88}
              >
                <Text style={styles.textoBotonIngresar}>
                  {loading ? "INGRESANDO..." : "INGRESAR"}
                </Text>
              </TouchableOpacity>

              {/* Separador "o continúa con" */}
              <View style={styles.divisorContenedor}>
                <View style={styles.lineaDivisor} />
                <View style={styles.etiquetaDivisorFondo}>
                  <Text style={styles.etiquetaDivisorTexto}>o continúa con</Text>
                </View>
              </View>

              {/* Botones sociales */}
              <View style={styles.filaSocial}>
                {PROVEEDORES_SOCIALES.map((proveedor) => (
                  <TouchableOpacity
                    key={proveedor.id}
                    style={styles.botonSocial}
                    onPress={() =>
                      mostrarAvisoProximamente(
                        `Acceso con ${proveedor.etiqueta} estará disponible próximamente.`
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <Ionicons name={proveedor.icono} size={15} color={PALETA.salviaOscuro} />
                    <Text style={styles.textoBotonSocial}>{proveedor.etiqueta}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Enlace a pantalla de registro */}
              <View style={styles.filaRegistro}>
                <Text style={styles.textoSinCuenta}>¿No tienes cuenta? </Text>
                <TouchableOpacity onPress={() => navegar("register")}>
                  <Text style={styles.enlaceRegistro}>Regístrate</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* ── COLUMNA DERECHA: Metadatos de versión (visible en escritorio) ── */}
          {esEscritorio && (
            <View style={styles.columnaDerecha}>
              <Text style={styles.metaTexto}>Versión 1.0</Text>
              <Text style={styles.metaTexto}>2026 FABRIL</Text>
              <Text style={styles.metaDominio}>pucusoft.pages.dev</Text>
            </View>
          )}
        </View>

        {/* Pie de página global */}
        <View style={styles.footer}>
          <Text style={styles.textoFooter}>
            2026 FABRIL — Jose Puero · pucusoft.pages.dev
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: {
    flex: 1,
    backgroundColor: PALETA.carbon,
    position: "relative",
    overflow: "hidden",
  },
  capaDecorativa: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
  },
  circuloDecorativo: {
    position: "absolute",
    borderRadius: 999,
  },
  circuloSuperiorIzquierdo: {
    width: 440,
    height: 440,
    top: -100,
    left: -140,
    backgroundColor: "rgba(110, 128, 127, 0.06)",
  },
  circuloInferiorDerecho: {
    width: 560,
    height: 560,
    bottom: -160,
    right: -160,
    backgroundColor: "rgba(234, 221, 204, 0.03)",
  },
  circuloSuperiorCentro: {
    width: 240,
    height: 240,
    top: -80,
    alignSelf: "center",
    backgroundColor: "rgba(234, 221, 204, 0.02)",
  },
  scrollContenido: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 20,
  },
  rejillaPrincipal: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: 1200,
    width: "100%",
    alignSelf: "center",
    gap: 48,
  },
  rejillaApilada: {
    flexDirection: "column",
    gap: 24,
  },

  // Columna izquierda
  columnaIzquierda: {
    width: 240,
    justifyContent: "center",
  },
  marcaLateral: {
    color: PALETA.arena,
    fontSize: 36,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  lineaAcentoLateral: {
    width: 60,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: PALETA.arena,
    marginTop: 14,
    marginBottom: 18,
  },
  subtituloLateral: {
    color: PALETA.pizarra,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 32,
  },
  listaCaracteristicas: {
    gap: 14,
  },
  itemCaracteristica: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  circuloCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: PALETA.salviaOscuro,
    alignItems: "center",
    justifyContent: "center",
  },
  textoCaracteristica: {
    color: PALETA.pizarra,
    fontSize: 12,
    flexShrink: 1,
  },

  // Tarjeta octagonal central
  envolturaSombraOctogono: {
    width: "100%",
    maxWidth: 500,
    alignItems: "center",
  },
  tarjetaOctogono: {
    width: "100%",
    backgroundColor: PALETA.blanco,
    paddingHorizontal: 50,
    paddingVertical: 42,
    borderRadius: Platform.OS === "web" ? 0 : 28,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  tarjetaOctogonoCompacta: {
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  logoTarjeta: {
    color: PALETA.carbon,
    fontSize: 26,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 1.5,
  },
  sublogoTarjeta: {
    color: PALETA.pizarra,
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  separadorTarjeta: {
    width: 100,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: PALETA.carbon,
    alignSelf: "center",
    marginTop: 16,
    marginBottom: 24,
  },
  tituloFormulario: {
    color: PALETA.carbon,
    fontSize: 19,
    fontWeight: "700",
    textAlign: "center",
  },
  subtituloFormulario: {
    color: PALETA.pizarra,
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 22,
  },

  // Alertas
  cajaError: {
    backgroundColor: PALETA.errorFondo,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  textoError: {
    color: PALETA.errorTexto,
    fontSize: 12,
    textAlign: "center",
    fontWeight: "600",
  },
  cajaAviso: {
    backgroundColor: PALETA.infoFondo,
    borderColor: PALETA.arena,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  textoAviso: {
    color: PALETA.infoTexto,
    fontSize: 12,
    textAlign: "center",
  },

  // Campos de formulario
  grupoCampo: {
    marginBottom: 16,
  },
  etiqueta: {
    color: PALETA.carbon,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    height: 44,
    borderRadius: 10,
    backgroundColor: PALETA.inputFondo,
    borderColor: PALETA.arena,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    fontSize: 13,
    color: PALETA.carbon,
  },
  contenedorPassword: {
    height: 44,
    borderRadius: 10,
    backgroundColor: PALETA.inputFondo,
    borderColor: PALETA.arena,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 8,
  },
  inputPassword: {
    flex: 1,
    height: "100%",
    fontSize: 13,
    color: PALETA.carbon,
  },
  botonOjo: {
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
  },

  // Recordarme y Olvidé contraseña
  filaOpciones: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    marginBottom: 22,
  },
  botonCheckbox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cajaCheckbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: PALETA.arena,
    backgroundColor: PALETA.inputFondo,
    alignItems: "center",
    justifyContent: "center",
  },
  cajaCheckboxActiva: {
    backgroundColor: PALETA.carbon,
    borderColor: PALETA.carbon,
  },
  textoRecordarme: {
    color: PALETA.salviaOscuro,
    fontSize: 12,
  },
  enlaceOlvide: {
    color: PALETA.salviaOscuro,
    fontSize: 12,
    fontWeight: "700",
  },

  // Botón primario
  botonIngresar: {
    height: 48,
    borderRadius: 24,
    backgroundColor: PALETA.carbon,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  textoBotonIngresar: {
    color: PALETA.arena,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 1,
  },

  // Divisor "o continúa con"
  divisorContenedor: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
    height: 18,
  },
  lineaDivisor: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: PALETA.arena,
  },
  etiquetaDivisorFondo: {
    backgroundColor: PALETA.blanco,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  etiquetaDivisorTexto: {
    color: PALETA.pizarra,
    fontSize: 11,
  },

  // Botones sociales
  filaSocial: {
    flexDirection: "row",
    gap: 16,
  },
  botonSocial: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALETA.blanco,
    borderColor: PALETA.arena,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  textoBotonSocial: {
    color: PALETA.salviaOscuro,
    fontSize: 12,
    fontWeight: "600",
  },

  // Registro
  filaRegistro: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
  textoSinCuenta: {
    color: PALETA.pizarra,
    fontSize: 12,
  },
  enlaceRegistro: {
    color: PALETA.carbon,
    fontSize: 12,
    fontWeight: "700",
  },

  // Columna derecha
  columnaDerecha: {
    width: 180,
    justifyContent: "center",
    gap: 6,
  },
  metaTexto: {
    color: PALETA.pizarra,
    fontSize: 11,
  },
  metaDominio: {
    color: PALETA.salviaOscuro,
    fontSize: 10,
    marginTop: 6,
  },

  // Footer
  footer: {
    alignItems: "center",
    paddingTop: 18,
  },
  textoFooter: {
    color: PALETA.salviaOscuro,
    fontSize: 11,
    textAlign: "center",
  },
});