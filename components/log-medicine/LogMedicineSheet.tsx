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
  createDefaultScheduleDate,
  validateScheduleDate,
  validateFutureSchedule,
} from '@/lib/schedule/scheduleDate';
import {
  buildDoseString,
  dateToTimeHHmm,
  defaultMedicineTimeDate,
  parseTotalPills,
} from '@/lib/medicine/medicineForm';
import { FormSheetShell } from '../sheets';
import { MedicineEntryCard } from '../schedule/entries/MedicineEntryCard';
import type { MedicineEntryState } from '@/lib/schedule/types';
import { saveScheduleEntry } from '@/lib/schedule/saveScheduleEntry';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';
import { View } from 'react-native';

const MEDICINE_THEME = LOG_SHEET_THEMES.medicine;

interface LogMedicineSheetProps {
  visible: boolean;
  onClose: () => void;
  petId: string | null;
  token: string | null;
  onSaved?: (saved?: any, entry?: MedicineEntryState) => void;
  initialEntry?: MedicineEntryState | null;
  isReadOnly?: boolean;
}

export function LogMedicineSheet({
  visible,
  onClose,
  petId,
  token,
  onSaved,
  initialEntry,
  isReadOnly = false,
}: LogMedicineSheetProps) {
  const { canEdit, loading: permissionsLoading } = usePermissionGuard(petId, 'medicine');
  const resolvedReadOnly = isReadOnly || !canEdit;

  const [entry, setEntry] = useState<MedicineEntryState>(() => initialEntry ?? {
    id: 'draft',
    medicineName: '',
    doseAmount: '',
    doseForm: 'tablet',
    frequency: 'daily',
    daysOfWeek: [],
    medicineTime: defaultMedicineTimeDate(),
    scheduleDate: createDefaultScheduleDate('single'),
    reminderOn: true,
    reminderMinutes: DEFAULT_REMINDER_MINUTES,
    notes: '',
  });

  const resetForm = useCallback(() => {
    if (initialEntry) {
      setEntry({ ...initialEntry });
    } else {
      setEntry({
        id: 'draft',
        medicineName: '',
        doseAmount: '',
        doseForm: 'tablet',
        frequency: 'daily',
        daysOfWeek: [],
        medicineTime: defaultMedicineTimeDate(),
        scheduleDate: createDefaultScheduleDate('single'),
        reminderOn: true,
        reminderMinutes: DEFAULT_REMINDER_MINUTES,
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
      showErrorToast('Add a pet before saving a medicine schedule.');
      return;
    }

    const name = entry.medicineName.trim();
    if (!name) {
      showErrorToast('Medicine name is required.');
      return;
    }

    const dose = buildDoseString(entry.doseAmount, entry.doseForm);
    if (!dose) {
      showErrorToast('Enter a valid dose amount.');
      return;
    }

    if (entry.frequency === 'weekly' && entry.daysOfWeek.length === 0) {
      showErrorToast('Select at least one day for a weekly schedule.');
      return;
    }

    const isEdit = Boolean(entry.scheduleId);
    const dateError = validateFutureSchedule(entry.scheduleDate, entry.medicineTime, isEdit);
    if (dateError) {
      showErrorToast(dateError);
      return;
    }

    const timeHHmm = dateToTimeHHmm(entry.medicineTime);

    setSaving(true);
    try {
      const saved = await saveScheduleEntry(token, petId, 'medicine', entry);
      const isEdit = Boolean(entry.scheduleId);
      log.ok('LogMedicine', isEdit ? 'Medicine schedule updated' : 'Medicine schedule saved', {
        medicineName: name,
        dose,
        time: timeHHmm,
        frequency: entry.frequency,
      });
      showToast(isEdit ? 'Medicine schedule updated successfully!' : 'Medicine schedule created successfully!');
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
        title={entry.scheduleId ? 'Edit Medicine' : 'Log Medicine'}
        subtitle="Schedule doses & medication reminders"
        icon={MEDICINE_THEME.icon}
        accentColor={MEDICINE_THEME.color}
        accentBg={MEDICINE_THEME.bg}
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
      title={entry.scheduleId ? 'Edit Medicine' : 'Log Medicine'}
      subtitle="Schedule doses & medication reminders"
      icon={MEDICINE_THEME.icon}
      accentColor={MEDICINE_THEME.color}
      accentBg={MEDICINE_THEME.bg}
      saveLabel={resolvedReadOnly ? undefined : (entry.scheduleId ? 'Save Changes' : 'Save Medicine')}
      onSave={handleSave}
      saving={saving}
      isReadOnly={resolvedReadOnly}
      compact
    >
      <MedicineEntryCard
        entry={entry}
        index={0}
        accentColor={MEDICINE_THEME.color}
        accentBg={MEDICINE_THEME.bg}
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
