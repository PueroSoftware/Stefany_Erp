// packages/shared/features/fabril/inventory/screens/MateriaPrimaFormScreen.tsx
// Formulario CREAR/EDITAR Materia Prima.
// Reutiliza FormField y SwitchField de maestros + estilos consistentes.

import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "../components/styles";
import { FormField, SwitchField } from "@/features/fabril/maestros/components/FormField";
import { crearMateriaPrima, actualizarMateriaPrima } from "../api/inventory.api";
import { MATERIA_PRIMA_CAMPOS } from "../types";
import type { MateriaPrima } from "@/types/inventario";

// Factor de conversión a gramos por unidad de medida
const FACTOR_CONVERSION_A_GRAMOS: Record<string, number> = {
  kg: 1000,
  gr: 1,
  lt: 1000,
  ml: 1,
  unidad: 1,
};

type ModoForm = 'crear' | 'editar';

interface MateriaPrimaFormScreenProps {
  routeParams?: {
    item?: MateriaPrima;
    modo?: ModoForm;
  };
}

export const MateriaPrimaFormScreen: React.FC<MateriaPrimaFormScreenProps> = ({ routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const item = rawParams.item as MateriaPrima | undefined;
  const modo = (rawParams.modo as ModoForm) ?? 'crear';

  const isEditing = modo === 'editar' && !!item;

  const [formData, setFormData] = useState({
    nombre: '',
    id_categoria: '',
    unidad_medida: '',
    stock_minimo: '',
    stock_maximo: '',
    precio_promedio: '',
    activo: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isEditing && item) {
      setFormData({
        nombre: item.nombre ?? '',
        id_categoria: String(item.id_categoria ?? ''),
        unidad_medida: item.unidad_medida ?? '',
        stock_minimo: String(item.stock_minimo ?? ''),
        stock_maximo: String(item.stock_maximo ?? ''),
        precio_promedio: String(item.precio_promedio ?? ''),
        activo: item.activo ?? true,
      });
    }
  }, [isEditing, item]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es obligatorio';
    else if (formData.nombre.trim().length < 2) newErrors.nombre = 'Mínimo 2 caracteres';
    if (!formData.id_categoria) newErrors.id_categoria = 'Seleccione una categoría';
    if (!formData.unidad_medida.trim()) newErrors.unidad_medida = 'Unidad de medida obligatoria';
    if (!formData.stock_minimo || Number(formData.stock_minimo) < 0) newErrors.stock_minimo = 'Stock mínimo inválido';
    if (!formData.stock_maximo || Number(formData.stock_maximo) < 0) newErrors.stock_maximo = 'Stock máximo inválido';
    if (Number(formData.stock_maximo) < Number(formData.stock_minimo)) newErrors.stock_maximo = 'Debe ser ≥ stock mínimo';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    if (!validate()) { setSubmitted(true); return; }
    setLoading(true);
    setSubmitted(true);
    try {
      const payload = {
        nombre: formData.nombre.trim(),
        id_categoria: Number(formData.id_categoria),
        unidad_medida: formData.unidad_medida.trim(),
        stock_minimo: String(formData.stock_minimo),
        stock_maximo: String(formData.stock_maximo),
        precio_promedio: formData.precio_promedio ? String(formData.precio_promedio) : undefined,
        activo: formData.activo,
      };
      if (isEditing && item) {
        await actualizarMateriaPrima(item.id_insumo, payload);
      } else {
        await crearMateriaPrima(payload);
      }
      reemplazar('inventario');
    } catch (err: unknown) {
      setErrors({ submit: err instanceof Error ? err.message : 'Error al guardar' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => volver();

  return (
    <ScreenVariants.form backgroundColor="crema">
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={PALETA.slate} />
          </TouchableOpacity>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>{isEditing ? 'Editar Materia Prima' : 'Nueva Materia Prima'}</Text>
            <Text style={styles.subtitle}>{isEditing ? `Modificando "${item?.nombre}"` : 'Complete los datos para crear'}</Text>
          </View>
        </View>

        {errors.submit && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.submit}</Text>
          </View>
        )}

        <View style={styles.formCard}>
          {MATERIA_PRIMA_CAMPOS.map((campo) => {
            if (campo.type === 'boolean') {
              return (
                <SwitchField
                  key={campo.key}
                  label={campo.label}
                  value={formData[campo.key as keyof typeof formData] as boolean}
                  onValueChange={(v) => handleChange(campo.key, v)}
                />
              );
            }
            if (campo.type === 'number') {
              return (
                <FormField
                  key={campo.key}
                  label={campo.label}
                  value={String(formData[campo.key as keyof typeof formData])}
                  onChangeText={(v) => handleChange(campo.key, v)}
                  placeholder={campo.label}
                  keyboardType="numeric"
                  required={campo.required}
                  error={submitted ? errors[campo.key] : undefined}
                />
              );
            }
            return (
              <FormField
                key={campo.key}
                label={campo.label}
                value={String(formData[campo.key as keyof typeof formData])}
                onChangeText={(v) => handleChange(campo.key, v)}
                placeholder={campo.label}
                required={campo.required}
                autoCapitalize={campo.key === 'nombre' ? 'words' : 'none'}
              />
            );
          })}
          {/* Mostrar factor de conversión después de unidad_medida */}
          {formData.unidad_medida && (
            <View style={styles.conversionBox}>
              <Text style={styles.conversionLabel}>
                1 {formData.unidad_medida} = {FACTOR_CONVERSION_A_GRAMOS[formData.unidad_medida]} gramos
              </Text>
            </View>
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={BASE_STYLES.btnSecondary} onPress={handleCancel} disabled={loading} activeOpacity={0.8}>
            <Text style={BASE_STYLES.btnSecondaryText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[BASE_STYLES.btnPrimary, loading && styles.btnLoading]} onPress={handleSubmit} disabled={loading} activeOpacity={0.88}>
            <Text style={BASE_STYLES.btnPrimaryText}>{loading ? 'Guardando...' : isEditing ? 'Actualizar' : 'Crear'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenVariants.form>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: 16, paddingBottom: 40, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 8 },
  titleWrapper: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: PALETA.charcoal },
  subtitle: { fontSize: 13, color: PALETA.muted, marginTop: 2 },
  errorBanner: { backgroundColor: PALETA.roseBg, borderWidth: 1, borderColor: PALETA.roseText, borderRadius: 12, padding: 12 },
  errorText: { color: PALETA.roseText, fontSize: 13, textAlign: 'center' },
  formCard: { ...BASE_STYLES.card, gap: 8 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  btnLoading: { opacity: 0.8 },
  conversionBox: { backgroundColor: PALETA.creamBg, padding: 10, borderRadius: 8, marginTop: 8, borderWidth: 1, borderColor: PALETA.creamBorder },
  conversionLabel: { fontSize: 12, color: PALETA.muted, fontWeight: '600' },
});
