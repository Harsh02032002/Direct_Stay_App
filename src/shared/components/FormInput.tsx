import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardTypeOptions,
} from 'react-native';
import { COLORS } from '../../theme/colors';

export interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  multiline?: boolean;
  required?: boolean;
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry,
  multiline,
  required,
  editable = true,
  autoCapitalize,
  autoCorrect,
}) => (
  <View style={styles.fieldWrap}>
    <Text style={styles.label}>
      {label}
      {required ? <Text style={{ color: COLORS.rose }}> *</Text> : null}
    </Text>
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={COLORS.textMuted}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      multiline={multiline}
      editable={editable}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      style={[
        styles.input,
        multiline && { height: 76, paddingTop: 10, textAlignVertical: 'top' },
        !editable && { backgroundColor: '#EEF2F7', color: COLORS.textSecondary },
      ]}
    />
  </View>
);

export interface ChipSelectProps {
  label?: string;
  options: Array<string | { id: string; label: string }>;
  selectedId?: string;
  value?: string;
  onSelect?: (id: string) => void;
  onChange?: (id: string) => void;
}

export const ChipSelect: React.FC<ChipSelectProps> = ({
  label,
  options,
  selectedId,
  value,
  onSelect,
  onChange,
}) => {
  const current = value ?? selectedId ?? '';
  const emit = onChange || onSelect || (() => {});
  const normalized = options.map((o) =>
    typeof o === 'string' ? { id: o, label: o } : o
  );

  return (
    <View style={styles.fieldWrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {normalized.map((opt) => {
          const active = opt.id === current;
          return (
            <TouchableOpacity
              key={opt.id}
              onPress={() => emit(opt.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  fieldWrap: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.goldDark,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.espresso,
    fontWeight: '800',
  },
});
