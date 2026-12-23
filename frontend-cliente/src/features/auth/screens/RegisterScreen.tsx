// src/features/auth/screens/RegisterScreen.tsx
// =====================================================================
// PANTALLA REGISTER — Formulario de registro sin Alert.alert (no funciona en web).
// Sin selector Cliente/Fabril: el backend decide el rol (S-02).
// Navega según rol devuelto (Command Pattern).
// Principio Single Responsibility: SOLO UI de registro + validación básica.
// =====================================================================

import React, { useState } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { useNavegacion, NombrePantalla } from "../../../navegacion/ContextoNavegacion";

// Paleta del wireframe de login FABRIL (mismos tokens visuales).
const PALETA = {
  carbon: "#1D1D1B",
  salviaOscuro: "#465A56",
  pizarra: "#6E807F",
  arena: "#EADDCC",
  inputFondo: "#F5F0EB",
  blanco: "#FFFFFF",
  errorTexto: "#B91C1C",
  errorFondo: "#FEE2E2",
} as const;

// Proveedores sociales (solo UI; el backend aún no tiene OAuth).
const PROVEEDORES_SOCIALES = [
  { id: "google", etiqueta: "Google", icono: "logo-google" as const },
  { id: "microsoft", etiqueta: "Microsoft", icono: "logo-microsoft" as const },
] as const;

const CORTE = 26; // recorte octogonal compacto

