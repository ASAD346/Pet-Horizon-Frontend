import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Platform,
  TextInputProps,
} from 'react-native';
import { AppText } from '../ui/AppText';
import { Palette, Radius, Spacing } from '../../constants/theme';

interface PetLabeledInputProps extends Pick<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'keyboardType'> {
  label: string;
  readOnly?: boolean;
  required?: boolean;
}

export function PetLabeledInput({ label, value, onChangeText, placeholder, keyboardType, readOnly, required }: PetLabeledInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  if (readOnly) {
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          {label}
          {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
        </AppText>
        <View style={styles.readOnlyCard}>
          <AppText variant="body" color="#2B2A28" weight="600" style={styles.readOnlyText}>
            {value || 'â€”'}
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
        {label}
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>
      <View
        style={[
          styles.inputContainer,
          isFocused ? styles.containerFocused : null,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Palette.gray[400]}
          keyboardType={keyboardType}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.md,
  },
  label: {
    marginBottom: Spacing.xs,
    marginLeft: 4,
  },
  // â”€â”€ Editable input â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  inputContainer: {
    height: 52,
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    shadowColor: '#2B2A28',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0,
    shadowRadius: 4,
    elevation: 0,
  },
  containerFocused: {
    borderBottomColor: '#1E4D35',
    backgroundColor: 'transparent',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Palette.gray[800],
    fontWeight: '600',
    paddingVertical: 0,
  },
  // â”€â”€ Read-only info card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  readOnlyCard: {
    height: 52,
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D1FAE5',
    borderLeftWidth: 3,
    borderLeftColor: '#1E4D35',
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#1E4D35',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: { elevation: 1 },
    }),
  },
  readOnlyText: {
    fontSize: 14,
  },
});
