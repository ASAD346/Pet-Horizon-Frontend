import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Platform,
  Pressable,
  TouchableOpacity,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { SheetColors } from '../sheets/sheetUi';
import { Spacing } from '../../constants/theme';
import { API_EXPENSE_CATEGORIES } from '@/lib/expense/expenseMappers';
import { getErrorMessage } from '@/lib/api/errors';
import { createExpense, updateExpense } from '@/services/expense/expenseApi';
import { useLocalization } from '@/hooks/useLocalization';
import { FormSheetShell, FormTextInput, useAppThemeColor } from '../sheets';
import { useToast } from '@/hooks/useToast';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';

import type { ApiExpense } from '@/types/expense';

interface AddExpenseViewProps {
  visible: boolean;
  petId?: string | null;
  token?: string | null;
  onClose: () => void;
  onSaved?: (expense: ApiExpense, budgetStatus?: any) => void;
  onDelete?: () => void;
  isPremium?: boolean;
  initialExpense?: ApiExpense | null;
  hasBudget?: boolean;
  budgetRemaining?: number;
  onUpdateBudgetPress?: () => void;
}

const CATEGORY_ITEMS: {
  value: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
  bg: string;
}[] = [
  { value: 'food', label: 'Food', icon: 'silverware-fork-knife', color: '#16A34A', bg: '#DCFCE7' },
  { value: 'vet', label: 'Vet & Health', icon: 'medical-bag', color: '#2563EB', bg: '#DBEAFE' },
  { value: 'grooming', label: 'Grooming', icon: 'content-cut', color: '#9333EA', bg: '#F3E8FF' },
  { value: 'medicine', label: 'Medicine', icon: 'pill', color: '#EA580C', bg: '#FFEDD5' },
  { value: 'accessories', label: 'Accessories', icon: 'tag-heart', color: '#E11D48', bg: '#FFE4E6' },
  { value: 'training', label: 'Training', icon: 'school', color: '#4F46E5', bg: '#EEF2FF' },
  { value: 'boarding', label: 'Boarding', icon: 'home-heart', color: '#0D9488', bg: '#CCFBF1' },
  { value: 'other', label: 'Other', icon: 'dots-horizontal', color: '#475569', bg: '#F1F5F9' },
];

