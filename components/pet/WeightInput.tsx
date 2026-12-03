import React, { useState } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity, Platform } from 'react-native';
import { AppText } from '../ui/AppText';
import { Palette, Radius, Spacing } from '../../constants/theme';

export type WeightUnit = 'kg' | 'lbs';

interface WeightInputProps {
  value: string;
  unit: WeightUnit;
  onValueChange: (text: string) => void;
  onUnitChange: (unit: WeightUnit) => void;
  readOnly?: boolean;
  required?: boolean;
}

export function WeightInput({ value, unit, onValueChange, onUnitChange, readOnly, required }: WeightInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  // â”€â”€ Read-only info card: show "10 kg" as a single line â”€â”€â”€â”€â”€â”€
  if (readOnly) {
    const displayWeight = value ? `${value} ${unit.toUpperCase()}` : 'â€”';
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          Weight
          {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
        </AppText>
        <View style={styles.readOnlyCard}>
          <AppText variant="body" color="#2B2A28" weight="600" style={styles.readOnlyText}>
            {displayWeight}
          </AppText>
        </View>
      </View>
    );
  }

  const handleUnitToggle = (targetUnit: WeightUnit) => {
    if (targetUnit === unit) return;

    const raw = value?.trim();
    if (raw) {
      const num = parseFloat(raw);
      if (!Number.isNaN(num) && num > 0) {
        const converted = targetUnit === 'lbs' ? num * 2.20462 : num / 2.20462;
        const rounded = Number(converted.toFixed(1)).toString();
        onValueChange(rounded);
      }
    }
    onUnitChange(targetUnit);
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
        Weight
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>
      <View style={styles.row}>
        <View
          style={[
            styles.valueInputContainer,
            isFocused && styles.containerFocused,
          ]}
        >
          <TextInput
            value={value}
            onChangeText={onValueChange}
            keyboardType="decimal-pad"
            placeholder="0.0"
            placeholderTextColor={Palette.gray[400]}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            style={styles.valueInput}
          />
        </View>
        <View style={styles.unitToggle}>
          <TouchableOpacity
            style={[styles.unitBtn, unit === 'kg' && styles.unitBtnActive]}
            onPress={() => handleUnitToggle('kg')}
            activeOpacity={0.85}
          >
            <AppText
              variant="bodySmall"
              weight="700"
              color={unit === 'kg' ? '#1E4D35' : '#8A8178'}
            >
              KG
            </AppText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.unitBtn, unit === 'lbs' && styles.unitBtnActive]}
            onPress={() => handleUnitToggle('lbs')}
            activeOpacity={0.85}
          >
            <AppText
              variant="bodySmall"
              weight="700"
              color={unit === 'lbs' ? '#1E4D35' : '#8A8178'}
            >
              LBS
            </AppText>
          </TouchableOpacity>
        </View>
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
  // â”€â”€ Editable row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  valueInputContainer: {
    flex: 1,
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
  valueInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.gray[800],
    fontWeight: '600',
    paddingVertical: 0,
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    height: 52,
    alignItems: 'center',
    width: 96,
    justifyContent: 'flex-end',
    gap: 10,
  },
  unitBtn: {
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnActive: {},
  // â”€â”€ Read-only info card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  readOnlyCard: {
    height: 52,
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E4DACA',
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
