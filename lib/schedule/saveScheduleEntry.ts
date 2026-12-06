import {
  addMinutesToTimeHHmm,
  dateToTimeHHmm,
} from '@/lib/feeding/feedingForm';
import {
  buildDoseString,
  parseTotalPills,
} from '@/lib/medicine/medicineForm';
import { createGroomingRecord, updateGroomingRecord } from '@/services/grooming/groomingApi';
import {
  createFeedingSchedule,
  updateFeedingSchedule,
} from '@/services/schedules/feedingApi';
import {
  createMedicineSchedule,
  updateMedicineSchedule,
} from '@/services/schedules/medicineApi';
import {
  createVaccinationSchedule,
  updateVaccinationSchedule,
} from '@/services/schedules/vaccinationApi';
import { createWalkSchedule, updateWalkSchedule } from '@/services/schedules/walkApi';
import { parseDurationMinutes } from '@/lib/walk/walkForm';
import {
  buildGroomingDatePayload,
  buildScheduleDatePayload,
  buildVaccinationDatePayload,
  saveScheduleDateOverride,
  validateScheduleDate,
  validateFutureSchedule,
} from '@/lib/schedule/scheduleDate';
import { scheduleLocalNotificationsForEntry } from '@/lib/push/notificationSetup';
import type {
  FeedingEntryState,
  GroomingEntryState,
  MedicineEntryState,
  ScheduleSectionKey,
  VaccinationEntryState,
  WalkEntryState,
} from './types';

export async function saveScheduleEntry(
  token: string,
  petId: string,
  key: ScheduleSectionKey,
  entry:
    | FeedingEntryState
    | WalkEntryState
    | MedicineEntryState
    | VaccinationEntryState
    | GroomingEntryState,
  options: { groomingVisible?: boolean; allowPastOrPresent?: boolean; isCompleted?: boolean } = {},
): Promise<any> {
  const scheduleDateState = (entry as any).scheduleDate;
  let timeDate: Date | null = null;
  if (key === 'feeding') timeDate = (entry as FeedingEntryState).feedingTime;
  else if (key === 'walk') timeDate = (entry as WalkEntryState).walkClockTime;
  else if (key === 'medicine') timeDate = (entry as MedicineEntryState).medicineTime;
  else if (key === 'vaccination') timeDate = (entry as VaccinationEntryState).reminderTime;
  else if (key === 'grooming') {
    const gDate = (entry as GroomingEntryState).scheduleDate?.singleDate;
    if (gDate) timeDate = new Date(gDate);
  }

  const isEdit = Boolean((entry as any).scheduleId || (entry as any).recordId);
  const futureError = validateFutureSchedule(
    scheduleDateState,
    timeDate,
    isEdit,
    options.allowPastOrPresent || options.isCompleted,
  );
  if (futureError) {
    throw new Error(futureError);
  }

  let saved: any;
  switch (key) {
    case 'feeding':
      saved = await saveFeedingEntry(token, petId, entry as FeedingEntryState, options);
      break;
    case 'walk':
      saved = await saveWalkEntry(token, petId, entry as WalkEntryState);
      break;
    case 'medicine':
      saved = await saveMedicineEntry(token, petId, entry as MedicineEntryState);
      break;
    case 'vaccination':
      saved = await saveVaccinationEntry(token, petId, entry as VaccinationEntryState);
      break;
    case 'grooming':
      saved = await saveGroomingEntry(token, petId, entry as GroomingEntryState, options.groomingVisible);
      break;
    default:
      throw new Error('Unknown schedule type.');
  }

  const savedId = saved?._id || saved?.id || (entry as any).scheduleId || (entry as any).recordId;
  if (savedId && scheduleDateState) {
    saveScheduleDateOverride(savedId, scheduleDateState);
  }
  return saved;
}

