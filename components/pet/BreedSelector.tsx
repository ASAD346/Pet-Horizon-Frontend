import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Skeleton } from '@/components/ui/skeletons';
import { Palette, Radius, Spacing } from '../../constants/theme';
import { SheetOptionPicker } from '../sheets';

interface BreedSelectorProps {
  value: string;
  breeds: string[];
  loading?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  required?: boolean;
  onChange: (breed: string) => void;
}

export function BreedSelector({
  value,
  breeds,
  loading = false,
  disabled = false,
  readOnly = false,
  error,
  required,
  onChange,
}: BreedSelectorProps) {
  const [visible, setVisible] = useState(false);

  const normalizedBreeds = React.useMemo(() => {
    if (!breeds || breeds.length === 0) return [];
    const withoutOther = breeds.filter((b) => b.trim().toLowerCase() !== 'other');
    const hasOther = breeds.some((b) => b.trim().toLowerCase() === 'other');
    return hasOther ? [...withoutOther, 'Other'] : withoutOther;
  }, [breeds]);

  const placeholder = loading ? 'Loading breedsâ€¦' : normalizedBreeds.length ? 'Select breed' : 'No breeds available';
  const displayValue = value || placeholder;

  // â”€â”€ Read-only info card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (readOnly) {
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          Breed
          {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
        </AppText>
        <View style={styles.readOnlyCard}>
          <AppText variant="body" color="#2B2A28" weight="600" style={styles.readOnlyText} numberOfLines={1}>
            {value || 'â€”'}
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
        Breed
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>

      {loading ? (
        <Skeleton width="100%" height={52} borderRadius={14} />
      ) : (
      <TouchableOpacity
        style={[styles.field, error ? styles.fieldError : null, disabled ? styles.fieldDisabled : null, visible && styles.fieldActive]}
        onPress={() => !disabled && normalizedBreeds.length > 0 && setVisible(true)}
        activeOpacity={0.8}
        disabled={disabled || normalizedBreeds.length === 0}
      >
        <AppText
          variant="body"
          color={value ? Palette.gray[800] : Palette.gray[400]}
          weight="600"
          style={styles.fieldText}
          numberOfLines={1}
        >
          {displayValue}
        </AppText>
        <Ionicons name="chevron-down" size={20} color="#1E4D35" />
      </TouchableOpacity>
      )}

      {error ? (
        <AppText variant="caption" color="#C62828" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}

      <SheetOptionPicker
        visible={visible}
        title="Select Breed"
        options={normalizedBreeds.map((b) => ({ value: b, label: b }))}
        selectedValue={value}
        onClose={() => setVisible(false)}
        onSelect={(val) => {
          onChange(val);
          setVisible(false);
        }}
        useNativeModal={false}
      />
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
  // â”€â”€ Editable field â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  field: {
    height: 52,
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#2B2A28',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0,
    shadowRadius: 4,
    elevation: 0,
  },
  fieldActive: {
    borderColor: '#1E4D35',
    backgroundColor: Palette.white,
  },
  fieldError: {
    borderColor: '#EF9A9A',
  },
  fieldDisabled: {
    opacity: 0.6,
  },
  fieldText: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  errorText: {
    marginTop: Spacing.xs,
    marginLeft: 4,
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
