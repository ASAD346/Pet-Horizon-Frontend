import AsyncStorage from '@react-native-async-storage/async-storage';
import { dateToApiDateString, formatDateLabel } from '@/lib/grooming/groomingForm';
import { apiDateStringToDate } from '@/lib/feeding/feedingForm';

const SCHEDULE_DATE_OVERRIDES_KEY = '@pethorizon_schedule_date_overrides_v1';
const scheduleDateOverrides = new Map<string, ScheduleDateState>();

void AsyncStorage.getItem(SCHEDULE_DATE_OVERRIDES_KEY)
  .then((raw) => {
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<
      string,
      { mode: ScheduleDateMode; singleDate?: string | null; startDate?: string | null; endDate?: string | null }
    >;
    Object.entries(parsed).forEach(([id, val]) => {
      scheduleDateOverrides.set(id, {
        mode: val.mode,
        singleDate: val.singleDate ? new Date(val.singleDate) : null,
        startDate: val.startDate ? new Date(val.startDate) : null,
        endDate: val.endDate ? new Date(val.endDate) : null,
      });
    });
  })
  .catch(() => {});

export function saveScheduleDateOverride(scheduleId: string | undefined, state: ScheduleDateState) {
  if (!scheduleId) return;
  scheduleDateOverrides.set(scheduleId, {
    mode: state.mode,
    singleDate: state.singleDate ? new Date(state.singleDate) : null,
    startDate: state.startDate ? new Date(state.startDate) : null,
    endDate: state.endDate ? new Date(state.endDate) : null,
  });
  const serialized: Record<string, any> = {};
  scheduleDateOverrides.forEach((v, k) => {
    serialized[k] = {
      mode: v.mode,
      singleDate: v.singleDate ? v.singleDate.toISOString() : null,
      startDate: v.startDate ? v.startDate.toISOString() : null,
      endDate: v.endDate ? v.endDate.toISOString() : null,
    };
  });
  void AsyncStorage.setItem(SCHEDULE_DATE_OVERRIDES_KEY, JSON.stringify(serialized)).catch(() => {});
}

export type ScheduleDateMode = 'single' | 'range' | 'ongoing';

export interface ScheduleDateState {
  mode: ScheduleDateMode;
  singleDate: Date | null;
  startDate: Date | null;
  endDate: Date | null;
}

export interface ScheduleDateApiFields {
  date?: string;
  scheduleDate?: string;
  startDate?: string;
  endDate?: string;
}

