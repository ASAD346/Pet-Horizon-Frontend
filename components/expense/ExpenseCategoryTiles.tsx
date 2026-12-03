import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Spacing } from '../../constants/theme';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';
import { EXPENSE_TRACKER_CATEGORIES, type ExpenseTrackerCategory } from './expenseTrackerData';

interface ExpenseCategoryTilesProps {
  selected: ExpenseTrackerCategory;
  onSelect: (id: ExpenseTrackerCategory) => void;
}

const BRAND_GREEN = '#2E7D32';

const tileActiveShadow = Platform.select({
  ios: {
    shadowColor: BRAND_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  android: { elevation: 4 },
});

export function ExpenseCategoryTiles({ selected, onSelect }: ExpenseCategoryTilesProps) {
  return (
    <View style={styles.section}>
      <View style={styles.labelRow}>
        <AppText variant="body" weight="700" color="#2B2A28" style={styles.title}>
          Categories
        </AppText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {EXPENSE_TRACKER_CATEGORIES.map((item, index) => {
          const active = item.id === selected;

          return (
            <AnimatedStackItem
              key={item.id}
              index={index}
              direction="right"
              staggerMs={50}
              distance={30}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onSelect(item.id)}
                style={[styles.tile, active && styles.tileActive]}
              >
                <MaterialCommunityIcons
                  name={item.materialIcon}
                  size={16}
                  color={active ? '#1E4D35' : '#8A8178'}
                />
                <AppText
                  variant="caption"
                  weight={active ? '700' : '500'}
                  color={active ? '#1E4D35' : '#8A8178'}
                  style={styles.label}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {item.label}
                </AppText>
              </TouchableOpacity>
            </AnimatedStackItem>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  labelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND_GREEN,
  },
  title: {
    fontSize: 16,
  },
  scrollContent: {
    gap: 4,
    paddingRight: Spacing.sm,
    paddingBottom: 2,
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  tileActive: {
    backgroundColor: 'rgba(30, 77, 53, 0.10)',
  },
  label: {
    fontSize: 12,
  },
  activeDot: {
    position: 'absolute',
    bottom: -6,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND_GREEN,
  },
});
