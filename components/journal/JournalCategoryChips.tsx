import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText } from '../ui/AppText';
import { JournalTheme, Radius, Spacing } from '../../constants/theme';
import type { JournalCategory } from './journalData';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';

type Chip = { id: JournalCategory; label: string };

interface JournalCategoryChipsProps {
  chips: Chip[];
  selected: JournalCategory;
  onSelect: (id: JournalCategory) => void;
  themeColor?: string;
}

export function JournalCategoryChips({ chips, selected, onSelect, themeColor }: JournalCategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scroll}
    >
      {chips.map((chip, index) => {
        const active = chip.id === selected;
        return (
          <AnimatedStackItem
            key={`${chip.id}-${chips.length}`}
            index={index}
            direction="right"
            staggerMs={45}
            distance={24}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onSelect(chip.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <AppText
                variant="bodySmall"
                weight={active ? '700' : '500'}
                color={active ? '#2D9D6E' : '#8A8178'}
              >
                {chip.label}
              </AppText>
            </TouchableOpacity>
          </AnimatedStackItem>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginHorizontal: -Spacing.lg,
    marginBottom: Spacing.md,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'transparent',
  },
  chipActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
});
