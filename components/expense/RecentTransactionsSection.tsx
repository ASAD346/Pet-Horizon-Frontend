import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Href } from 'expo-router';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import * as Haptics from 'expo-haptics';
import { AppText } from '../ui/AppText';
import { ColorIconBadge } from '../home/ColorIconBadge';
import { HomeTheme, Radius, Spacing } from '../../constants/theme';
import { SkeletonList } from '@/components/ui/skeletons';
import { homePillCard } from '../home/homeStyles';
import { useLocalization } from '@/hooks/useLocalization';
import { useTimezone } from '@/hooks/useTimezone';
import { formatInTimeZone, parseSafeDate } from '@/lib/timezone';
import { EmptyState } from '../ui/EmptyState';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';
import type { ExpenseTrackerCategory, ExpenseTransaction } from './expenseTrackerData';
import { getExpenseTimestamp } from './expenseTrackerData';

const BRAND_GREEN = '#2D9D6E';
const INITIAL_LIMIT = 5;

export type TimeFilter = 'today' | 'week' | 'month';

const TIME_FILTERS: { id: TimeFilter; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
];

interface RecentTransactionsSectionProps {
  categoryFilter: ExpenseTrackerCategory;
  transactions: ExpenseTransaction[];
  loading?: boolean;
  isPremium?: boolean;
  onAddExpensePress?: () => void;
  onEditExpense?: (item: ExpenseTransaction) => void;
  onDeleteExpense?: (item: ExpenseTransaction) => void;
  refreshControl?: React.ReactElement<any>;
  contentPaddingBottom?: number;
  selectedMonthLabel?: string;
  onMonthPress?: () => void;
}

function filterTransactions(
  items: ExpenseTransaction[],
  categoryFilter: ExpenseTrackerCategory,
  timeFilter: TimeFilter,
  timezone: string,
): ExpenseTransaction[] {
  let result = items;
  if (categoryFilter !== 'all') {
    result = result.filter((item) => item.category === categoryFilter);
  }
  if (timeFilter === 'month') {
    return result;
  }

  const now = new Date();
  const todayStr = formatInTimeZone(now, timezone, 'yyyy-MM-dd');

  if (timeFilter === 'today') {
    return result.filter((item) => {
      if (!item.expenseDate) return false;
      const itemDateStr = formatInTimeZone(item.expenseDate, timezone, 'yyyy-MM-dd');
      return itemDateStr === todayStr;
    });
  }

  if (timeFilter === 'week') {
    // Start of week (Monday) in timezone
    const dayOfWeek = now.getDay();
    const diffToMonday = (dayOfWeek + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMonday);
    const mondayStr = formatInTimeZone(monday, timezone, 'yyyy-MM-dd');

    // End of week (Sunday) in timezone
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const sundayStr = formatInTimeZone(sunday, timezone, 'yyyy-MM-dd');

    return result.filter((item) => {
      if (!item.expenseDate) return true;
      const itemDateStr = formatInTimeZone(item.expenseDate, timezone, 'yyyy-MM-dd');
      return itemDateStr >= mondayStr && itemDateStr <= sundayStr;
    });
  }

  return result;
}

