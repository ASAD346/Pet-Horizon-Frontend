import { AuthInfoBanner } from '@/components/auth/AuthInfoBanner';
import { useToast } from '@/hooks/useToast';
import { SheetOptionPicker } from '@/components/sheets';
import { useActivePet } from '@/hooks/useActivePet';
import { useAuth } from '@/hooks/useAuth';
import { useBudget } from '@/hooks/useBudget';
import { useExpenses } from '@/hooks/useExpenses';
import { useLocalization } from '@/hooks/useLocalization';
import { useTimezone } from '@/hooks/useTimezone';
import { useQueryClient } from '@tanstack/react-query';
import { getExpenseTimestamp, mapExpenseToTransaction } from '@/lib/expense/expenseMappers';
import { formatInTimeZone, parseSafeDate } from '@/lib/timezone';
import { useNotifications } from '@/hooks/useNotifications';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeTheme, Radius, Spacing } from '../../constants/theme';
import { AddExpenseView } from './AddExpenseView';
import { EditBudgetSheet } from './EditBudgetSheet';
import { ExpenseCategoryTiles } from './ExpenseCategoryTiles';
import type { ExpenseTrackerCategory } from './expenseTrackerData';
import type { ExpenseTransaction } from './expenseTrackerData';
import { deleteExpense } from '@/services/expense/expenseApi';
import { getErrorMessage } from '@/lib/api/errors';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import type { ApiExpense } from '@/types/expense';
import { ExpenseTrackerHeader } from './ExpenseTrackerHeader';
import { RecentTransactionsSection } from './RecentTransactionsSection';
import { WeeklySpendingCard } from './WeeklySpendingCard';
import { SkeletonExpenseTracker } from '@/components/ui/skeletons';

interface ExpenseTrackerViewProps {
  onJournalPress?: () => void;
  onNotificationsPress?: () => void;
}

