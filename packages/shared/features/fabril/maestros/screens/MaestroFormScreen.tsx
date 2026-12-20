// packages/shared/features/fabril/maestros/screens/MaestroFormScreen.tsx
// Pantalla FORM genérica para CREAR/EDITAR cualquier Maestro.
// Single Responsibility: UI de formulario + validación + submit + navegación.
// Recibe config + params (item, modo) por navegación.

import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Keyboard } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "../components/styles";
import { FormField, SwitchField } from "../components/FormField";
import { crearMaestro, actualizarMaestro, obtenerMaestro } from "../api/maestros.api";
import { MaestroConfig, CualquierMaestro } from "../types";

type ModoForm = 'crear' | 'editar';

interface MaestroFormScreenProps {
  config: MaestroConfig;
  routeParams?: {
    item?: CualquierMaestro;
    modo?: ModoForm;
  };
}

export const MaestroFormScreen: React.FC<MaestroFormScreenProps> = ({ config, routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const item = rawParams.item as CualquierMaestro | undefined;
  const modo = (rawParams.modo as ModoForm) ?? 'crear';

  const isEditing = modo === 'editar' && !!item;

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    activo: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Cargar datos si es edición
  useEffect(() => {
    if (isEditing && item) {
      setFormData({
        nombre: item.nombre ?? '',
        descripcion: item.descripcion ?? '',
        activo: item.activo ?? true,
      });
    }
  }, [isEditing, item]);

  // Validación simple
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio';
    } else if (formData.nombre.trim().length < 2) {
      newErrors.nombre = 'Mínimo 2 caracteres';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async () => {
    if (!validate()) {
      setSubmitted(true);
      return;
    }
    setLoading(true);
    setSubmitted(true);
    try {
      const payload = {
        nombre: formData.nombre.trim(),
        descripcion: formData.descripcion.trim() || undefined,
        activo: formData.activo,
      };
      if (isEditing && item) {
        await actualizarMaestro<CualquierMaestro>(config.tipo, item.id, payload);
      } else {
        await crearMaestro<CualquierMaestro>(config.tipo, payload);
      }
      reemplazar(config.tipo); // vuelve a la lista
    } catch (err: unknown) {
      setErrors({ submit: err instanceof Error ? err.message : 'Error al guardar' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    volver();
  };

  const title = isEditing ? `Editar ${config.titulo.slice(0, -1)}` : `Nuevo ${config.titulo.slice(0, -1)}`;

  return (
    <ScreenVariants.form backgroundColor="crema">
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
          </TouchableOpacity>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>
              {isEditing ? `Modificando "${item?.nombre}"` : `Complete los datos para crear`}
            </Text>
          </View>
        </View>

        {/* Error general de submit */}
        {errors.submit && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.submit}</Text>
          </View>
        )}

        <View style={styles.formCard}>
          <FormField
            label="Nombre"
            value={formData.nombre}
            onChangeText={(v) => handleChange('nombre', v)}
            placeholder={`Nombre del ${config.titulo.slice(0, -1).toLowerCase()}`}
            required
            error={submitted ? errors.nombre : undefined}
            autoCapitalize="words"
            autoFocus={!isEditing}
          />

          <FormField
            label="Descripción (opcional)"
            value={formData.descripcion}
            onChangeText={(v) => handleChange('descripcion', v)}
            placeholder="Descripción breve"
            multiline
            numberOfLines={3}
          />

          <SwitchField
            label="Activo"
            value={formData.activo}
            onValueChange={(v) => handleChange('activo', v)}
          />
        </View>

        {/* Botones de acción */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={handleCancel} disabled={loading} activeOpacity={0.8}>
            <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[BASE_STYLES.btnPrimary, loading && styles.btnLoading]} onPress={handleSubmit} disabled={loading} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>
              {loading ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenVariants.form>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    padding: 8,
  },
  titleWrapper: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: PALETA.charcoal,
  },
  subtitle: {
    fontSize: 13,
    color: PALETA.muted,
    marginTop: 2,
  },
  errorBanner: {
    backgroundColor: PALETA.roseBg,
    borderWidth: 1,
    borderColor: PALETA.roseText,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: PALETA.roseText,
    fontSize: 13,
    textAlign: 'center',
  },
  formCard: {
    ...BASE_STYLES.card,
    gap: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  btnLoading: {
    opacity: 0.8,
  },
});