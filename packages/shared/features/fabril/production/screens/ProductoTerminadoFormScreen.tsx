// packages/shared/features/fabril/production/screens/ProductoTerminadoFormScreen.tsx
// Formulario CREAR/EDITAR Producto Terminado.
// Reutiliza FormField y SwitchField de maestros + estilos consistentes.
// Incluye manejo de imagen (URL R2) y selects para presentación/aroma/color.

import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField, SwitchField } from "@/features/fabril/maestros/components/FormField";
import { crearProductoTerminado, actualizarProductoTerminado } from "../api/production.api";
import { PRODUCTO_CAMPOS } from "../types";
import type { ProductoTerminadoUI } from "../types";

type ModoForm = 'crear' | 'editar';

interface ProductoTerminadoFormScreenProps {
  routeParams?: {
    item?: ProductoTerminadoUI;
    modo?: ModoForm;
  };
}

export const ProductoTerminadoFormScreen: React.FC<ProductoTerminadoFormScreenProps> = ({ routeParams }) => {
  const { navegar, reemplazar, volver, parametros } = useNavegacion();
  const rawParams = routeParams ?? parametros ?? {};
  const item = rawParams.item as ProductoTerminadoUI | undefined;
  const modo = (rawParams.modo as ModoForm) ?? 'crear';

  const isEditing = modo === 'editar' && !!item;

  const [formData, setFormData] = useState({
    nombre: '',
    id_presentacion: '',
    id_aroma: '',
    id_color: '',
    precio_venta: '',
    stock_minimo: '',
    imagen: '',
    activo: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isEditing && item) {
      setFormData({
        nombre: item.nombre ?? '',
        id_presentacion: String(item.id_presentacion ?? ''),
        id_aroma: String(item.id_aroma ?? ''),
        id_color: String(item.id_color ?? ''),
        precio_venta: String(item.precio_venta ?? ''),
        stock_minimo: String(item.stock_minimo ?? ''),
        imagen: item.imagen_url ?? '',
        activo: item.activo ?? true,
      });
    }
  }, [isEditing, item]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es obligatorio';
    else if (formData.nombre.trim().length < 2) newErrors.nombre = 'Mínimo 2 caracteres';
    if (!formData.id_presentacion) newErrors.id_presentacion = 'Seleccione presentación';
    if (!formData.precio_venta || Number(formData.precio_venta) <= 0) newErrors.precio_venta = 'Precio inválido';
    if (!formData.stock_minimo || Number(formData.stock_minimo) < 0) newErrors.stock_minimo = 'Stock mínimo inválido';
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
        id_presentacion: Number(formData.id_presentacion),
        id_aroma: formData.id_aroma ? Number(formData.id_aroma) : undefined,
        id_color: formData.id_color ? Number(formData.id_color) : undefined,
        precio_venta: String(Number(formData.precio_venta)),
        stock_minimo: Number(formData.stock_minimo),
        imagen: formData.imagen.trim() || undefined,
        activo: formData.activo,
      };
      if (isEditing && item) {
        await actualizarProductoTerminado(item.id_producto, payload);
      } else {
        await crearProductoTerminado(payload);
      }
      reemplazar('produccion');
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
            <Text style={styles.title}>{isEditing ? 'Editar Producto' : 'Nuevo Producto Terminado'}</Text>
            <Text style={styles.subtitle}>{isEditing ? `Modificando "${item?.nombre}"` : 'Complete los datos para crear'}</Text>
          </View>
        </View>

        {errors.submit && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.submit}</Text>
          </View>
        )}

        <View style={styles.formCard}>
          {PRODUCTO_CAMPOS.map((campo) => {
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
            if (campo.type === 'select') {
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
                error={submitted ? errors[campo.key] : undefined}
                autoCapitalize={campo.key === 'nombre' ? 'words' : 'none'}
              />
            );
          })}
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
});