export function RegisterScreen() {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [telefono, setTelefono] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const { register } = useAuth();
  const { navegar, reemplazar, parametros } = useNavegacion();

  const handleRegister = async () => {
    setError("");
    setAviso("");
    if (!nombre || !correo || !password || !telefono) {
      setError("Completa nombre, correo, contraseña y teléfono");
      return;
    }
    if (!correo.includes("@")) { setError("Correo inválido"); return; }
    if (password.length < 8) { setError("La contraseña debe tener al menos 8 caracteres"); return; }

    setLoading(true);
    try {
      await register({ nombre, correo, password, telefono });
      // Volver a la ruta solicitada (redirect) o a la portada
      reemplazar((parametros.redirect as NombrePantalla) ?? "inicio");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error de registro");
    } finally {
      setLoading(false);
    }
  };

  const mostrarAvisoProximamente = (mensaje: string) => {
    setError("");
    setAviso(mensaje);
  };

  const estiloFondoWeb =
    Platform.OS === "web"
      ? ({ backgroundImage: `linear-gradient(135deg, ${PALETA.carbon} 0%, ${PALETA.salviaOscuro} 50%, ${PALETA.carbon} 100%)` } as unknown as ViewStyle)
      : undefined;

  const estiloClipWeb =
    Platform.OS === "web"
      ? ({ clipPath: `polygon(${CORTE}px 0%, calc(100% - ${CORTE}px) 0%, 100% ${CORTE}px, 100% calc(100% - ${CORTE}px), calc(100% - ${CORTE}px) 100%, ${CORTE}px 100%, 0% calc(100% - ${CORTE}px), 0% ${CORTE}px)` } as unknown as ViewStyle)
      : undefined;

  const estiloSombraWeb =
    Platform.OS === "web"
      ? ({ filter: "drop-shadow(0px 10px 28px rgba(0,0,0,0.35))" } as unknown as ViewStyle)
      : undefined;

  return (
    <View style={[styles.raiz, estiloFondoWeb]}>
      <StatusBar barStyle="light-content" backgroundColor={PALETA.carbon} />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.tarjeta, estiloClipWeb, estiloSombraWeb]}>
          <Text style={styles.logo}>STEFANIA</Text>
          <Text style={styles.sublogo}>Jabones y velas artesanales</Text>
          <View style={styles.separador} />

          <Text style={styles.titulo}>Crear cuenta</Text>
          <Text style={styles.subtitulo}>Regístrate para comprar</Text>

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

          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Tu nombre"
              placeholderTextColor={PALETA.pizarra}
              autoComplete="name"
            />
          </View>

          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Correo electrónico</Text>
            <TextInput
              style={styles.input}
              value={correo}
              onChangeText={setCorreo}
              placeholder="tu@correo.com"
              placeholderTextColor={PALETA.pizarra}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
          </View>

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
                autoComplete="new-password"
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

          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Teléfono</Text>
            <TextInput
              style={styles.input}
              value={telefono}
              onChangeText={setTelefono}
              placeholder="999 999 999"
              placeholderTextColor={PALETA.pizarra}
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          </View>

          <TouchableOpacity
            style={[styles.botonIngresar, loading && styles.botonDeshabilitado]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.88}
          >
            <Text style={styles.textoBoton}>{loading ? "CREANDO..." : "CREAR CUENTA"}</Text>
          </TouchableOpacity>

          <View style={styles.divisorContenedor}>
            <View style={styles.lineaDivisor} />
            <View style={styles.etiquetaDivisorFondo}>
              <Text style={styles.etiquetaDivisorTexto}>o continúa con</Text>
            </View>
          </View>

          <View style={styles.filaSocial}>
            {PROVEEDORES_SOCIALES.map((proveedor) => (
              <TouchableOpacity
                key={proveedor.id}
                style={styles.botonSocial}
                onPress={() =>
                  mostrarAvisoProximamente(
                    `Registro con ${proveedor.etiqueta} estará disponible próximamente.`
                  )
                }
                activeOpacity={0.8}
              >
                <Ionicons name={proveedor.icono} size={15} color={PALETA.salviaOscuro} />
                <Text style={styles.textoBotonSocial}>{proveedor.etiqueta}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.filaRegistro}>
            <Text style={styles.textoSinCuenta}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navegar("login", { redirect: parametros.redirect })}>
              <Text style={styles.enlaceRegistro}>Inicia sesión</Text>
            </TouchableOpacity>
          </View>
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
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  tarjeta: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: PALETA.blanco,
    paddingHorizontal: 28,
    paddingVertical: 30,
    borderRadius: Platform.OS === "web" ? 0 : 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 10,
  },
  logo: {
    color: PALETA.carbon,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 1.5,
  },
  sublogo: {
    color: PALETA.pizarra,
    fontSize: 11,
    textAlign: "center",
    marginTop: 3,
  },
  separador: {
    width: 70,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: PALETA.carbon,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 18,
  },
  titulo: {
    color: PALETA.carbon,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitulo: {
    color: PALETA.pizarra,
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 16,
  },
  cajaError: {
    backgroundColor: PALETA.errorFondo,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  textoError: {
    color: PALETA.errorTexto,
    fontSize: 11,
    textAlign: "center",
    fontWeight: "600",
  },
  cajaAviso: {
    backgroundColor: PALETA.inputFondo,
    borderColor: PALETA.arena,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  textoAviso: {
    color: PALETA.salviaOscuro,
    fontSize: 11,
    textAlign: "center",
  },
  grupoCampo: {
    marginBottom: 12,
  },
  etiqueta: {
    color: PALETA.carbon,
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 5,
  },
  input: {
    height: 40,
    borderRadius: 10,
    backgroundColor: PALETA.inputFondo,
    borderColor: PALETA.arena,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontSize: 13,
    color: PALETA.carbon,
  },
  contenedorPassword: {
    height: 40,
    borderRadius: 10,
    backgroundColor: PALETA.inputFondo,
    borderColor: PALETA.arena,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    paddingRight: 6,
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
  botonIngresar: {
    height: 44,
    borderRadius: 22,
    backgroundColor: PALETA.carbon,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  textoBoton: {
    color: PALETA.arena,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 1,
  },
  divisorContenedor: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 18,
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
  filaSocial: {
    flexDirection: "row",
    gap: 12,
  },
  botonSocial: {
    flex: 1,
    height: 38,
    borderRadius: 19,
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
  filaRegistro: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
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
});