export function RecentTransactionsSection({
  categoryFilter,
  transactions,
  loading,
  isPremium = false,
  onAddExpensePress,
  onEditExpense,
  onDeleteExpense,
  refreshControl,
  contentPaddingBottom = 100,
  selectedMonthLabel,
  onMonthPress,
}: RecentTransactionsSectionProps) {
  const router = useDebouncedRouter();
  const { formatCurrency } = useLocalization();
  const { timezone } = useTimezone();

  const [timeFilter, setTimeFilter] = useState<TimeFilter>('month');
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    const list = filterTransactions(transactions, categoryFilter, timeFilter, timezone);
    return [...list].sort((a, b) => getExpenseTimestamp(b) - getExpenseTimestamp(a));
  }, [transactions, categoryFilter, timeFilter, timezone]);

  const visibleItems = expanded ? filtered : filtered.slice(0, INITIAL_LIMIT);
  const overflowCount = filtered.length - INITIAL_LIMIT;

  const brandColor = '#2D9D6E';

  const handleTimeFilterSelect = (tabId: TimeFilter) => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setTimeFilter(tabId);
    setExpanded(false); // Reset expansion on filter change
  };

  const handleToggleExpand = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setExpanded((prev) => !prev);
  };

  const emptyTitle = useMemo(() => {
    if (timeFilter === 'today') return 'No expenses today';
    if (timeFilter === 'week') return 'No expenses this week';
    return 'No expenses this month';
  }, [timeFilter]);

  const emptyDescription = useMemo(() => {
    const timeLabel = timeFilter === 'today' ? 'today' : timeFilter === 'week' ? 'this week' : 'this month';
    if (categoryFilter === 'all') {
      return `No expenses recorded ${timeLabel}. Tap below to log one.`;
    }
    return `No ${categoryFilter} expenses recorded ${timeLabel}. Tap below to log one.`;
  }, [categoryFilter, timeFilter]);

  return (
    <View style={styles.section}>
      {/* Pinned Section Header with Title, Count and Time Filter Slabs */}
      <View style={styles.headerContainer}>
        <View style={styles.sectionHeader}>
          <View style={styles.labelRow}>
            <AppText variant="body" weight="700" color="#2B2A28" style={styles.sectionTitle}>
              Recent Transactions
            </AppText>
            {filtered.length > 0 && (
              <View style={styles.countBadge}>
                <AppText variant="caption" weight="500" color="#8A8178" style={styles.countText}>
                  {filtered.length}
                </AppText>
              </View>
            )}
          </View>

          {selectedMonthLabel && onMonthPress ? (
            <TouchableOpacity
              style={styles.monthDropdownPill}
              onPress={onMonthPress}
              activeOpacity={0.75}
            >
              <Ionicons name="calendar-outline" size={12} color="#2D9D6E" />
              <AppText variant="caption" weight="600" color="#2D9D6E" numberOfLines={1}>
                {selectedMonthLabel}
              </AppText>
              <Ionicons name="chevron-down" size={12} color="#2D9D6E" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Time Slab Pills (Today / This Week / This Month) */}
        <View style={styles.timePillsRow}>
          {TIME_FILTERS.map((tab) => {
            const active = timeFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => handleTimeFilterSelect(tab.id)}
                style={[styles.timePill, active && styles.timePillActive]}
                activeOpacity={0.8}
              >
                <AppText
                  variant="caption"
                  weight={active ? '700' : '500'}
                  color={active ? '#2D9D6E' : '#8A8178'}
                  numberOfLines={1}
                  style={styles.timePillText}
                >
                  {tab.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Scrollable Transaction Cards List */}
      <ScrollView
        style={styles.scrollList}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: contentPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        {filtered.length === 0 ? (
          <EmptyState
            mascot="expense"
            mascotSize="compact"
            icon="receipt-outline"
            title={emptyTitle}
            description={emptyDescription}
            buttonLabel="Log First Expense"
            onButtonPress={onAddExpensePress || (() => router.navigate('/expense/add' as Href))}
          />
        ) : (
          <>
            {visibleItems.map((item, index) => (
              <AnimatedStackItem
                key={item.id}
                index={index}
                direction="up"
                staggerMs={55}
                distance={24}
              >
                <View style={styles.transactionRow}>
                  <TouchableOpacity
                    style={styles.transactionMain}
                    activeOpacity={onEditExpense ? 0.8 : 1}
                    disabled={!onEditExpense}
                    onPress={() => onEditExpense?.(item)}
                  >
                    {/* Category Icon Badge */}
                    <ColorIconBadge
                      color={item.color}
                      backgroundColor={item.bg}
                      materialIcon={item.materialIcon}
                      size={38}
                      iconSize={18}
                      shape="circle"
                    />

                    {/* Info */}
                    <View style={styles.textBlock}>
                      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.title}>
                        {item.title}
                      </AppText>
                      <AppText variant="caption" color="#8A8178" style={styles.subtitle}>
                        {item.subtitle}
                      </AppText>
                    </View>

                    {/* Amount */}
                    <AppText variant="bodySmall" weight="700" color="#B4534B" style={styles.amount}>
                      -{formatCurrency(item.amountVal)}
                    </AppText>
                  </TouchableOpacity>

                  {onDeleteExpense ? (
                    <TouchableOpacity
                      onPress={() => onDeleteExpense(item)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.deleteBtn}
                      accessibilityLabel="Delete expense"
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </AnimatedStackItem>
            ))}

            {/* See More / Show Less Button */}
            {filtered.length > INITIAL_LIMIT && (
              <TouchableOpacity
                onPress={handleToggleExpand}
                style={styles.moreBtn}
                activeOpacity={0.75}
              >
                <View style={styles.moreBtnContent}>
                  <AppText
                    variant="caption"
                    weight="600"
                    color={brandColor}
                  >
                    {expanded
                      ? 'Show Less'
                      : `+${overflowCount} more transaction${overflowCount !== 1 ? 's' : ''} · See More`}
                  </AppText>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={brandColor}
                  />
                </View>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    flex: 1,
  },
  headerContainer: {
    marginBottom: Spacing.sm,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
  },
  countBadge: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  countText: {
    fontSize: 11,
  },
  monthDropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  timePillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  timePillActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  timePillText: {
    fontSize: 11.5,
    lineHeight: 15,
    textAlign: 'center',
    includeFontPadding: false,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 2,
    paddingHorizontal: 2,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    paddingVertical: 10,
    gap: 10,
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  transactionMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  deleteBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    lineHeight: 17,
  },
  subtitle: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  amount: {
    fontSize: 14,
    textAlign: 'right',
  },
  moreBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 2,
    marginBottom: 8,
  },
  moreBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