async function saveFeedingEntry(
  token: string,
  petId: string,
  entry: FeedingEntryState,
  options: { isCompleted?: boolean; allowPastOrPresent?: boolean } = {},
) {
  if (!entry.mealType) throw new Error('Select a meal type.');
  if (!entry.unit) throw new Error('Select a unit.');
  if (!entry.amount.trim()) throw new Error('Enter an amount.');
  const dateError = validateScheduleDate(entry.scheduleDate);
  if (dateError) throw new Error(dateError);

  const timeHHmm = dateToTimeHHmm(entry.feedingTime);
  const noteText = entry.notes.trim();
  const body = {
    mealType: entry.mealType,
    time: timeHHmm,
    amount: entry.amount.trim(),
    unit: entry.unit,
    notes: noteText || undefined,
    reminder: entry.notificationsOn,
    reminderMinutes: entry.notificationsOn ? entry.reminderMinutes : undefined,
    reminderTime: entry.notificationsOn
      ? addMinutesToTimeHHmm(timeHHmm, entry.reminderMinutes)
      : undefined,
    isCompleted: options.isCompleted,
    allowPast: options.allowPastOrPresent || options.isCompleted,
    ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
    ...buildScheduleDatePayload(entry.scheduleDate),
  };

  if (entry.scheduleId) {
    const saved = await updateFeedingSchedule(token, entry.scheduleId, body);
    void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'feeding', petId).catch(() => {});
    return saved;
  }

  const saved = await createFeedingSchedule(token, { petId, ...body });
  void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'feeding', petId).catch(() => {});
  return saved;
}

async function saveWalkEntry(token: string, petId: string, entry: WalkEntryState) {
  const durationMinutes = parseDurationMinutes(entry.duration);
  if (!durationMinutes) throw new Error('Enter a valid duration in minutes.');
  const dateError = validateScheduleDate(entry.scheduleDate);
  if (dateError) throw new Error(dateError);

  const timeHHmm = dateToTimeHHmm(entry.walkClockTime);
  const noteText = entry.notes.trim();
  const body = {
    time: timeHHmm,
    duration: durationMinutes,
    notes: noteText || undefined,
    reminder: entry.notificationsOn,
    reminderMinutes: entry.notificationsOn ? entry.reminderMinutes : undefined,
    reminderTime: entry.notificationsOn
      ? addMinutesToTimeHHmm(timeHHmm, entry.reminderMinutes)
      : undefined,
    ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
    ...buildScheduleDatePayload(entry.scheduleDate),
  };

  if (entry.scheduleId) {
    const saved = await updateWalkSchedule(token, entry.scheduleId, body);
    void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'walk', petId).catch(() => {});
    return saved;
  }

  const saved = await createWalkSchedule(token, {
    petId,
    walkTime: entry.walkTime,
    ...body,
  });
  void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'walk', petId).catch(() => {});
  return saved;
}

async function saveMedicineEntry(token: string, petId: string, entry: MedicineEntryState) {
  const name = entry.medicineName.trim();
  if (!name) throw new Error('Enter a medicine name.');
  const dose = buildDoseString(entry.doseAmount, entry.doseForm);
  if (!dose) throw new Error('Enter a valid dose amount.');
  if (entry.frequency === 'weekly' && entry.daysOfWeek.length === 0) {
    throw new Error('Select at least one day for a weekly schedule.');
  }
  const dateError = validateScheduleDate(entry.scheduleDate);
  if (dateError) throw new Error(dateError);

  const timeHHmm = dateToTimeHHmm(entry.medicineTime);
  const noteText = entry.notes.trim();
  const datePayload = buildScheduleDatePayload(entry.scheduleDate);
  const totalPills = parseTotalPills(entry.totalPills ?? '') ?? 0;

  const reminderTime = entry.reminderOn
    ? addMinutesToTimeHHmm(timeHHmm, entry.reminderMinutes)
    : undefined;

  const isSingle = entry.scheduleDate?.mode === 'single';
  const frequency = isSingle ? undefined : entry.frequency;
  const daysOfWeek = (!isSingle && entry.frequency === 'weekly') ? entry.daysOfWeek : undefined;

  if (entry.scheduleId) {
    const saved = await updateMedicineSchedule(token, entry.scheduleId, {
      dose,
      time: timeHHmm,
      doseForm: entry.doseForm,
      frequency,
      daysOfWeek,
      ...datePayload,
      notes: noteText || undefined,
      reminder: entry.reminderOn,
      reminderMinutes: entry.reminderOn ? entry.reminderMinutes : undefined,
      reminderTime,
      ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
      metadata: { totalPills },
    } as any);
    void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'medicine', petId).catch(() => {});
    return saved;
  }

  const saved = await createMedicineSchedule(token, {
    petId,
    medicineName: name,
    dose,
    time: timeHHmm,
    doseForm: entry.doseForm,
    frequency,
    daysOfWeek,
    notes: noteText || undefined,
    ...datePayload,
    reminder: entry.reminderOn,
    reminderMinutes: entry.reminderOn ? entry.reminderMinutes : undefined,
    reminderTime,
    ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
    totalPills,
  } as any);
  void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'medicine', petId).catch(() => {});
  return saved;
}

