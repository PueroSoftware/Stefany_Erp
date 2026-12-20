// packages/shared/features/fabril/purchases/screens/ProveedorFormScreen.tsx
// Formulario CREAR/EDITAR Proveedor.
// Reutiliza FormField y SwitchField de maestros + estilos consistentes.

import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavegacion } from "@/navigation";
import { ScreenVariants } from "@/layout/Screen";
import { PALETA, BASE_STYLES } from "@/features/fabril/inventory/components/styles";
import { FormField, SwitchField } from "@/features/fabril/maestros/components/FormField";
import { crearProveedor, actualizarProveedor } from "../api/purchases.api";
import { PROVEEDOR_CAMPOS } from "../types";
import type { Proveedor } from "@/types/inventario";

type ModoForm = 'crear' | 'editar';

interface ProveedorFormScreenProps {
    routeParams?: {
        item?: Proveedor;
        modo?: ModoForm;
    };
}

export const ProveedorFormScreen: React.FC<ProveedorFormScreenProps> = ({ routeParams }) => {
    const { navegar, reemplazar, volver, parametros } = useNavegacion();
    const rawParams = routeParams ?? parametros ?? {};
    const item = rawParams.item as Proveedor | undefined;
    const modo = (rawParams.modo as ModoForm) ?? 'crear';

    const isEditing = modo === 'editar' && !!item;

    const [formData, setFormData] = useState({
        nombre: '',
        ruc_ci: '',
        contacto: '',
        telefono: '',
        estado: 'activo',
        activo: true,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        if (isEditing && item) {
            setFormData({
                nombre: item.nombre ?? '',
                ruc_ci: item.ruc_ci ?? '',
                contacto: item.contacto ?? '',
                telefono: item.telefono ?? '',
                estado: item.estado ?? 'activo',
                activo: item.activo ?? true,
            });
        }
    }, [isEditing, item]);

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es obligatorio';
        else if (formData.nombre.trim().length < 2) newErrors.nombre = 'M�nimo 2 caracteres';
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
                ruc_ci: formData.ruc_ci.trim() || undefined,
                contacto: formData.contacto.trim() || undefined,
                telefono: formData.telefono.trim() || undefined,
                estado: formData.estado,
                activo: formData.activo,
            };
            if (isEditing && item) {
                await actualizarProveedor(item.id_proveedor, payload);
            } else {
                await crearProveedor(payload);
            }
            reemplazar('compras');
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
                        <Text style={styles.title}>{isEditing ? 'Editar Proveedor' : 'Nuevo Proveedor'}</Text>
                        <Text style={styles.subtitle}>{isEditing ? `Modificando "${item?.nombre}"` : 'Complete los datos para crear'}</Text>
                    </View>
                </View>

                {errors.submit && (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>{errors.submit}</Text>
                    </View>
                )}

                <View style={styles.formCard}>
                    {PROVEEDOR_CAMPOS.map((campo) => {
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
                        if (campo.type === 'tel') {
                            return (
                                <FormField
                                    key={campo.key}
                                    label={campo.label}
                                    value={String(formData[campo.key as keyof typeof formData])}
                                    onChangeText={(v) => handleChange(campo.key, v)}
                                    placeholder={campo.label}
                                    keyboardType="phone-pad"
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