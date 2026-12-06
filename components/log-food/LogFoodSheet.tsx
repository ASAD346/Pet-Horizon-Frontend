import { getErrorMessage } from '@/lib/api/errors';
import { ScheduleAssigneeField } from '@/components/schedule/ScheduleAssigneeField';
import {
    addMinutesToTimeHHmm,
    dateToTimeHHmm,
    DEFAULT_REMINDER_MINUTES,
    defaultFeedingTimeDate,
    mealTypeOptionsForSpecies,
    pickDefaultUnit,
    unitOptionsForSpecies,
} from '@/lib/feeding/feedingForm';
import { log } from '@/lib/log';
import { LOG_SHEET_THEMES } from '@/lib/log/logSheetThemes';
import {
  createDefaultScheduleDate,
  validateScheduleDate,
  validateFutureSchedule,
} from '@/lib/schedule/scheduleDate';
import { fetchPetPermissions } from '@/services/schedules/feedingApi';
import React, { useCallback, useEffect, useState } from 'react';
import { View, Switch, StyleSheet } from 'react-native';
import { useToast } from '@/hooks/useToast';
import { AppText } from '@/components/ui/AppText';
import { SkeletonChipGrid } from '@/components/ui/skeletons';
import { FormSheetShell } from '../sheets';
import { FeedingEntryCard } from '../schedule/entries/FeedingEntryCard';
import type { FeedingEntryState } from '@/lib/schedule/types';
import { saveScheduleEntry } from '@/lib/schedule/saveScheduleEntry';
import { getPetPermissionCache } from '@/lib/pet/petPermissionCache';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';

const FOOD_THEME = LOG_SHEET_THEMES.food;

interface LogFoodSheetProps {
  visible: boolean;
  onClose: () => void;
  petId: string | null;
  token: string | null;
  onSaved?: (saved?: any, entry?: FeedingEntryState) => void;
  initialEntry?: FeedingEntryState | null;
  mealTypeOptions?: { value: string; label: string }[];
  unitOptions?: { value: string; label: string }[];
  hasPermission?: boolean;
  /** 'log' records a meal now; 'schedule' only creates/updates a feeding schedule. */
  mode?: 'log' | 'schedule';
}

