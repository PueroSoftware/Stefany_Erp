// src/features/auth/screens/LoginScreen.tsx
// =====================================================================
// PANTALLA LOGIN — Formulario de acceso sin Alert.alert (no funciona en web).
// Usa estado 'error' local y navega según rol del usuario (Command Pattern).
// Principio Single Responsibility: SOLO UI de login + validación básica.
// Delega auth a useAuth(), navegación a useNavegacion().
// =====================================================================

import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";

export function LoginScreen() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const { navegar, reemplazar } = useNavegacion();

  const handleLogin = async () => {
    setError("");
    if (!correo || !password) { setError("Completa todos los campos"); return; }
    if (!correo.includes("@")) { setError("Correo inválido"); return; }
    if (password.length < 6) { setError("La contraseña debe tener al menos 6 caracteres"); return; }

    setLoading(true);
    try {
      const usuario = await login(correo, password);
      // Navegar según rol: fabril → dashboard, cliente → catálogo
      reemplazar(usuario.tipo === "fabril" ? "dashboard" : "catalogo");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error de login");
    } finally {
      setLoading(false);
    }
  };

  return (
    // ScreenVariants.form = maxWidth 520 centrado (óptimo para formularios)
    <ScreenVariants.form backgroundColor="crema" statusBarStyle="dark-content">
      <View style={styles.contenedor}>
        <Text style={styles.titulo}>Tienda Jabones</Text>
        <Text style={styles.subtitulo}>Inicia sesión para continuar</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.formulario}>
          <Text style={styles.label}>Correo</Text>
          <TextInput
            style={styles.input}
            value={correo}
            onChangeText={setCorreo}
            placeholder="tu@correo.com"
            placeholderTextColor={colores.texto.atenuado}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="********"
            placeholderTextColor={colores.texto.atenuado}
            secureTextEntry
            autoComplete="password"
          />
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handleLogin} disabled={loading}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>{loading ? "Entrando..." : "Entrar"}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => navegar("register")}>
          <Text style={styles.enlace}>¿No tienes cuenta? Regístrate</Text>
        </TouchableOpacity>
      </View>
    </ScreenVariants.form>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", alignItems: "center" },
  titulo: { fontSize: 28, fontWeight: "700", marginBottom: 8, color: "#1A1A1A", textAlign: "center" },
  subtitulo: { fontSize: 14, marginBottom: 32, color: "#555555", textAlign: "center" },
  error: { color: "#D32F2F", marginBottom: 16, fontSize: 14, textAlign: "center", width: "100%" },
  formulario: { width: "100%" },
  label: { fontSize: 14, marginBottom: 4, marginTop: 12, color: "#1A1A1A" },
  input: { backgroundColor: "#FFFFFF", borderColor: "#E0E0E0", borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 8 },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16 },
  enlace: { marginTop: 16, textAlign: "center", fontSize: 14, color: "#6B8E5A" },
});