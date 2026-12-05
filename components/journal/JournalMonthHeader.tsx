import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { JournalTheme, Spacing } from '../../constants/theme';

interface JournalMonthHeaderProps {
  monthLabel: string;
  onPrevious?: () => void;
  onNext?: () => void;
}

export function JournalMonthHeader({ monthLabel, onPrevious, onNext }: JournalMonthHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.monthPill}>
        <Ionicons name="calendar-outline" size={14} color="#2D9D6E" />
        <AppText variant="bodySmall" weight="600" color="#2D9D6E">
          {monthLabel}
        </AppText>
      </View>
      <View style={styles.nav}>
        <TouchableOpacity
          style={styles.navBtn}
          activeOpacity={0.7}
          accessibilityLabel="Previous week"
          onPress={onPrevious}
        >
          <Ionicons name="chevron-back" size={16} color={JournalTheme.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navBtn}
          activeOpacity={0.7}
          accessibilityLabel="Next week"
          onPress={onNext}
        >
          <Ionicons name="chevron-forward" size={16} color={JournalTheme.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs + 2,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D9F2E6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