export function LogFoodSheet({
  visible,
  onClose,
  petId,
  token,
  onSaved,
  initialEntry,
  mealTypeOptions: propsMealTypeOptions,
  unitOptions: propsUnitOptions,
  hasPermission = true,
  mode = 'log',
}: LogFoodSheetProps) {
  const { canEdit, loading: permissionsLoading } = usePermissionGuard(petId, 'feeding');
  const resolvedReadOnly = !hasPermission || !canEdit;
  const isScheduleMode = mode === 'schedule';

  // In schedule mode the backend requires a future time. Default to the next
  // full hour instead of "now" so creating a schedule never fails validation.
  const defaultFeedingTimeForMode = () => {
    if (!isScheduleMode) return defaultFeedingTimeDate();
    const next = new Date();
    next.setMinutes(0, 0, 0);
    next.setHours(next.getHours() + 1);
    return next;
  };

  const [mealTypeOptions, setMealTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [unitOptions, setUnitOptions] = useState<{ value: string; label: string }[]>([]);
  const [featuresLoading, setFeaturesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [repeatDaily, setRepeatDaily] = useState(true);
  const { showToast, showErrorToast } = useToast();

  const [entry, setEntry] = useState<FeedingEntryState>(() => (initialEntry ? { ...initialEntry } : {
    id: 'draft',
    mealType: '',
    amount: '1',
    unit: '',
    feedingTime: defaultFeedingTimeForMode(),
    scheduleDate: createDefaultScheduleDate('single'),
    reminderMinutes: DEFAULT_REMINDER_MINUTES,
    notificationsOn: true,
    notes: '',
  }));

  const resetForm = useCallback(() => {
    setRepeatDaily(true);
    if (initialEntry) {
      setEntry({ ...initialEntry });
    } else {
      setEntry({
        id: 'draft',
        mealType: '',
        amount: '1',
        unit: '',
        feedingTime: defaultFeedingTimeForMode(),
        scheduleDate: createDefaultScheduleDate('single'),
        reminderMinutes: DEFAULT_REMINDER_MINUTES,
        notificationsOn: true,
        notes: '',
      });
    }
  }, [initialEntry, isScheduleMode]);

  const loadSpeciesFeatures = useCallback(async () => {
    if (propsMealTypeOptions?.length && propsUnitOptions?.length) {
      setMealTypeOptions(propsMealTypeOptions);
      setUnitOptions(propsUnitOptions);
      setEntry((prev) => {
        const mealVal = prev.mealType || initialEntry?.mealType || (propsMealTypeOptions[0]?.value ?? '');
        const unitVal = prev.unit || initialEntry?.unit || propsUnitOptions[0]?.value || '';
        return {
          ...prev,
          mealType: mealVal,
          unit: unitVal,
        };
      });
      setFeaturesLoading(false);
      return;
    }

    if (!petId || !token) {
      setMealTypeOptions([]);
      setUnitOptions([]);
      log.warn('LogFood', 'Cannot load species features — missing pet or token', {
        petId,
        hasToken: Boolean(token),
      });
      return;
    }

    const cacheKey = `${token}:${petId}`;
    const cachedPermissions = getPetPermissionCache(cacheKey);
    if (cachedPermissions) {
      const features = cachedPermissions.speciesFeatures;
      const mealOptions = mealTypeOptionsForSpecies(features?.mealTypes ?? []);
      const unitOpts = unitOptionsForSpecies(features?.inventoryUnits ?? []);

      setMealTypeOptions(mealOptions);
      setUnitOptions(unitOpts);
      setEntry((prev) => {
        const mealVal = prev.mealType || initialEntry?.mealType || (mealOptions[0]?.value ?? '');
        const unitVal = prev.unit || initialEntry?.unit || pickDefaultUnit(features?.inventoryUnits ?? []);
        return {
          ...prev,
          mealType: mealVal,
          unit: unitVal,
        };
      });
      setFeaturesLoading(false);
      return;
    }

    try {
      const perms = await fetchPetPermissions(token, petId);
      const features = perms.speciesFeatures;
      const mealOptions = mealTypeOptionsForSpecies(features?.mealTypes ?? []);
      const unitOpts = unitOptionsForSpecies(features?.inventoryUnits ?? []);

      setMealTypeOptions(mealOptions);
      setUnitOptions(unitOpts);
      setEntry((prev) => {
        const mealVal = prev.mealType || initialEntry?.mealType || (mealOptions[0]?.value ?? '');
        const unitVal = prev.unit || initialEntry?.unit || pickDefaultUnit(features?.inventoryUnits ?? []);
        return {
          ...prev,
          mealType: mealVal,
          unit: unitVal,
        };
      });
    } catch (e) {
      setMealTypeOptions([]);
      setUnitOptions([]);
      showErrorToast(getErrorMessage(e));
      log.fail('LogFood', 'Load species features failed', getErrorMessage(e));
    } finally {
      setFeaturesLoading(false);
    }
  }, [petId, token, propsMealTypeOptions, propsUnitOptions, initialEntry, showErrorToast]);

  useEffect(() => {
    if (visible) {
      setSaving(false);
      resetForm();
      loadSpeciesFeatures();
    } else {
      setSaving(false);
    }
  }, [visible, resetForm, loadSpeciesFeatures]);

  const handleSave = async () => {
    if (!canEdit) {
      showToast("Read-only access: You cannot modify this entry.");
      return;
    }
    if (saving) return;
    if (!petId || !token) {
      showErrorToast('Add a pet before saving a feeding schedule.');
      return;
    }
    if (!entry.mealType) {
      showErrorToast('Select a meal type.');
      return;
    }
    if (!entry.unit) {
      showErrorToast('Select a unit.');
      return;
    }
    if (!entry.amount.trim()) {
      showErrorToast('Enter an amount.');
      return;
    }
    const isEdit = Boolean(entry.scheduleId);
    const allowPastOrPresent = isScheduleMode ? false : !isEdit;
    const dateError = validateFutureSchedule(entry.scheduleDate, entry.feedingTime, isEdit, allowPastOrPresent);
    if (dateError) {
      showErrorToast(dateError);
      return;
    }

    const timeHHmm = dateToTimeHHmm(entry.feedingTime);

    setSaving(true);
    try {
      const entryToSave = {
        ...entry,
        scheduleDate: isEdit
          ? entry.scheduleDate
          : (isScheduleMode
            ? entry.scheduleDate
            : (repeatDaily ? createDefaultScheduleDate('ongoing') : createDefaultScheduleDate('single'))),
      };
      const shouldComplete = !isScheduleMode && !isEdit;
      const saved = await saveScheduleEntry(token, petId, 'feeding', entryToSave, {
        isCompleted: shouldComplete,
        allowPastOrPresent: isScheduleMode ? false : (allowPastOrPresent || shouldComplete),
      });
      log.ok('LogFood', isEdit ? 'Feeding schedule updated' : (isScheduleMode ? 'Feeding schedule created' : 'Feeding logged'), { mealType: entry.mealType, time: timeHHmm, unit: entry.unit });
      showToast(
        isEdit
          ? 'Feeding schedule updated successfully!'
          : isScheduleMode
          ? 'Feeding schedule created successfully!'
          : (repeatDaily ? 'Meal logged & daily schedule created!' : 'Meal logged successfully!'),
      );
      setSaving(false);
      onSaved?.(saved, entryToSave);
      onClose();
    } catch (e) {
      setSaving(false);
      showErrorToast(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (permissionsLoading) {
    return (
      <FormSheetShell
        visible={visible}
        onClose={onClose}
        title={entry.scheduleId ? 'Edit Feeding' : 'Log Food'}
        subtitle="Schedule meals & feeding reminders"
        icon={FOOD_THEME.icon}
        accentColor={FOOD_THEME.color}
        accentBg={FOOD_THEME.bg}
        saveLabel={undefined}
        onSave={undefined}
        saving={false}
        error={null}
        isReadOnly={true}
        isLoading={true}
        compact
      >
        <View style={{ padding: 16, gap: 16 }}>
          <Skeleton width="40%" height={16} />
          <Skeleton width="100%" height={48} borderRadius={8} />
          <Skeleton width="30%" height={16} style={{ marginTop: 8 }} />
          <Skeleton width="100%" height={48} borderRadius={8} />
        </View>
      </FormSheetShell>
    );
  }

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title={entry.scheduleId ? 'Edit Feeding' : isScheduleMode ? 'Add Feeding Schedule' : 'Log Food'}
      subtitle={
        entry.scheduleId
          ? 'Update scheduled meal & reminders'
          : isScheduleMode
          ? 'Choose meal, portion, time and schedule dates'
          : 'Log pet meal & optionally repeat daily'
      }
      icon={FOOD_THEME.icon}
      accentColor={FOOD_THEME.color}
      accentBg={FOOD_THEME.bg}
      saveLabel={
        resolvedReadOnly
          ? undefined
          : entry.scheduleId
          ? 'Save Changes'
          : isScheduleMode
          ? 'Create Schedule'
          : repeatDaily
          ? 'Log & Schedule Daily'
          : 'Log Meal Now'
      }
      onSave={handleSave}
      saving={saving}
      saveDisabled={featuresLoading || !entry.mealType || !entry.unit || resolvedReadOnly}
      isReadOnly={resolvedReadOnly}
      compact
    >
      {featuresLoading ? (
        <SkeletonChipGrid count={4} />
      ) : (
        <>
          <FeedingEntryCard
            entry={entry}
            index={0}
            accentColor={FOOD_THEME.color}
            accentBg={FOOD_THEME.bg}
            mealTypeOptions={mealTypeOptions}
            unitOptions={unitOptions}
            canRemove={false}
            embeddedInSheet
            hideScheduleDate={!entry.scheduleId && !isScheduleMode}
            onChange={setEntry}
            onRemove={() => {}}
          />

          <ScheduleAssigneeField
            petId={petId}
            value={entry.assignedToUserId ?? entry.rawItem?.assignedToUserId ?? null}
            onChange={(userId) => setEntry((prev) => ({ ...prev, assignedToUserId: userId }))}
            disabled={resolvedReadOnly}
          />

          {!entry.scheduleId && !isScheduleMode ? (
            <View style={styles.scheduleOptionCard}>
              <View style={styles.scheduleOptionText}>
                <AppText variant="body" weight="700" color="#1E293B">
                  Repeat daily
                </AppText>
                <AppText variant="caption" color="#64748B">
                  Also schedule this meal for tomorrow and upcoming days
                </AppText>
              </View>
              <Switch
                value={repeatDaily}
                onValueChange={setRepeatDaily}
                trackColor={{ false: '#E2E8F0', true: '#D9EDE2' }}
                thumbColor={repeatDaily ? '#2D9D6E' : '#94A3B8'}
              />
            </View>
          ) : null}
        </>
      )}
    </FormSheetShell>
  );
}

const styles = StyleSheet.create({
  scheduleOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    
    borderColor: '#E1D7C7',
    padding: 14,
    marginTop: 8,
    marginBottom: 16,
    gap: 12,
  },
  scheduleOptionText: {
    flex: 1,
    gap: 2,
  },
});
