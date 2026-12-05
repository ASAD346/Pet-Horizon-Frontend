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

const BRAND_GREEN = '#2D9D6E';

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
                <View style={[styles.iconBadge, active && styles.iconBadgeActive]}>
                  <MaterialCommunityIcons
                    name={item.materialIcon}
                    size={14}
                    color={active ? '#FFFFFF' : '#5C554E'}
                  />
                </View>
                <AppText
                  variant="caption"
                  weight={active ? '700' : '600'}
                  color={active ? '#2D9D6E' : '#6B6257'}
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
    gap: 6,
    paddingLeft: 6,
    paddingRight: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(43, 42, 40, 0.04)',
  },
  tileActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.14)',
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(43, 42, 40, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeActive: {
    backgroundColor: '#2D9D6E',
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
