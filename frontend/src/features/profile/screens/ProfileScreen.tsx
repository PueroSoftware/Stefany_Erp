// src/features/profile/screens/ProfileScreen.tsx
// =====================================================================
// PANTALLA PERFIL — Visualización y edición de datos del usuario autenticado.
// Usa ScreenVariants.content + obtenerPerfil/actualizarPerfil API.
// Principio Single Responsibility: SOLO UI perfil + bindings a auth context.
// Delega auth a useAuth (estado usuario), HTTP a profile.api.ts.
// =====================================================================

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { useAuth } from "../../../features/auth";
import { estiloBoton } from "../../../tema/tipografia";
import { colores } from "../../../tema/colores";
import { Screen, ScreenVariants } from "../../../shared/layout";
import { obtenerPerfil, actualizarPerfil, type PerfilEditable } from "../api/profile.api";

export function ProfileScreen() {
  const { usuario: authUsuario, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ciudad, setCiudad] = useState("");

  // Cargar perfil inicial (si auth no tiene datos completos, fetchMe los trae)
  useEffect(() => {
    const cargar = async () => {
      if (authUsuario?.nombre) {
        // Datos ya vienen del login/checkSession
        setNombre(authUsuario.nombre);
        setApellido(authUsuario.apellido ?? "");
        setTelefono(authUsuario.telefono ?? "");
        setDireccion(authUsuario.direccion ?? "");
        setCiudad(authUsuario.ciudad ?? "");
        setLoading(false);
      } else {
        // Fallback: fetch directo
        try {
          const data = await obtenerPerfil();
          setNombre(data.nombre);
          setApellido(data.apellido ?? "");
          setTelefono(data.telefono ?? "");
          setDireccion(data.direccion ?? "");
          setCiudad(data.ciudad ?? "");
        } catch {
          setError("No se pudo cargar el perfil");
        } finally {
          setLoading(false);
        }
      }
    };
    cargar();
  }, [authUsuario]);

  const guardar = async () => {
    setError("");
    setSaving(true);
    try {
      const payload: PerfilEditable = {
        nombre,
        apellido,
        telefono,
        direccion,
        ciudad,
      };
      await actualizarPerfil(payload);
      Alert.alert("Guardado", "Tus datos se actualizaron correctamente");
    } catch (e: any) {
      setError(e.response?.data?.detail || e.message || "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Cerrar sesión", "¿Estás seguro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sí, salir", onPress: logout, style: "destructive" },
    ]);
  };

  if (loading) {
    return <ActivityIndicator size="large" color={colores.verde.sabio} style={styles.centrado} />;
  }

  return (
    <ScreenVariants.content backgroundColor="crema">
      <View style={styles.contenedor}>
        <Text style={styles.titulo}>Mi perfil</Text>
        {error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.formulario}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput style={styles.input} value={nombre} onChangeText={setNombre} placeholder="Nombre" autoComplete="name" />

          <Text style={styles.label}>Apellido</Text>
          <TextInput style={styles.input} value={apellido} onChangeText={setApellido} placeholder="Apellido" autoComplete="family-name" />

          <Text style={styles.label}>Teléfono</Text>
          <TextInput style={styles.input} value={telefono} onChangeText={setTelefono} placeholder="Teléfono" keyboardType="phone-pad" autoComplete="tel" />

          <Text style={styles.label}>Dirección</Text>
          <TextInput style={styles.input} value={direccion} onChangeText={setDireccion} placeholder="Dirección" autoComplete="street-address" />

          <Text style={styles.label}>Ciudad</Text>
          <TextInput style={styles.input} value={ciudad} onChangeText={setCiudad} placeholder="Ciudad" autoComplete="address-line2" />

          <TouchableOpacity style={[styles.boton, { backgroundColor: colores.verde.sabio }]} onPress={guardar} disabled={saving}>
            <Text style={[estiloBoton, { color: colores.texto.claro }]}>{saving ? "Guardando..." : "Guardar cambios"}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.botonLogout}>
          <Text style={{ color: "#D32F2F" }}>Cerrar sesión</Text>
        </TouchableOpacity>
      </View>
    </ScreenVariants.content>
  );
}

const styles = StyleSheet.create({
  centrado: { flex: 1, justifyContent: "center", alignItems: "center" },
  contenedor: { width: "100%", paddingHorizontal: 24 },
  titulo: { fontSize: 24, fontWeight: "700", color: "#1A1A1A", marginBottom: 24, textAlign: "center" },
  error: { color: "#D32F2F", marginBottom: 16, fontSize: 14, textAlign: "center" },
  formulario: { width: "100%" },
  label: { fontSize: 14, fontWeight: "600", color: "#1A1A1A", marginBottom: 4, marginTop: 16 },
  input: { backgroundColor: "#FFFFFF", borderColor: "#E0E0E0", borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 14 },
  boton: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 24 },
  botonLogout: { padding: 14, borderRadius: 10, alignItems: "center", marginTop: 16, borderWidth: 1, borderColor: "#D32F2F" },
});