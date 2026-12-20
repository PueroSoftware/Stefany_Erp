// packages/shared/features/fabril/maestros/components/FormField.tsx
// Campo de formulario genérico: Label + Input/TextArea/Switch.
// Single Responsibility: Renderizar un campo con estilo consistente.
// Reutilizable en MaestroFormScreen y cualquier formulario.

import React, { forwardRef } from "react";
import { View, Text, TextInput, Switch, StyleSheet, TextInputProps } from "react-native";
import { PALETA, BASE_STYLES } from "./styles";

export interface FormFieldProps extends Omit<TextInputProps, 'onChangeText' | 'value'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  error?: string;
  required?: boolean;
}

export const FormField = forwardRef<TextInput, FormFieldProps>(
  (
    {
      label,
      value,
      onChangeText,
      placeholder,
      multiline = false,
      numberOfLines = 1,
      error,
      required = false,
      style,
      ...props
    },
    ref
  ) => {
    const hasError = !!error;
    const inputBg = hasError ? '#FEF2F2' : PALETA.creamBg; // roseBg muy suave para error
    const borderColor = hasError ? PALETA.roseText : PALETA.creamBorder;

    return (
      <View style={styles.fieldContainer}>
        <Text style={[BASE_STYLES.label, styles.label]}>
          {label} {required && <Text style={styles.required}>*</Text>}
        </Text>
        {multiline ? (
          <TextInput
            ref={ref}
            style={[BASE_STYLES.input, styles.input, { backgroundColor: inputBg, borderColor }, style]}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={PALETA.muted}
            multiline
            numberOfLines={numberOfLines}
            textAlignVertical="top"
            {...props}
          />
        ) : (
          <TextInput
            ref={ref}
            style={[BASE_STYLES.input, styles.input, { backgroundColor: inputBg, borderColor }, style]}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={PALETA.muted}
            {...props}
          />
        )}
        {hasError && <Text style={styles.errorText}>{error}</Text>}
      </View>
    );
  }
);

FormField.displayName = 'FormField';

// SwitchField para booleanos (activo/inactivo)
export interface SwitchFieldProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  error?: string;
}

export const SwitchField: React.FC<SwitchFieldProps> = ({
  label,
  value,
  onValueChange,
  error,
}) => {
  const hasError = !!error;
  return (
    <View style={styles.switchContainer}>
      <View style={styles.switchRow}>
        <Text style={[BASE_STYLES.label, styles.switchLabel]}>{label}</Text>
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: PALETA.creamBorder, true: PALETA.slate }}
          thumbColor={value ? PALETA.white : PALETA.muted}
        />
      </View>
      {hasError && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  fieldContainer: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  required: {
    color: PALETA.roseText,
    marginLeft: 2,
  },
  input: {
    minHeight: 44,
  },
  errorText: {
    color: PALETA.roseText,
    fontSize: 11,
    marginTop: 4,
    marginLeft: 2,
  },
  switchContainer: {
    marginBottom: 16,
    width: '100%',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    marginBottom: 0,
  },
});