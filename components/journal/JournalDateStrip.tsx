import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText } from '../ui/AppText';
import { JournalTheme, Radius, Spacing } from '../../constants/theme';
import { getCategoryStyle } from './journalData';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';

export type JournalDateItem = {
  id: string;
  day: string;
  date: number;
};

interface JournalDateStripProps {
  dates: readonly JournalDateItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  themeColor?: string;
  dateCategories?: Record<string, string[]>;
}

export function JournalDateStrip({
  dates,
  selectedId,
  onSelect,
  themeColor,
  dateCategories,
}: JournalDateStripProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scroll}
    >
      {dates.map((item, index) => {
        const selected = item.id === selectedId;
        const activeCategories = dateCategories?.[item.id] ?? [];

        return (
          <AnimatedStackItem
            key={`${item.id}-${dates.length}`}
            index={index}
            direction="right"
            staggerMs={40}
            distance={28}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onSelect(item.id)}
              style={[styles.card, selected && styles.cardSelected]}
            >
              <AppText
                variant="caption"
                weight="600"
                color={selected ? 'rgba(255,255,255,0.75)' : '#8A8178'}
              >
                {item.day}
              </AppText>
              <AppText
                variant="body"
                weight="700"
                color={selected ? '#FFFDF9' : '#2B2A28'}
                style={styles.dateNum}
              >
                {item.date}
              </AppText>

              {/* Dots Row representing activity categories */}
              <View style={styles.dotsRow}>
                {activeCategories.slice(0, 4).map((cat) => {
                  const catStyle = getCategoryStyle(cat as any);
                  return (
                    <View
                      key={cat}
                      style={[
                        styles.dot,
                        { backgroundColor: catStyle.color },
                      ]}
                    />
                  );
                })}
              </View>
            </TouchableOpacity>
          </AnimatedStackItem>
        );
      })}
      <View style={styles.trailingSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginHorizontal: -Spacing.lg,
    marginBottom: Spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm - 2,
  },
  card: {
    width: 48,
    minHeight: 70,
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
  },
  cardSelected: {
    backgroundColor: '#2D9D6E',
  },
  dateNum: {
    marginTop: 2,
    fontSize: 16,
    lineHeight: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    height: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  trailingSpacer: {
    width: Spacing.sm,
  },
});
