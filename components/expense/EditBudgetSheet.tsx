import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, Switch, TouchableOpacity, TextInput, Platform, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import {
  FormSheetShell,
  FormSegmentedControl,
} from '@/components/sheets';
import { SheetColors } from '../sheets/sheetUi';
import { Spacing } from '@/constants/theme';
import { getErrorMessage } from '@/lib/api/errors';
import { setBudget, updateBudget } from '@/services/expense/expenseApi';
import { useLocalization } from '@/hooks/useLocalization';
import { useToast } from '@/hooks/useToast';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/pet/birthdayUtils';

interface EditBudgetSheetProps {
  visible: boolean;
  petId: string | null;
  token: string | null;
  budgetId?: string;
  currentLimit?: number;
  periodType?: 'weekly' | 'monthly';
  onClose: () => void;
  onSaved: (savedPeriod?: 'weekly' | 'monthly') => void;
  isPremium?: boolean;
  periodStart?: string;
  periodEnd?: string;
  autoRenew?: boolean;
}

export function EditBudgetSheet({
  visible,
  petId,
  token,
  budgetId,
  currentLimit,
  periodType: initialPeriodType = 'weekly',
  onClose,
  onSaved,
  periodStart,
  periodEnd,
  autoRenew: initialAutoRenew = true,
}: EditBudgetSheetProps) {
  const { currency, currencySymbol, convertToDisplay, convertToBase } = useLocalization();
  const { canEdit, loading: permissionsLoading } = usePermissionGuard(petId, 'expenses');
  const resolvedReadOnly = !canEdit;

  const [amount, setAmount] = useState('');
  const [periodType, setPeriodType] = useState<'weekly' | 'monthly'>(initialPeriodType);
  const [autoRenew, setAutoRenew] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAmountFocused, setIsAmountFocused] = useState(false);
  const amountRef = useRef<TextInput>(null);
  const { showToast } = useToast();

  useEffect(() => {
    if (visible) {
      setAmount(
        currentLimit != null && currentLimit > 0
          ? String(Number(convertToDisplay(currentLimit).toFixed(2)))
          : ''
      );
      setPeriodType(initialPeriodType);
      setAutoRenew(initialAutoRenew ?? true);
      setError(null);
    }
  }, [visible, currentLimit, initialPeriodType, initialAutoRenew, convertToDisplay]);

  const handleSave = async () => {
    if (!canEdit) {
      showToast('Read-only access: You cannot modify this entry.');
      return;
    }
    if (saving || resolvedReadOnly) return;
    if (!token || !petId) return;
    const limit = Number(amount);
    if (!limit || Number.isNaN(limit) || limit <= 0) {
      setError('Please enter a valid budget limit amount.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const baseLimit = Number(convertToBase(limit).toFixed(4));
      if (budgetId) {
        await updateBudget(token, budgetId, { amountLimit: baseLimit, periodType, autoRenew });
      } else {
        await setBudget(token, { petId, amountLimit: baseLimit, periodType, autoRenew });
      }
      showToast('Budget configured successfully!');
      onSaved(periodType);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title={budgetId ? 'Edit Budget' : 'Set Budget'}
      subtitle="Configure your pet spending limit"
      icon="wallet-outline"
      saveLabel={resolvedReadOnly ? undefined : 'Save Budget'}
      onSave={handleSave}
      saving={saving}
      saveDisabled={resolvedReadOnly || !amount}
      error={error}
      isReadOnly={resolvedReadOnly}
      compact
    >
      <View style={styles.formContainer}>
        {periodStart && periodEnd ? (
          <View style={styles.activePeriodBox}>
            <Ionicons name="calendar-outline" size={13} color="#8A8178" />
            <AppText variant="caption" weight="500" color="#8A8178">
              Active period: {formatDate(periodStart)} – {formatDate(periodEnd)}
            </AppText>
          </View>
        ) : null}

        {/* Period Card */}
        <View style={styles.sectionCard}>
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
            Budget cycle
          </AppText>
          <FormSegmentedControl
            label="Frequency"
            options={[
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
            selected={periodType}
            onSelect={(val) => setPeriodType(val as 'weekly' | 'monthly')}
          />
        </View>

        {/* Limit Amount Card */}
        <View style={styles.sectionCard}>
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
            Budget limit ({currency}) <AppText variant="caption" weight="600" color="#C07A72">*</AppText>
          </AppText>
          <Pressable
            onPress={() => amountRef.current?.focus()}
            style={[
              styles.amountField,
              isAmountFocused && { borderBottomColor: '#2D9D6E' },
            ]}
          >
            <AppText
              variant="h2"
              weight="700"
              color={isAmountFocused ? '#2D9D6E' : '#8A8178'}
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
              placeholder="e.g. 250"
              placeholderTextColor={SheetColors.placeholder}
              onFocus={() => setIsAmountFocused(true)}
              onBlur={() => setIsAmountFocused(false)}
              editable={!resolvedReadOnly}
            />
          </Pressable>

          {!resolvedReadOnly ? (
            <View style={styles.quickAddRow}>
              {[50, 100, 250].map((delta) => (
                <TouchableOpacity
                  key={delta}
                  style={styles.quickAddPill}
                  activeOpacity={0.75}
                  onPress={() => {
                    const currentVal = Number(amount) || 0;
                    setAmount(String(currentVal + delta));
                  }}
                >
                  <AppText variant="caption" weight="700" color="#2D9D6E">
                    +{currencySymbol}{delta}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>

        {/* Auto-renew card */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setAutoRenew(!autoRenew)}
          disabled={resolvedReadOnly}
          style={styles.autoRenewCard}
        >
          <View style={styles.autoRenewIconBadge}>
            <Ionicons
              name="refresh"
              size={18}
              color={autoRenew ? '#2D9D6E' : '#A39A8E'}
            />
          </View>

          <View style={styles.autoRenewTextCol}>
            <AppText variant="bodySmall" weight="700" color="#2B2A28">
              Auto-renew budget
            </AppText>
            <AppText
              variant="caption"
              weight="500"
              color="#8A8178"
              style={styles.autoRenewSub}
            >
              {autoRenew
                ? `Resets every ${periodType === 'weekly' ? 'week' : 'month'} automatically`
                : 'One-time budget — expires after this period'}
            </AppText>
          </View>

          <Switch
            value={autoRenew}
            onValueChange={setAutoRenew}
            trackColor={{ false: '#E3DED4', true: 'rgba(45, 157, 110, 0.35)' }}
            thumbColor={autoRenew ? '#2D9D6E' : '#FFFFFF'}
            ios_backgroundColor="#E3DED4"
            disabled={resolvedReadOnly}
          />
        </TouchableOpacity>
      </View>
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
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  quickAddPill: {
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  activePeriodBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 0,
    paddingVertical: 2,
  },
  autoRenewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 0,
    paddingVertical: 10,
  },
  autoRenewIconBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoRenewTextCol: {
    flex: 1,
    gap: 2,
  },
  autoRenewSub: {
    lineHeight: 15,
  },
});