async function saveVaccinationEntry(token: string, petId: string, entry: VaccinationEntryState) {
  if (!entry.vaccineName.trim()) throw new Error('Enter a vaccine name.');
  const dateError = validateScheduleDate(entry.scheduleDate);
  if (dateError) throw new Error(dateError);

  const noteText = entry.notes.trim();
  const reminderTime = dateToTimeHHmm(entry.reminderTime);
  const datePayload = buildVaccinationDatePayload(entry.scheduleDate);

  if (entry.scheduleId) {
    const saved = await updateVaccinationSchedule(token, entry.scheduleId, {
      ...datePayload,
      reminder: entry.reminderOn,
      frequency: entry.frequency,
      reminderTime,
      isRecurring: entry.isRecurring,
      recurrenceInterval: entry.isRecurring ? entry.recurrenceInterval : undefined,
      ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
      notes: noteText || undefined,
    } as any);
    void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'vaccination', petId).catch(() => {});
    return saved;
  }

  if (!datePayload.dueDate && entry.scheduleDate.mode === 'single') {
    throw new Error('Select a due date.');
  }

  const saved = await createVaccinationSchedule(token, {
    petId,
    vaccineName: entry.vaccineName.trim(),
    dueDate: datePayload.dueDate ?? datePayload.date ?? datePayload.startDate ?? '',
    ...datePayload,
    reminder: entry.reminderOn,
    frequency: entry.frequency,
    reminderTime,
    isRecurring: entry.isRecurring,
    recurrenceInterval: entry.isRecurring ? entry.recurrenceInterval : undefined,
    ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
    notes: noteText || undefined,
  } as any);
  void scheduleLocalNotificationsForEntry({ ...entry, scheduleId: saved._id }, 'vaccination', petId).catch(() => {});
  return saved;
}

async function saveGroomingEntry(
  token: string,
  petId: string,
  entry: GroomingEntryState,
  groomingVisible?: boolean,
) {
  if (groomingVisible === false) {
    throw new Error('Grooming is not available for this pet species.');
  }
  if (!entry.groomingType) throw new Error('Select a grooming type.');
  const dateError = validateScheduleDate(entry.scheduleDate);
  if (dateError) throw new Error(dateError);

  const noteText = entry.notes.trim();
  const datePayload = buildGroomingDatePayload(entry.scheduleDate);
  const body = {
    type: entry.groomingType,
    ...datePayload,
    reminder: entry.reminderOn,
    ...(entry.assignedToUserId !== undefined ? { assignedToUserId: entry.assignedToUserId } : {}),
    notes: noteText || undefined,
  };

  if (entry.recordId) {
    const saved = await updateGroomingRecord(token, entry.recordId, body);
    void scheduleLocalNotificationsForEntry({ ...entry, recordId: saved._id }, 'grooming', petId).catch(() => {});
    return saved;
  }

  const saved = await createGroomingRecord(token, { petId, ...body });
  void scheduleLocalNotificationsForEntry({ ...entry, recordId: saved._id }, 'grooming', petId).catch(() => {});
  return saved;
}