export function ExpenseTrackerView({
  onJournalPress,
  onNotificationsPress,
}: ExpenseTrackerViewProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { clearance: tabBarClearance, fabBottom, fabClearance } = useTabBarLayout();
  const { paddingLeft, paddingRight, tabletConstraintStyle } = useResponsiveLayout();
  const { token, user } = useAuth();
  const { pet, loading: petLoading } = useActivePet(token);
  const {
    canViewExpenses,
    canEditExpenses,
    canViewJournal,
    accessBannerMessage,
  } = usePetPermissions(token, pet, user?._id);
  const { formatCurrency, currency } = useLocalization();
  const { timezone } = useTimezone();
  const queryClient = useQueryClient();

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);

  const monthOptions = useMemo(() => {
    const list: { label: string; value: string }[] = [];
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let joinedMonthStart = currentMonthStart;
    if (user?.createdAt) {
      const parsedJoined = new Date(user.createdAt);
      if (!Number.isNaN(parsedJoined.getTime())) {
        const candidate = new Date(parsedJoined.getFullYear(), parsedJoined.getMonth(), 1);
        if (candidate <= currentMonthStart) {
          joinedMonthStart = candidate;
        }
      }
    }

    for (let i = 0; i < 60; i++) {
      const d = new Date(currentMonthStart.getFullYear(), currentMonthStart.getMonth() - i, 1);
      if (d < joinedMonthStart) break;
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      list.push({ label, value });
    }
    return list;
  }, [user?.createdAt]);

  const selectedMonthLabel = useMemo(() => {
    const match = monthOptions.find((o) => o.value === selectedMonth);
    return match ? match.label : '';
  }, [selectedMonth, monthOptions]);

  const { expenses, loading: expensesLoading, error, reload: reloadExpenses } = useExpenses(
    token,
    pet?._id,
    selectedMonth,
  );
  const { budget, loading: budgetLoading, periodType, setPeriodType, reload: reloadBudget } = useBudget(
    token,
    pet?._id,
    selectedMonth,
  );

  // Reconcile wallet spent & remaining directly from live period expenses when periodStart is in selectedMonth
  // so adding, editing, or deleting an expense never snaps back to a stale server remaining figure.
  const liveBudget = useMemo(() => {
    if (!budget.hasBudget || budget.amountLimit === undefined) {
      return budget;
    }

    const startDay = budget.periodStart
      ? formatInTimeZone(parseSafeDate(budget.periodStart), timezone, 'yyyy-MM-dd')
      : null;
    const endDay = budget.periodEnd
      ? formatInTimeZone(parseSafeDate(budget.periodEnd), timezone, 'yyyy-MM-dd')
      : null;

    const todayDay = formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd');
    const isServerPeriodExpired = Boolean(endDay && endDay < todayDay);

    // If the server period is still in the selected month, use [startDay, endDay].
    // If the server period is expired (e.g. stuck on an older month), roll forward to the current month/week.
    let activeStart = startDay;
    let activeEnd = endDay;

    if (isServerPeriodExpired || !startDay || !endDay) {
      if (budget.periodType === 'monthly') {
        activeStart = `${selectedMonth}-01`;
        activeEnd = `${selectedMonth}-31`;
      } else {
        const now = new Date();
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 6);
        activeStart = formatInTimeZone(weekAgo, timezone, 'yyyy-MM-dd');
        activeEnd = todayDay;
      }
    } else if (!startDay.startsWith(selectedMonth)) {
      return budget;
    }

    const periodSpent = expenses.reduce((sum, item) => {
      const rawDate = item.expenseDate || item.createdAt;
      if (!rawDate) return sum;
      const itemDay = formatInTimeZone(parseSafeDate(rawDate), timezone, 'yyyy-MM-dd');
      if (activeStart && activeEnd && itemDay >= activeStart && itemDay <= activeEnd) {
        return sum + (Number(item.amountVal) || 0);
      }
      return sum;
    }, 0);

    const remaining = Math.max(0, budget.amountLimit - periodSpent);
    const spentPercent =
      budget.amountLimit > 0
        ? Math.min(100, Math.round((periodSpent / budget.amountLimit) * 100))
        : 0;

    return {
      ...budget,
      totalSpent: periodSpent,
      remaining,
      spentPercent,
      status: periodSpent > budget.amountLimit ? 'Over budget' : 'On track',
    };
  }, [budget, expenses, selectedMonth, timezone]);
  const { showErrorToast } = useToast();

  useEffect(() => {
    if (error) {
      showErrorToast(error);
    }
  }, [error, showErrorToast]);

  const { unreadCount } = useNotifications(token);
  const isPremium = user?.premiumStatus === 'premium';
  const brandColor = '#2D9D6E';

  const [category, setCategory] = useState<ExpenseTrackerCategory>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [budgetSheetVisible, setBudgetSheetVisible] = useState(false);
  const [isNewBudget, setIsNewBudget] = useState(false);
  const [addExpenseVisible, setAddExpenseVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ApiExpense | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<ExpenseTransaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleEditExpense = useCallback((item: ExpenseTransaction) => {
    const raw = item.raw ?? ({
      _id: item.id,
      petId: pet?._id ?? '',
      userId: '',
      category: item.category,
      amount: item.amountVal,
      note: item.title,
      expenseDate: item.expenseDate ?? '',
    } as ApiExpense);
    setEditingTransaction(item);
    setEditingExpense(raw);
    setAddExpenseVisible(true);
  }, [pet?._id]);

  const handleConfirmDelete = useCallback(async () => {
    if (!token || !deleteTarget) return;
    const targetId = deleteTarget.id;
    const deletedAmount = Number(deleteTarget.amountVal || 0);
    const expensesKey = ['expenses', pet?._id, selectedMonth, currency];
    const prevExpenses = queryClient.getQueryData(expensesKey);
    queryClient.setQueryData(expensesKey, (prev: ExpenseTransaction[] | undefined) =>
      Array.isArray(prev) ? prev.filter((item) => item.id !== targetId) : prev
    );
    if (pet?._id && deletedAmount > 0) {
      const budgetKeys = [
        ['budget', pet._id, selectedMonth],
        ['budget', pet._id, 'current'],
      ];
      budgetKeys.forEach((bKey) => {
        queryClient.setQueryData(bKey, (prev: any[] | undefined) => {
          if (!Array.isArray(prev)) return prev;
          return prev.map((b) => {
            const nextSpent = Math.max(0, Number(b.totalSpent || 0) - deletedAmount);
            const nextRemaining = Math.max(0, Number(b.amountLimit || 0) - nextSpent);
            return {
              ...b,
              totalSpent: nextSpent,
              remaining: nextRemaining,
              isOverBudget: nextRemaining <= 0 && nextSpent > Number(b.amountLimit || 0),
            };
          });
        });
      });
    }
    setDeleteTarget(null);
    try {
      await deleteExpense(token, targetId);
      void Promise.all([reloadExpenses(), reloadBudget()]);
    } catch (err) {
      if (prevExpenses !== undefined) {
        queryClient.setQueryData(expensesKey, prevExpenses);
      }
      showErrorToast(getErrorMessage(err));
    }
  }, [token, deleteTarget, pet?._id, selectedMonth, currency, queryClient, reloadExpenses, reloadBudget, showErrorToast]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([reloadExpenses(), reloadBudget()]);
    setRefreshing(false);
  };

  const isInitialLoading = petLoading && !pet;
  const showExpenseContent = canViewExpenses || isInitialLoading;

  return (
    <View style={styles.safeArea}>
      <ExpenseTrackerHeader
        notificationCount={unreadCount}
        onJournalPress={canViewJournal ? onJournalPress : undefined}
        onNotificationsPress={onNotificationsPress}
        showJournal={canViewJournal}
        isPremium={isPremium}
        topInset={insets.top}
        selectedMonthLabel={selectedMonthLabel}
        onDatePress={() => setMonthPickerVisible(true)}
      />

      <View style={[styles.mainContainer, { paddingLeft, paddingRight }, tabletConstraintStyle]}>
        {!petLoading && !pet ? (
          <AuthInfoBanner message="Add a pet from the Home tab to start tracking their expenses and budget." />
        ) : null}

        {pet && !canViewExpenses && !isInitialLoading ? (
          <AuthInfoBanner message="You don't have access to this pet's expenses. Ask the owner to update your permissions." />
        ) : null}

        {accessBannerMessage && canViewExpenses ? (
          <AuthInfoBanner message={accessBannerMessage} />
        ) : null}

        {showExpenseContent ? (
          <>
            <View style={styles.fixedTopSection}>
              <WeeklySpendingCard
                periodLabel={liveBudget.periodLabel}
                limitLabel={liveBudget.hasBudget && liveBudget.amountLimit !== undefined ? formatCurrency(liveBudget.amountLimit) : 'No budget set'}
                spentPercent={liveBudget.spentPercent}
                remainingLabel={liveBudget.hasBudget && liveBudget.remaining !== undefined ? `${formatCurrency(Math.max(0, liveBudget.remaining))} left` : 'Tap Set to add budget'}
                status={liveBudget.status}
                hasBudget={liveBudget.hasBudget}
                loading={budgetLoading || isInitialLoading}
                isPremium={isPremium}
                petName={pet?.name}
                petAvatar={(pet as any)?.profilePicture || (pet as any)?.avatar}
                onEditPress={canEditExpenses ? (isNew) => {
                  setIsNewBudget(!!isNew);
                  setBudgetSheetVisible(true);
                } : undefined}
                periodStart={budget.periodStart}
                periodEnd={budget.periodEnd}
              />

              <ExpenseCategoryTiles selected={category} onSelect={setCategory} />
            </View>

            <RecentTransactionsSection
              categoryFilter={category}
              transactions={expenses}
              loading={expensesLoading || isInitialLoading}
              isPremium={isPremium}
              selectedMonthLabel={selectedMonthLabel}
              onMonthPress={() => setMonthPickerVisible(true)}
              onAddExpensePress={() => {
                setEditingTransaction(null);
                setEditingExpense(null);
                setAddExpenseVisible(true);
              }}
              onEditExpense={canEditExpenses ? handleEditExpense : undefined}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={HomeTheme.cardGreen} />
              }
              contentPaddingBottom={fabClearance}
            />
          </>
        ) : null}
      </View>

      {pet && canEditExpenses ? (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: brandColor, bottom: fabBottom }]}
          activeOpacity={0.95}
          onPress={() => {
            setEditingExpense(null);
            setAddExpenseVisible(true);
          }}
        >
          <Ionicons name="add" size={28} color={HomeTheme.white} />
        </TouchableOpacity>
      ) : null}

      {pet && canEditExpenses ? (
        <EditBudgetSheet
          visible={budgetSheetVisible}
          petId={pet?._id ?? null}
          token={token}
          budgetId={isNewBudget ? undefined : budget.budgetId}
          currentLimit={isNewBudget ? undefined : budget.amountLimit}
          periodType={periodType}
          isPremium={isPremium}
          periodStart={isNewBudget ? undefined : budget.periodStart}
          periodEnd={isNewBudget ? undefined : budget.periodEnd}
          autoRenew={isNewBudget ? true : budget.autoRenew}
          onClose={() => setBudgetSheetVisible(false)}
          onSaved={(savedPeriod) => {
            if (savedPeriod) {
              setPeriodType(savedPeriod);
            }
            reloadBudget();
            reloadExpenses();
          }}
        />
      ) : null}

      {pet && canEditExpenses ? (
        <AddExpenseView
          visible={addExpenseVisible}
          petId={pet?._id ?? null}
          token={token}
          isPremium={isPremium}
          initialExpense={editingExpense}
          hasBudget={liveBudget.hasBudget}
          budgetRemaining={liveBudget.remaining}
          onUpdateBudgetPress={() => {
            setIsNewBudget(!budget.hasBudget);
            setBudgetSheetVisible(true);
          }}
          onClose={() => {
            setAddExpenseVisible(false);
            setEditingExpense(null);
            setEditingTransaction(null);
          }}
          onDelete={
            editingTransaction
              ? () => {
                  const target = editingTransaction;
                  setAddExpenseVisible(false);
                  setEditingExpense(null);
                  setEditingTransaction(null);
                  setDeleteTarget(target);
                }
              : undefined
          }
          onSaved={(savedExpense?: ApiExpense) => {
            if (savedExpense && pet?._id) {
              const prevAmount = editingExpense ? Number(editingExpense.amount || 0) : 0;
              const deltaBase = Number(savedExpense.amount || 0) - prevAmount;
              if (deltaBase !== 0) {
                const budgetKeys = [
                  ['budget', pet._id, selectedMonth],
                  ['budget', pet._id, 'current'],
                ];
                budgetKeys.forEach((bKey) => {
                  queryClient.setQueryData(bKey, (prev: any[] | undefined) => {
                    if (!Array.isArray(prev)) return prev;
                    return prev.map((b) => {
                      const nextSpent = Math.max(0, Number(b.totalSpent || 0) + deltaBase);
                      const nextRemaining = Math.max(0, Number(b.amountLimit || 0) - nextSpent);
                      return {
                        ...b,
                        totalSpent: nextSpent,
                        remaining: nextRemaining,
                        isOverBudget: nextRemaining <= 0 && nextSpent > Number(b.amountLimit || 0),
                      };
                    });
                  });
                });
              }

              const mapped = mapExpenseToTransaction(savedExpense, timezone, currency);
              const expensesKey = ['expenses', pet._id, selectedMonth, currency];
              queryClient.setQueryData(expensesKey, (prev: ExpenseTransaction[] | undefined) => {
                const list = Array.isArray(prev) ? prev : [];
                const exists = list.some((x) => x.id === mapped.id);
                const next = exists
                  ? list.map((x) => (x.id === mapped.id ? mapped : x))
                  : [mapped, ...list];
                return next.sort((a, b) => getExpenseTimestamp(b) - getExpenseTimestamp(a));
              });
            }
            setAddExpenseVisible(false);
            setEditingExpense(null);
            setEditingTransaction(null);
            void reloadExpenses();
            void reloadBudget();
          }}
        />
      ) : null}

      <SheetOptionPicker
        visible={monthPickerVisible}
        title="Select Month"
        options={monthOptions}
        selectedValue={selectedMonth}
        onClose={() => setMonthPickerVisible(false)}
        onSelect={(value) => {
          setSelectedMonth(value);
        }}
      />

      <AppConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Expense?"
        message={`Remove "${deleteTarget?.title ?? 'this expense'}"? Totals and budget remaining will update.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  mainContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  fixedTopSection: {
    marginBottom: 2,
  },
  monthSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  monthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
});
