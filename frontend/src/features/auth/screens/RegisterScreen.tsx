// src/features/auth/screens/RegisterScreen.tsx
// =====================================================================
// PANTALLA REGISTER — Formulario de registro sin Alert.alert (no funciona en web).
// Sin selector Cliente/Fabril: el backend decide el rol (S-02).
// Navega según rol devuelto (Command Pattern).
// Principio Single Responsibility: SOLO UI de registro + validación básica.
// =====================================================================

import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import { useNavegacion } from "../../../navegacion/ContextoNavegacion";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";

export function RegisterScreen() {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [telefono, setTelefono] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const { navegar, reemplazar } = useNavegacion();

  const handleRegister = async () => {
    setError("");
    if (!nombre || !correo || !password) { setError("Completa nombre, correo y contraseña"); return; }
    if (!correo.includes("@")) { setError("Correo inválido"); return; }
    if (password.length < 6) { setError("La contraseña debe tener al menos 6 caracteres"); return; }

    setLoading(true);
    try {
      const usuario = await register({ nombre, correo, password, telefono });
      // Navegar según rol: fabril → dashboard, cliente → catálogo
      reemplazar(usuario.tipo === "fabril" ? "dashboard" : "catalogo");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error de registro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenVariants.form backgroundColor="crema" statusBarStyle="dark-content">
      <View style={styles.contenedor}>
        <Text style={styles.titulo}>Crear cuenta</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.formulario}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput style={styles.input} value={nombre} onChangeText={setNombre} autoComplete="name" />
          <Text style={styles.label}>Correo</Text>
          <TextInput style={styles.input} value={correo} onChangeText={setCorreo} keyboardType="email-address" autoComplete="email" />
          <Text style={styles.label}>Contraseña</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
          <Text style={styles.label}>Teléfono (opcional)</Text>
          <TextInput style={styles.input} value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" autoComplete="tel" />
          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handleRegister} disabled={loading}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>{loading ? "Creando..." : "Registrarse"}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => navegar("login")}>
          <Text style={styles.enlace}>¿Ya tienes cuenta? Inicia sesión</Text>
        </TouchableOpacity>
      </View>
    </ScreenVariants.form>
  );
}

const styles = StyleSheet.create({
  contenedor: { width: "100%", alignItems: "center" },
  titulo: { fontSize: 28, fontWeight: "700", marginBottom: 8, color: "#1A1A1A", textAlign: "center" },
  error: { color: "#D32F2F", marginBottom: 16, fontSize: 14, textAlign: "center", width: "100%" },
  formulario: { width: "100%" },
  label: { fontSize: 14, marginBottom: 4, marginTop: 12, color: "#1A1A1A" },
  input: { backgroundColor: "#FFFFFF", borderColor: "#E0E0E0", borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 8 },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16 },
  enlace: { marginTop: 16, textAlign: "center", fontSize: 14, color: "#6B8E5A" },
});