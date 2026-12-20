// packages/shared/features/fabril/pos/screens/LoginPOSScreen.tsx
// Login POS — Acceso rápido a caja con turno.
// Basado en wireframe Pos-wireframe-Login.svg (tarjeta octagonal + accesos rápidos).

import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/auth";
import { useNavegacion } from "@/navigation";
import type { ViewStyle } from "react-native";

const PALETA = {
  carbon: '#1D1D1B', salvia: '#465A56', pizarra: '#6E807F',
  arena: '#EADDCC', inputFondo: '#F5F0EB', blanco: '#FFFFFF', rosa: '#8E2430', rosaBg: '#FFEBEE',
};

export const LoginPOSScreen: React.FC = () => {
  const { login } = useAuth();
  const { reemplazar } = useNavegacion();
  const { width } = useWindowDimensions();
  const esMovil = width < 560;

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [recordarme, setRecordarme] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (correoRapido?: string) => {
    const correoFinal = correoRapido ?? correo;
    const passwordFinal = correoRapido ? 'Fabril2026!Segura' : password;
    setError('');
    if (!correoFinal || !passwordFinal) {
      setError('Ingrese correo y contraseña');
      return;
    }
    setLoading(true);
    try {
      await login(correoFinal, passwordFinal);
      reemplazar('pos');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  };

  // clip-path octagonal (web)
  const corte = esMovil ? 28 : 55;
  const clipPath = Platform.OS === 'web'
    ? ({ clipPath: `polygon(${corte}px 0%, calc(100% - ${corte}px) 0%, 100% ${corte}px, 100% calc(100% - ${corte}px), calc(100% - ${corte}px) 100%, ${corte}px 100%, 0% calc(100% - ${corte}px), 0% ${corte}px)` } as unknown as ViewStyle)
    : undefined;
  const fondoGradiente = Platform.OS === 'web'
    ? ({ backgroundImage: 'radial-gradient(circle at 75% 20%, #465A56 0%, #27312E 45%, #181A18 100%)' } as unknown as ViewStyle)
    : { backgroundColor: PALETA.carbon };

  return (
    <View style={[styles.raiz, fondoGradiente]}>
      <View style={styles.contenedor}>
        <View style={[styles.tarjeta, clipPath]}>
          <View style={styles.lineaAcento} />
          <Text style={styles.marca}>KORA POS</Text>
          <Text style={styles.submarca}>Cafetería de Especialidad & Tienda Botánica</Text>

          <Text style={styles.titulo}>Iniciar Sesión</Text>
          <Text style={styles.subtitulo}>Acceso al punto de venta</Text>

          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>Correo o Usuario</Text>
          <TextInput
            style={styles.input}
            value={correo}
            onChangeText={setCorreo}
            placeholder="cajero@korapos.com"
            placeholderTextColor={PALETA.pizarra}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.inputPasswordWrapper}>
            <TextInput
              style={styles.inputPassword}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={PALETA.pizarra}
              secureTextEntry={!mostrarPassword}
            />
            <TouchableOpacity onPress={() => setMostrarPassword(!mostrarPassword)} style={styles.ojo} activeOpacity={0.7}>
              <Ionicons name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={PALETA.pizarra} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.checkboxRow} onPress={() => setRecordarme(!recordarme)} activeOpacity={0.8}>
            <View style={[styles.checkbox, recordarme && styles.checkboxActivo]}>
              {recordarme && <Ionicons name="checkmark" size={10} color={PALETA.arena} />}
            </View>
            <Text style={styles.checkboxText}>Recordar sesión en caja</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.botonPrimario} onPress={() => handleLogin()} disabled={loading} activeOpacity={0.88}>
            <Text style={styles.botonPrimarioTexto}>{loading ? 'Ingresando...' : 'Iniciar Sesión'}</Text>
          </TouchableOpacity>

          <View style={styles.separador}>
            <View style={styles.lineaSeparador} />
            <Text style={styles.textoSeparador}>ACCESO RÁPIDO</Text>
            <View style={styles.lineaSeparador} />
          </View>

          <View style={styles.accesosRapidOS}>
            <TouchableOpacity style={styles.botonAcceso} onPress={() => handleLogin('cajero@korapos.com')} disabled={loading} activeOpacity={0.8}>
              <Ionicons name="cash-outline" size={16} color={PALETA.carbon} />
              <Text style={styles.textoAcceso}>Entrar Cajero</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.botonAcceso} onPress={() => handleLogin('fabril@tiendasoap.com')} disabled={loading} activeOpacity={0.8}>
              <Ionicons name="shield-outline" size={16} color={PALETA.carbon} />
              <Text style={styles.textoAcceso}>Entrar Admin</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  raiz: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: PALETA.carbon },
  contenedor: { width: '100%', maxWidth: 440 },
  tarjeta: { backgroundColor: PALETA.blanco, padding: 32, borderRadius: 16 },
  lineaAcento: { width: 48, height: 3, backgroundColor: PALETA.carbon, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  marca: { fontSize: 24, fontWeight: '700', color: PALETA.carbon, textAlign: 'center' },
  submarca: { fontSize: 11, color: PALETA.pizarra, textAlign: 'center', marginTop: 4, marginBottom: 24 },
  titulo: { fontSize: 18, fontWeight: '700', color: PALETA.carbon, textAlign: 'center' },
  subtitulo: { fontSize: 11, color: PALETA.pizarra, textAlign: 'center', marginTop: 2, marginBottom: 20 },
  errorBanner: { backgroundColor: PALETA.rosaBg, borderRadius: 8, padding: 10, marginBottom: 12 },
  errorText: { color: PALETA.rosa, fontSize: 12, textAlign: 'center' },
  label: { fontSize: 12, fontWeight: '600', color: PALETA.salvia, marginBottom: 6 },
  input: { height: 44, backgroundColor: PALETA.inputFondo, borderWidth: 1, borderColor: PALETA.arena, borderRadius: 10, paddingHorizontal: 14, fontSize: 14, color: PALETA.carbon, marginBottom: 16 },
  inputPasswordWrapper: { position: 'relative', marginBottom: 16 },
  inputPassword: { height: 44, backgroundColor: PALETA.inputFondo, borderWidth: 1, borderColor: PALETA.arena, borderRadius: 10, paddingHorizontal: 14, paddingRight: 44, fontSize: 14, color: PALETA.carbon },
  ojo: { position: 'absolute', right: 12, top: 12 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  checkbox: { width: 16, height: 16, borderRadius: 4, borderWidth: 1, borderColor: PALETA.arena, alignItems: 'center', justifyContent: 'center' },
  checkboxActivo: { backgroundColor: PALETA.carbon, borderColor: PALETA.carbon },
  checkboxText: { fontSize: 12, color: PALETA.salvia },
  botonPrimario: { height: 48, backgroundColor: PALETA.carbon, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  botonPrimarioTexto: { color: PALETA.arena, fontSize: 14, fontWeight: '700' },
  separador: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 20 },
  lineaSeparador: { flex: 1, height: 1, backgroundColor: PALETA.arena },
  textoSeparador: { fontSize: 10, color: PALETA.pizarra, fontWeight: '600' },
  accesosRapidOS: { flexDirection: 'row', gap: 10 },
  botonAcceso: { flex: 1, height: 40, borderWidth: 1, borderColor: PALETA.arena, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  textoAcceso: { fontSize: 12, color: PALETA.carbon, fontWeight: '500' },
});
