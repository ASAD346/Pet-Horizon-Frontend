import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Palette, Radius, Spacing } from '../../constants/theme';

const GENDERS = ['Male', 'Female'] as const;
export type PetGender = (typeof GENDERS)[number];

interface GenderSelectProps {
  value: PetGender;
  onChange: (gender: PetGender) => void;
  readOnly?: boolean;
  required?: boolean;
}

export function GenderSelect({ value, onChange, readOnly, required }: GenderSelectProps) {
  const [open, setOpen] = useState(false);

  if (readOnly) {
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          Gender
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
        Gender
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>
      <TouchableOpacity 
        style={[styles.field, open && styles.fieldActive]} 
        onPress={() => setOpen(true)} 
        activeOpacity={0.8}
      >
        <AppText variant="body" color={Palette.gray[800]} weight="600">
          {value}
        </AppText>
        <Ionicons name="chevron-down" size={18} color="#1E4D35" />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {GENDERS.map((option) => (
              <TouchableOpacity
                key={option}
                style={[styles.option, value === option && styles.optionActive]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <AppText
                  variant="body"
                  weight={value === option ? '700' : '600'}
                  color={value === option ? '#1E4D35' : Palette.gray[800]}
                >
                  {option}
                </AppText>
                {value === option && (
                  <Ionicons name="checkmark" size={18} color="#1E4D35" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 43, 78, 0.4)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  sheet: {
    backgroundColor: '#FFFDF9',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#E4DACA',
    paddingVertical: Spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
  },
  optionActive: {
    backgroundColor: 'rgba(30, 77, 53, 0.08)',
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
