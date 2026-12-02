// src/pantallas/Login.tsx
// =====================================================================
// PANTALLA LOGIN — Sin Alert.alert (no funciona en web).
// Usa estado 'error' local y navega según rol del usuario.
// =====================================================================

import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "../contexto/ContextoAuth";
import { useNavegacion } from "../navegacion/ContextoNavegacion";
import { estiloBoton } from "../tema/tipografia";
import { colores } from "../tema/colores";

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
    <View style={[styles.contenedor, { backgroundColor: colores.fondo.crema }]}>
      <Text style={[styles.titulo, { color: colores.texto.oscuro }]}>Tienda Jabones</Text>
      <Text style={[styles.subtitulo, { color: colores.texto.atenuado }]}>Inicia sesión para continuar</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.formulario}>
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Correo</Text>
        <TextInput style={styles.input} value={correo} onChangeText={setCorreo} placeholder="tu@correo.com" placeholderTextColor={colores.texto.atenuado} autoCapitalize="none" keyboardType="email-address" />
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Contraseña</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="********" placeholderTextColor={colores.texto.atenuado} secureTextEntry />
        <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handleLogin} disabled={loading}>
          <Text style={[estiloBoton, { color: colores.texto.claro }]}>{loading ? "Entrando..." : "Entrar"}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => navegar("register")}>
        <Text style={[styles.enlace, { color: colores.verde.sabio }]}>¿No tienes cuenta? Regístrate</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  titulo: { fontSize: 28, fontWeight: "700", marginBottom: 8 },
  subtitulo: { fontSize: 14, marginBottom: 32 },
  error: { color: "#D32F2F", marginBottom: 16, fontSize: 14, textAlign: "center" },
  formulario: { width: "100%" },
  label: { fontSize: 14, marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: colores.fondo.blanco, borderColor: colores.borde, borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 8 },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16 },
  enlace: { marginTop: 16, textAlign: "center", fontSize: 14 },
});