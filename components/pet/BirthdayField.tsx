import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Palette, Spacing } from '../../constants/theme';
import { ThemedDatePicker } from './ThemedDatePicker';

interface BirthdayFieldProps {
  value: Date | null;
  onChange: (date: Date) => void;
  error?: string;
  readOnly?: boolean;
  required?: boolean;
}

function formatDate(date: Date) {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function BirthdayField({ value, onChange, error, readOnly, required }: BirthdayFieldProps) {
  const [showPicker, setShowPicker] = useState(false);

  // ── Read-only info card ──────────────────────────────────────
  if (readOnly) {
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          Birthday
          {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
        </AppText>
        <View style={styles.readOnlyCard}>
          <AppText variant="body" color="#2B2A28" weight="600" style={styles.readOnlyText}>
            {value ? formatDate(value) : '—'}
          </AppText>
          <Ionicons name="lock-closed-outline" size={16} color="#A3C8A4" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
        Birthday
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>
      <TouchableOpacity
        style={[styles.field, showPicker && styles.fieldActive, error ? styles.fieldError : null]}
        onPress={() => setShowPicker(true)}
        activeOpacity={0.8}
      >
        <AppText
          variant="body"
          color={value ? Palette.gray[800] : Palette.gray[400]}
          weight="600"
        >
          {value ? formatDate(value) : 'Select Birthday'}
        </AppText>
        <Ionicons name="calendar-outline" size={20} color="#1E4D35" />
      </TouchableOpacity>

      {error ? (
        <AppText variant="caption" color="#C62828" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}

      <ThemedDatePicker
        visible={showPicker}
        value={value ?? new Date()}
        maximumDate={new Date()}
        onClose={() => setShowPicker(false)}
        onConfirm={(date) => {
          onChange(date);
          setShowPicker(false);
        }}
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
  // ── Editable field ──────────────────────────────────────────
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
  errorText: {
    marginTop: Spacing.xs,
    marginLeft: 4,
  },
  // ── Read-only info card ──────────────────────────────────────
  readOnlyCard: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E4DACA',
    borderLeftWidth: 3,
    borderLeftColor: '#1E4D35',
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    flex: 1,
  },
});
