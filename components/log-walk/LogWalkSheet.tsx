import React, { useCallback, useEffect, useState } from 'react';
import { ScheduleAssigneeField } from '@/components/schedule/ScheduleAssigneeField';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/api/errors';
import { log } from '@/lib/log';
import {
  DEFAULT_REMINDER_MINUTES,
} from '@/lib/feeding/feedingForm';
import { LOG_SHEET_THEMES } from '@/lib/log/logSheetThemes';
import {
  dateToTimeHHmm,
  defaultWalkTimeDate,
  parseDurationMinutes,
  WALK_TIME_OPTIONS,
} from '@/lib/walk/walkForm';
import {
  createDefaultScheduleDate,
  validateScheduleDate,
  validateFutureSchedule,
} from '@/lib/schedule/scheduleDate';
import { FormSheetShell } from '../sheets';
import { WalkEntryCard } from '../schedule/entries/WalkEntryCard';
import type { WalkEntryState } from '@/lib/schedule/types';
import { saveScheduleEntry } from '@/lib/schedule/saveScheduleEntry';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';
import { View } from 'react-native';

const WALK_THEME = LOG_SHEET_THEMES.walk;

interface LogWalkSheetProps {
  visible: boolean;
  onClose: () => void;
  petId: string | null;
  token: string | null;
  onSaved?: (saved?: any, entry?: WalkEntryState) => void;
  initialEntry?: WalkEntryState | null;
  isReadOnly?: boolean;
}

export function LogWalkSheet({
  visible,
  onClose,
  petId,
  token,
  onSaved,
  initialEntry,
  isReadOnly = false,
}: LogWalkSheetProps) {
  const { canEdit, loading: permissionsLoading } = usePermissionGuard(petId, 'walks');
  const resolvedReadOnly = isReadOnly || !canEdit;

  const [entry, setEntry] = useState<WalkEntryState>(() => (initialEntry ? { ...initialEntry } : {
    id: 'draft',
    walkTime: WALK_TIME_OPTIONS[0].value,
    duration: '',
    walkClockTime: defaultWalkTimeDate(),
    scheduleDate: createDefaultScheduleDate('single'),
    reminderMinutes: DEFAULT_REMINDER_MINUTES,
    notificationsOn: true,
    notes: '',
  }));

  const resetForm = useCallback(() => {
    if (initialEntry) {
      setEntry({ ...initialEntry });
    } else {
      setEntry({
        id: 'draft',
        walkTime: WALK_TIME_OPTIONS[0].value,
        duration: '',
        walkClockTime: defaultWalkTimeDate(),
        scheduleDate: createDefaultScheduleDate('single'),
        reminderMinutes: DEFAULT_REMINDER_MINUTES,
        notificationsOn: true,
        notes: '',
      });
    }
  }, [initialEntry]);
  const [saving, setSaving] = useState(false);
  const { showToast, showErrorToast } = useToast();

  useEffect(() => {
    if (visible) {
      setSaving(false);
      resetForm();
    } else {
      setSaving(false);
    }
  }, [visible, resetForm]);

  const handleSave = async () => {
    if (!canEdit) {
      showToast("Read-only access: You cannot modify this entry.");
      return;
    }
    if (saving || resolvedReadOnly) return;
    if (!petId || !token) {
      showErrorToast('Add a pet before saving a walk schedule.');
      return;
    }

    const durationMinutes = parseDurationMinutes(entry.duration);
    if (durationMinutes === null) {
      showErrorToast('Enter a valid duration in minutes.');
      return;
    }
    const isEdit = Boolean(entry.scheduleId);
    const dateError = validateFutureSchedule(entry.scheduleDate, entry.walkClockTime, isEdit);
    if (dateError) {
      showErrorToast(dateError);
      return;
    }

    const timeHHmm = dateToTimeHHmm(entry.walkClockTime);

    setSaving(true);
    try {
      const saved = await saveScheduleEntry(token, petId, 'walk', entry);
      const isEdit = Boolean(entry.scheduleId);
      log.ok('LogWalk', isEdit ? 'Walk schedule updated' : 'Walk schedule saved', { walkTime: entry.walkTime, time: timeHHmm, duration: durationMinutes });
      showToast(isEdit ? 'Walk schedule updated successfully!' : 'Walk schedule created successfully!');
      setSaving(false);
      onSaved?.(saved, entry);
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
        title={entry.scheduleId ? 'Edit Walk' : 'Log Walk'}
        subtitle="Schedule outdoor walks & exercise reminders"
        icon={WALK_THEME.icon}
        accentColor={WALK_THEME.color}
        accentBg={WALK_THEME.bg}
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
      title={entry.scheduleId ? 'Edit Walk' : 'Log Walk'}
      subtitle="Schedule outdoor walks & exercise reminders"
      icon={WALK_THEME.icon}
      accentColor={WALK_THEME.color}
      accentBg={WALK_THEME.bg}
      saveLabel={resolvedReadOnly ? undefined : (entry.scheduleId ? 'Save Changes' : 'Save Walk')}
      onSave={handleSave}
      saving={saving}
      isReadOnly={resolvedReadOnly}
      compact
    >
      <WalkEntryCard
        entry={entry}
        index={0}
        accentColor={WALK_THEME.color}
        accentBg={WALK_THEME.bg}
        canRemove={false}
        embeddedInSheet
        onChange={setEntry}
        onRemove={() => {}}
      />
      <ScheduleAssigneeField
        petId={petId}
        value={entry.assignedToUserId ?? entry.rawItem?.assignedToUserId ?? null}
        onChange={(userId) => setEntry((prev) => ({ ...prev, assignedToUserId: userId }))}
        disabled={resolvedReadOnly}
      />
    </FormSheetShell>
  );
}