export function AddExpenseView({
  visible,
  petId,
  token,
  onClose,
  onSaved,
  onDelete,
  isPremium = false,
  initialExpense = null,
  hasBudget = false,
  budgetRemaining,
  onUpdateBudgetPress,
}: AddExpenseViewProps) {
  const { currencySymbol, convertToDisplay, convertToBase, formatCurrency } = useLocalization();
  const { showToast } = useToast();
  const isEdit = Boolean(initialExpense?._id);

  const { canEdit, loading: permissionsLoading } = usePermissionGuard(petId, 'expenses');
  const resolvedReadOnly = !canEdit;

  const [category, setCategory] = useState<string>('food');
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [balanceAlert, setBalanceAlert] = useState<{ title: string; message: string } | null>(null);

  const amountRef = useRef<TextInput>(null);
  const { accentColor } = useAppThemeColor();
  const [activeField, setActiveField] = useState<'amount' | 'merchant' | 'note' | null>(null);

  const handleSubmit = async () => {
    if (!canEdit) {
      showToast('Read-only access: You cannot modify this entry.');
      return;
    }
    if (saving || resolvedReadOnly) return;
    if (!petId || !token) {
      setError('Select a pet before adding an expense.');
      return;
    }
    if (!category) {
      setError('Select a category.');
      return;
    }
    const value = Number(amount.replace(',', '.'));
    if (!value || Number.isNaN(value) || value <= 0) {
      setError('Enter a valid amount.');
      return;
    }

    const baseAmount = Number(convertToBase(value).toFixed(4));
    if (hasBudget && budgetRemaining !== undefined) {
      const availableBase =
        Math.max(0, budgetRemaining) +
        (isEdit && initialExpense?.amount ? Number(initialExpense.amount) : 0);

      if (availableBase <= 0.005) {
        setBalanceAlert({
          title: 'Wallet Balance Empty',
          message:
            'Your wallet balance is 0. Please update your budget first before making a new transaction.',
        });
        return;
      }

      if (baseAmount - availableBase > 0.01) {
        setBalanceAlert({
          title: 'Insufficient Wallet Balance',
          message: `This transaction (${formatCurrency(baseAmount)}) exceeds your remaining wallet balance (${formatCurrency(availableBase)}). Please update your budget or enter a smaller amount.`,
        });
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

      const data = isEdit && initialExpense?._id
        ? null
        : await createExpense(token, {
            petId,
            category: category ?? 'other',
            amount: baseAmount,
            note: [merchant.trim(), note.trim()].filter(Boolean).join(' — ') || undefined,
            date: localDate,
          });

      if (isEdit && initialExpense?._id) {
        const saved = await updateExpense(token, initialExpense._id, {
          amount: baseAmount,
          category: category ?? 'other',
          note: [merchant.trim(), note.trim()].filter(Boolean).join(' — '),
          date: localDate,
        });
        showToast('Expense updated successfully!');
        onSaved?.(saved);
      } else if (data) {
        showToast('Expense added successfully!');
        onSaved?.(data.expense, data.budgetStatus);
      }

      setAmount('');
      setMerchant('');
      setNote('');
      setCategory('food');
      setError(null);
    } catch (err) {
      const errMsg = getErrorMessage(err);
      setError(errMsg);
      showToast(`Failed to add expense: ${errMsg}`);
    } finally {
      setSaving(false);
    }
  };

  React.useEffect(() => {
    if (!visible) return;
    if (initialExpense) {
      setAmount(
        initialExpense.amount != null
          ? String(Number(convertToDisplay(initialExpense.amount).toFixed(2)))
          : ''
      );
      setCategory(initialExpense.category || 'food');

      const explicitMerchant = (initialExpense as any).merchant || (initialExpense as any).vendor || '';
      const rawNote = (initialExpense.note || '').trim();

      if (explicitMerchant) {
        setMerchant(String(explicitMerchant));
        setNote(rawNote);
      } else if (rawNote.includes(' — ')) {
        const idx = rawNote.indexOf(' — ');
        setMerchant(rawNote.slice(0, idx).trim());
        setNote(rawNote.slice(idx + 3).trim());
      } else if (rawNote) {
        setMerchant(rawNote);
        setNote('');
      } else {
        setMerchant('');
        setNote('');
      }
      setError(null);
    } else {
      setAmount('');
      setMerchant('');
      setNote('');
      setCategory('food');
      setError(null);
    }
  }, [visible, initialExpense]);

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title={isEdit ? 'Edit Expense' : 'Add Expense'}
      subtitle={isEdit ? 'Update this expense' : "Track your pet's daily spending"}
      icon="wallet-outline"
      saveLabel={resolvedReadOnly ? undefined : isEdit ? 'Save Changes' : 'Save Expense'}
      onSave={handleSubmit}
      saving={saving}
      saveDisabled={saving || !amount || resolvedReadOnly}
      error={error}
      isReadOnly={resolvedReadOnly}
      onDelete={isEdit && !resolvedReadOnly ? onDelete : undefined}
      compact
    >
      <View style={styles.formContainer}>
        {/* Category Card (only when adding a new expense) */}
        {!isEdit ? (
          <View style={styles.sectionCard}>
            <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
              Category <AppText variant="caption" weight="600" color="#C07A72">*</AppText>
            </AppText>
            <View style={styles.categoryGrid}>
              {CATEGORY_ITEMS.map((item) => {
                const isSelected = category === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[styles.chipCard, isSelected && styles.chipCardActive]}
                    onPress={() => setCategory(item.value)}
                    activeOpacity={0.7}
                    disabled={resolvedReadOnly}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={isSelected ? '#2D9D6E' : '#8A8178'}
                    />
                    <AppText
                      variant="caption"
                      weight={isSelected ? '700' : '500'}
                      color={isSelected ? '#2D9D6E' : '#6B6257'}
                      style={styles.chipText}
                    >
                      {item.label}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Amount Card */}
        <View style={styles.sectionCard}>
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
            Amount <AppText variant="caption" weight="600" color="#C07A72">*</AppText>
          </AppText>
          <Pressable
            onPress={() => amountRef.current?.focus()}
            style={[
              styles.amountField,
              activeField === 'amount' && { borderBottomColor: '#2D9D6E' },
            ]}
          >
            <AppText
              variant="h2"
              weight="700"
              color={activeField === 'amount' ? '#2D9D6E' : '#8A8178'}
              style={styles.currency}
            >
              {currencySymbol}
            </AppText>
            <TextInput
              ref={amountRef}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor={SheetColors.placeholder}
              onFocus={() => setActiveField('amount')}
              onBlur={() => setActiveField(null)}
              editable={!resolvedReadOnly}
            />
          </Pressable>
        </View>

        {/* Merchant & Notes Card */}
        <View style={styles.sectionCard}>
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
            Details & notes
          </AppText>

          <FormTextInput
            label="Store or Vendor"
            value={merchant}
            onChangeText={setMerchant}
            placeholder="e.g. PetSmart, Vet Clinic, Chewy"
          />

          <FormTextInput
            label="Notes"
            value={note}
            onChangeText={setNote}
            placeholder="Optional details..."
            multiline
          />
        </View>
      </View>

      <AppConfirmModal
        visible={Boolean(balanceAlert)}
        title={balanceAlert?.title ?? 'Insufficient Balance'}
        message={balanceAlert?.message ?? ''}
        confirmLabel={onUpdateBudgetPress ? 'Update Budget' : 'OK'}
        cancelLabel="Cancel"
        variant="warning"
        onConfirm={() => {
          setBalanceAlert(null);
          if (onUpdateBudgetPress) {
            onClose();
            onUpdateBudgetPress();
          }
        }}
        onCancel={() => setBalanceAlert(null)}
      />
    </FormSheetShell>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    gap: 14,
  },
  sectionCard: {
    backgroundColor: 'transparent',
    gap: 10,
  },
  sectionHeader: {
    marginBottom: -2,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipCard: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  chipCardActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  chipText: {
    fontSize: 12,
  },
  amountField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
    paddingHorizontal: 2,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    gap: Spacing.xs,
  },
  currency: {
    fontSize: 22,
    lineHeight: 28,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: '#2B2A28',
    padding: 0,
  },
});