export interface ScheduleDateApiInput {
  scheduleId?: string;
  date?: string | null;
  scheduleDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export const SCHEDULE_DATE_MODE_OPTIONS: { value: ScheduleDateMode; label: string }[] = [
  { value: 'single', label: 'Single day' },
  { value: 'range', label: 'Date range' },
  { value: 'ongoing', label: 'Recurring' },
];

function startOfToday(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function createDefaultScheduleDate(mode: ScheduleDateMode = 'ongoing'): ScheduleDateState {
  const today = startOfToday();
  if (mode === 'single') {
    return { mode, singleDate: today, startDate: null, endDate: null };
  }
  if (mode === 'range') {
    const end = new Date(today);
    end.setDate(end.getDate() + 7);
    return { mode, singleDate: null, startDate: today, endDate: end };
  }
  return { mode, singleDate: null, startDate: today, endDate: null };
}

export function parseScheduleDateFromApi(input: ScheduleDateApiInput = {}): ScheduleDateState {
  if (input.scheduleId && scheduleDateOverrides.has(input.scheduleId)) {
    const saved = scheduleDateOverrides.get(input.scheduleId)!;
    return {
      mode: saved.mode,
      singleDate: saved.singleDate ? new Date(saved.singleDate) : null,
      startDate: saved.startDate ? new Date(saved.startDate) : null,
      endDate: saved.endDate ? new Date(saved.endDate) : null,
    };
  }

  const explicitDate = apiDateStringToDate(input.date ?? input.scheduleDate ?? undefined);
  const start = apiDateStringToDate(input.startDate ?? undefined);
  const end = apiDateStringToDate(input.endDate ?? undefined);

  if (explicitDate && !start && !end) {
    return { mode: 'single', singleDate: explicitDate, startDate: null, endDate: null };
  }

  if (start && end) {
    if (isSameCalendarDay(start, end)) {
      return { mode: 'single', singleDate: start, startDate: null, endDate: null };
    }
    return { mode: 'range', singleDate: null, startDate: start, endDate: end };
  }

  if (start && !end) {
    return { mode: 'ongoing', singleDate: null, startDate: start, endDate: null };
  }

  if (explicitDate) {
    return { mode: 'single', singleDate: explicitDate, startDate: null, endDate: null };
  }

  return createDefaultScheduleDate('ongoing');
}

export function setScheduleDateMode(
  current: ScheduleDateState,
  mode: ScheduleDateMode,
): ScheduleDateState {
  const today = startOfToday();

  if (mode === 'single') {
    const singleDate = current.singleDate ?? current.startDate ?? today;
    return { mode, singleDate, startDate: null, endDate: null };
  }

  if (mode === 'range') {
    const startDate = current.startDate ?? current.singleDate ?? today;
    const endDate =
      current.endDate ??
      (() => {
        const fallback = new Date(startDate);
        fallback.setDate(fallback.getDate() + 7);
        return fallback;
      })();
    return { mode, singleDate: null, startDate, endDate };
  }

  const startDate = current.startDate ?? current.singleDate ?? today;
  return { mode, singleDate: null, startDate, endDate: null };
}

export function validateScheduleDate(state: ScheduleDateState): string | null {
  if (state.mode === 'single' && !state.singleDate) {
    return 'Select a date.';
  }
  if (state.mode === 'range') {
    if (!state.startDate || !state.endDate) return 'Select start and end dates.';
    if (state.startDate.getTime() > state.endDate.getTime()) {
      return 'Start date must be before or equal to end date.';
    }
  }
  if (state.mode === 'ongoing' && !state.startDate) {
    return 'Select a start date.';
  }
  return null;
}

export function validateFutureSchedule(
  state?: ScheduleDateState | null,
  timeDate?: Date | null,
  isEdit: boolean = false,
  allowPastOrPresent: boolean = false,
): string | null {
  if (!state) return null;

  const basicError = validateScheduleDate(state);
  if (basicError) return basicError;

  if (allowPastOrPresent) {
    return null;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (state.mode === 'single' && state.singleDate) {
    const single = new Date(
      state.singleDate.getFullYear(),
      state.singleDate.getMonth(),
      state.singleDate.getDate()
    );

    if (!isEdit && single.getTime() < today.getTime()) {
      return 'Scheduled date cannot be in the past.';
    }

    if (!isEdit && single.getTime() === today.getTime() && timeDate instanceof Date && !isNaN(timeDate.getTime())) {
      const scheduledMinutes = timeDate.getHours() * 60 + timeDate.getMinutes();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      if (scheduledMinutes <= currentMinutes) {
        return 'Scheduled time must be in the future.';
      }
    }
  }

  if (state.mode === 'range' && state.startDate && state.endDate) {
    const start = new Date(
      state.startDate.getFullYear(),
      state.startDate.getMonth(),
      state.startDate.getDate()
    );
    const end = new Date(
      state.endDate.getFullYear(),
      state.endDate.getMonth(),
      state.endDate.getDate()
    );

    if (!isEdit && start.getTime() < today.getTime()) {
      return 'Start date cannot be in the past.';
    }
    if (end.getTime() < today.getTime()) {
      return 'End date cannot be in the past.';
    }
  }

  if (state.mode === 'ongoing' && state.startDate) {
    const start = new Date(
      state.startDate.getFullYear(),
      state.startDate.getMonth(),
      state.startDate.getDate()
    );
    if (!isEdit && start.getTime() < today.getTime()) {
      return 'Start date cannot be in the past.';
    }
  }

  return null;
}

export function buildScheduleDatePayload(state: ScheduleDateState): ScheduleDateApiFields {
  if (state.mode === 'single' && state.singleDate) {
    const date = dateToApiDateString(state.singleDate);
    return { date, scheduleDate: date, startDate: date, endDate: date };
  }

  if (state.mode === 'range' && state.startDate && state.endDate) {
    return {
      startDate: dateToApiDateString(state.startDate),
      endDate: dateToApiDateString(state.endDate),
      date: null as any,
      scheduleDate: null as any,
    };
  }

  if (state.mode === 'ongoing' && state.startDate) {
    return {
      startDate: dateToApiDateString(state.startDate),
      endDate: null as any,
      date: null as any,
      scheduleDate: null as any,
    };
  }

  return {};
}

export function buildVaccinationDatePayload(
  state: ScheduleDateState,
): ScheduleDateApiFields & { dueDate?: string } {
  const payload = buildScheduleDatePayload(state);
  if (state.mode === 'single' && state.singleDate) {
    const dueDate = dateToApiDateString(state.singleDate);
    return { ...payload, dueDate };
  }
  return payload;
}

export function buildGroomingDatePayload(
  state: ScheduleDateState,
): ScheduleDateApiFields & { scheduledDate?: string } {
  const payload = buildScheduleDatePayload(state);
  if (state.mode === 'single' && state.singleDate) {
    const scheduledDate = dateToApiDateString(state.singleDate);
    return { ...payload, scheduledDate };
  }
  return payload;
}

export function formatScheduleDateSummary(state: ScheduleDateState): string {
  if (state.mode === 'single') {
    return state.singleDate ? formatDateLabel(state.singleDate) : 'Single day';
  }
  if (state.mode === 'range') {
    if (state.startDate && state.endDate) {
      return `${formatDateLabel(state.startDate)} – ${formatDateLabel(state.endDate)}`;
    }
    return 'Date range';
  }
  return state.startDate ? `From ${formatDateLabel(state.startDate)}` : 'Recurring';
}
