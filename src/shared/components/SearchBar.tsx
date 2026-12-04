import React, { useEffect, useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

export interface SearchBarProps {
  value: string;
  onChangeDebounced?: (q: string) => void;
  onChangeText?: (q: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeDebounced,
  onChangeText,
  placeholder = 'Search...',
  debounceMs = 200,
}) => {
  const [localVal, setLocalVal] = useState(value);
  const emit = onChangeDebounced || onChangeText || (() => {});

  useEffect(() => {
    setLocalVal(value);
  }, [value]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (localVal !== value) emit(localVal);
    }, debounceMs);
    return () => clearTimeout(t);
  }, [localVal, debounceMs, emit, value]);

  return (
    <View style={styles.wrap}>
      <Search size={15} color={COLORS.textMuted} />
      <TextInput
        value={localVal}
        onChangeText={setLocalVal}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        style={styles.input}
        returnKeyType="search"
      />
      {localVal.length > 0 && (
        <TouchableOpacity
          onPress={() => {
            setLocalVal('');
            emit('');
          }}
        >
          <X size={15} color={COLORS.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
});
