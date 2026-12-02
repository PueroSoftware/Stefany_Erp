// src/pantallas/Register.tsx
// =====================================================================
// PANTALLA REGISTER — Sin Alert.alert (no funciona en web).
// Sin selector Cliente/Fabril: el backend decide el rol (S-02).
// Navega según rol devuelto.
// =====================================================================

import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { useAuth } from "../contexto/ContextoAuth";
import { useNavegacion } from "../navegacion/ContextoNavegacion";
import { estiloBoton } from "../tema/tipografia";
import { colores } from "../tema/colores";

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
    <View style={[styles.contenedor, { backgroundColor: colores.fondo.crema }]}>
      <Text style={[styles.titulo, { color: colores.texto.oscuro }]}>Crear cuenta</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.formulario}>
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Nombre</Text>
        <TextInput style={styles.input} value={nombre} onChangeText={setNombre} />
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Correo</Text>
        <TextInput style={styles.input} value={correo} onChangeText={setCorreo} keyboardType="email-address" />
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Contraseña</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry />
        <Text style={[styles.label, { color: colores.texto.oscuro }]}>Teléfono (opcional)</Text>
        <TextInput style={styles.input} value={telefono} onChangeText={setTelefono} />
        <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={handleRegister} disabled={loading}>
          <Text style={[estiloBoton, { color: colores.texto.claro }]}>{loading ? "Creando..." : "Registrarse"}</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => navegar("login")}>
        <Text style={[styles.enlace, { color: colores.verde.sabio }]}>¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  titulo: { fontSize: 28, fontWeight: "700", marginBottom: 8 },
  error: { color: "#D32F2F", marginBottom: 16, fontSize: 14, textAlign: "center" },
  formulario: { width: "100%" },
  label: { fontSize: 14, marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: colores.fondo.blanco, borderColor: colores.borde, borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 8 },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16 },
  enlace: { marginTop: 16, textAlign: "center", fontSize: 14 },
});