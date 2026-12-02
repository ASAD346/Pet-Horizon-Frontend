import { SkeletonScheduleSections } from '@/components/ui/skeletons';
import {
  feedingScheduleColors,
  feedingScheduleSubtitle,
  feedingScheduleTitle,
  sortFeedingByTime,
} from '@/lib/feeding/feedingDisplay';
import {
  groomingDueTodayOrOverdue,
  groomingRecordColors,
  groomingRecordSubtitle,
  groomingRecordTitle,
  groomingSortKey,
} from '@/lib/grooming/groomingDisplay';
import {
  medicineScheduleColors,
  medicineScheduleSubtitle,
  medicineScheduleTitle,
  sortMedicineByTime,
} from '@/lib/medicine/medicineDisplay';
import {
  vaccinationDueTodayOrOverdue,
  vaccinationScheduleColors,
  vaccinationScheduleSubtitle,
  vaccinationScheduleTitle,
  vaccinationSortKey,
} from '@/lib/vaccination/vaccinationDisplay';
import {
  sortWalkByTime,
  walkScheduleColors,
  walkScheduleSubtitle,
  walkScheduleTitle,
} from '@/lib/walk/walkDisplay';
import {
  isScheduleActiveOnDate,
  isScheduleDoneForDate,
  isScheduleSkippedForDate,
  resolveScheduleMode,
  parseDateToMidnight,
} from '@/lib/schedule/scheduleRecurrence';
import type { FeedingScheduleItem } from '@/types/feeding';
import type { GroomingRecord } from '@/types/grooming';
import type { MedicineScheduleItem } from '@/types/medicine';
import type { VaccinationScheduleItem } from '@/types/vaccination';
import type { WalkScheduleItem } from '@/types/walk';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Pressable, TouchableOpacity, View } from 'react-native';
import { HomeTheme, Radius, Spacing } from '../../constants/theme';
import { AppText } from '../ui/AppText';
import { EmptyState } from '../ui/EmptyState';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';
import { ColorIconBadge } from './ColorIconBadge';
import { WalkTimer } from './WalkTimer';
import { SectionHeader } from './SectionHeader';
import { ScheduleDetailSheet } from './ScheduleDetailSheet';
import { ActiveWalkHeroCard } from './ActiveWalkHeroCard';
import { useActiveWalk } from '@/context/ActiveWalkContext';
import { useAppDispatch, useAppSelector } from '@/redux/store';
import { selectActivePetId } from '@/redux/reducer';
import { showToastAction } from '@/redux/action';
import { getErrorMessage } from '@/lib/api/errors';
import { homePillCard } from './homeStyles';

type ScheduleRow =
  | { kind: 'feeding'; item: FeedingScheduleItem }
  | { kind: 'walk'; item: WalkScheduleItem }
  | { kind: 'medicine'; item: MedicineScheduleItem }
  | { kind: 'grooming'; item: GroomingRecord }
  | { kind: 'vaccination'; item: VaccinationScheduleItem };

interface TodaysScheduleSectionProps {
  feedingSchedules: FeedingScheduleItem[];
  walkSchedules?: WalkScheduleItem[];
  medicineSchedules?: MedicineScheduleItem[];
  groomingRecords?: GroomingRecord[];
  vaccinationSchedules?: VaccinationScheduleItem[];
  loading?: boolean;
  feedingActionId?: string | null;
  walkActionId?: string | null;
  medicineActionId?: string | null;
  groomingActionId?: string | null;
  vaccinationActionId?: string | null;
  onCompleteFeeding?: (scheduleId: string) => void | Promise<void>;
  onSkipFeeding?: (scheduleId: string) => void | Promise<void>;
  onCompleteWalk?: (scheduleId: string, elapsedMinutes?: number) => void | Promise<void>;
  onSkipWalk?: (scheduleId: string) => void | Promise<void>;
  onCompleteMedicine?: (scheduleId: string) => void | Promise<void>;
  onSkipMedicine?: (scheduleId: string) => void | Promise<void>;
  onCompleteGrooming?: (recordId: string) => void | Promise<void>;
  onManageGrooming?: (recordId: string) => void | Promise<void>;
  onCompleteVaccination?: (scheduleId: string) => void | Promise<void>;
  onReopenTask?: (id: string, kind: 'feeding' | 'walk' | 'medicine' | 'grooming' | 'vaccination') => void | Promise<void>;
  onCancelWalk?: (id: string) => void | Promise<void>;
  isPremium?: boolean;
  onViewAll?: () => void;
  onSetUpSchedule?: () => void;
  /** Current user's id — used to detect walk sessions by other members */
  currentUserId?: string;
  /** Auth token — forwarded to WalkTimer so it can persist walk sessions */
  token?: string;
}

function rowSortKey(row: ScheduleRow): number {
  if (row.kind === 'grooming') return groomingSortKey(row.item);
  if (row.kind === 'vaccination') return vaccinationSortKey(row.item);
  const timeStr = (row.item as any).timeOfDay || (row.item as any).time || (row.item as any).metadata?.time || '00:00';
  const [h, m] = String(timeStr).split(':').map(Number);
  const d = new Date();
  d.setHours(isNaN(h) ? 0 : h, isNaN(m) ? 0 : m, 0, 0);
  return d.getTime();
}

function mergeScheduleRows(
  feedingSchedules: FeedingScheduleItem[],
  walkSchedules: WalkScheduleItem[],
  medicineSchedules: MedicineScheduleItem[],
  groomingRecords: GroomingRecord[],
  vaccinationSchedules: VaccinationScheduleItem[],
): ScheduleRow[] {
  const rows: ScheduleRow[] = [
    ...sortFeedingByTime(feedingSchedules).map((item) => ({ kind: 'feeding' as const, item })),
    ...sortWalkByTime(walkSchedules).map((item) => ({ kind: 'walk' as const, item })),
    ...sortMedicineByTime(medicineSchedules).map((item) => ({ kind: 'medicine' as const, item })),
    ...groomingDueTodayOrOverdue(groomingRecords).map((item) => ({ kind: 'grooming' as const, item })),
    ...vaccinationDueTodayOrOverdue(vaccinationSchedules).map((item) => ({
      kind: 'vaccination' as const,
      item,
    })),
  ];
  return rows.sort((a, b) => rowSortKey(a) - rowSortKey(b));
}

function rowColors(row: ScheduleRow) {
  if (row.kind === 'feeding') return feedingScheduleColors(row.item);
  if (row.kind === 'walk') return walkScheduleColors(row.item);
  if (row.kind === 'medicine') return medicineScheduleColors();
  if (row.kind === 'vaccination') return vaccinationScheduleColors();
  return groomingRecordColors();
}

function rowTitle(row: ScheduleRow) {
  if (row.kind === 'feeding') return feedingScheduleTitle(row.item);
  if (row.kind === 'walk') return walkScheduleTitle(row.item);
  if (row.kind === 'medicine') return medicineScheduleTitle(row.item);
  if (row.kind === 'vaccination') return vaccinationScheduleTitle(row.item);
  return groomingRecordTitle(row.item);
}

function rowSubtitle(row: ScheduleRow) {
  if (row.kind === 'feeding') return feedingScheduleSubtitle(row.item);
  if (row.kind === 'walk') return walkScheduleSubtitle(row.item);
  if (row.kind === 'medicine') return medicineScheduleSubtitle(row.item);
  if (row.kind === 'vaccination') return vaccinationScheduleSubtitle(row.item);
  return groomingRecordSubtitle(row.item);
}

function rowIcon(
  row: ScheduleRow,
): 'silverware-fork-knife' | 'paw' | 'pill' | 'content-cut' | 'needle' {
  if (row.kind === 'feeding') return 'silverware-fork-knife';
  if (row.kind === 'walk') return 'paw';
  if (row.kind === 'medicine') return 'pill';
  if (row.kind === 'vaccination') return 'needle';
  return 'content-cut';
}

function rowIsDone(row: ScheduleRow) {
  return isScheduleDoneForDate(row.item, new Date(), row.kind);
}

function rowIsSkipped(row: ScheduleRow) {
  return isScheduleSkippedForDate(row.item, new Date(), row.kind);
}

function rowId(row: ScheduleRow) {
  return row.item._id;
}

function rowOnComplete(
  row: ScheduleRow,
  onCompleteFeeding?: (id: string) => void | Promise<void>,
  onCompleteWalk?: (id: string, elapsedMinutes?: number) => void | Promise<void>,
  onCompleteMedicine?: (id: string) => void | Promise<void>,
  onCompleteGrooming?: (id: string) => void | Promise<void>,
  onCompleteVaccination?: (id: string) => void | Promise<void>,
) {
  if (row.kind === 'feeding') return onCompleteFeeding;
  if (row.kind === 'walk') return onCompleteWalk;
  if (row.kind === 'medicine') return onCompleteMedicine;
  if (row.kind === 'vaccination') return onCompleteVaccination;
  return onCompleteGrooming;
}

// Subcomponent for individual rows to handle independent Skip/Done busy indicators
interface ScheduleRowCardProps {
  row: ScheduleRow;
  onOpenDetail?: (row: ScheduleRow) => void;
  onCompleteFeeding?: (id: string) => void | Promise<void>;
  onSkipFeeding?: (id: string) => void | Promise<void>;
  onCompleteWalk?: (id: string, elapsedMinutes?: number) => void | Promise<void>;
  onSkipWalk?: (id: string) => void | Promise<void>;
  onCompleteMedicine?: (id: string) => void | Promise<void>;
  onSkipMedicine?: (id: string) => void | Promise<void>;
  onCompleteGrooming?: (id: string) => void | Promise<void>;
  onManageGrooming?: (id: string) => void | Promise<void>;
  onCompleteVaccination?: (id: string) => void | Promise<void>;
  onCancelWalk?: (id: string) => void | Promise<void>;
  isPremium?: boolean;
  currentUserId?: string;
  token?: string;
}

const ScheduleRowCard = React.memo(function ScheduleRowCard({
  row,
  onOpenDetail,
  onCompleteFeeding,
  onSkipFeeding,
  onCompleteWalk,
  onSkipWalk,
  onCompleteMedicine,
  onSkipMedicine,
  onCompleteGrooming,
  onManageGrooming,
  onCompleteVaccination,
  onCancelWalk,
  isPremium = false,
  currentUserId,
  token,
}: ScheduleRowCardProps) {
  const dispatch = useAppDispatch();
  const [completeBusy, setCompleteBusy] = useState(false);
  const [skipBusy, setSkipBusy] = useState(false);
  const clickedRef = useRef(false);

  const isDone = rowIsDone(row);
  const isSkipped = rowIsSkipped(row);
  const colors = rowColors(row);

  const cardBorderColor = isPremium
    ? 'rgba(212, 160, 23, 0.35)'  // Gold trim for premium
    : 'rgba(46, 125, 50, 0.12)';  // Soft green border

  const onComplete = rowOnComplete(
    row,
    onCompleteFeeding,
    onCompleteWalk,
    onCompleteMedicine,
    onCompleteGrooming,
    onCompleteVaccination,
  );

  const handleComplete = async () => {
    if (!onComplete || clickedRef.current) return;
    clickedRef.current = true;
    setCompleteBusy(true);
    try {
      await onComplete(rowId(row));
    } catch (e: any) {
      dispatch(showToastAction(getErrorMessage(e, 'Could not complete the schedule.'), 'error'));
      clickedRef.current = false;
    } finally {
      setCompleteBusy(false);
    }
  };

  const handleSkip = async () => {
    if (!onSkipFeeding || clickedRef.current) return;
    clickedRef.current = true;
    setSkipBusy(true);
    try {
      await onSkipFeeding(rowId(row));
    } catch (e: any) {
      dispatch(showToastAction(getErrorMessage(e, 'Could not skip the schedule.'), 'error'));
      clickedRef.current = false;
    } finally {
      setSkipBusy(false);
    }
  };

  const busy = completeBusy || skipBusy;

  const ROW_COLORS: Record<string, { color: string; bg: string }> = {
    feeding: { color: '#D97706', bg: '#FEF3C7' },
    walk: { color: '#2563EB', bg: '#DBEAFE' },
    medicine: { color: '#9333EA', bg: '#F3E8FF' },
    grooming: { color: '#0D9488', bg: '#CCFBF1' },
    vaccination: { color: '#DB2777', bg: '#FCE7F3' },
  };

  const activeColors = ROW_COLORS[row.kind] || { color: '#2E7D32', bg: 'rgba(46, 125, 50, 0.06)' };
  const iconColor = activeColors.color;
  const iconBg = activeColors.bg;

  return (
    <View style={[homePillCard.card, { borderWidth: 1, borderColor: cardBorderColor }]}>
      <Pressable
        style={styles.cardContentPressable}
        onPress={() => onOpenDetail?.(row)}
      >
        {isDone ? (
          <ColorIconBadge color={iconColor} completed size={36} iconSize={18} shape="circle" />
        ) : (
          <ColorIconBadge
            color={iconColor}
            backgroundColor={iconBg}
            materialIcon={rowIcon(row)}
            size={36}
            iconSize={18}
          />
        )}
        <View style={styles.textBlock}>
          <AppText
            style={styles.cardTitle}
            weight="800"
            color={HomeTheme.text}
            numberOfLines={1}
          >
            {rowTitle(row)}
          </AppText>
          <AppText
            style={styles.cardSubtitle}
            weight="500"
            color={HomeTheme.textMuted}
            numberOfLines={2}
          >
            {rowSubtitle(row)}
          </AppText>
        </View>
      </Pressable>
      {isDone ? (
        <View style={styles.checks}>
          <Ionicons name="checkmark" size={16} color={HomeTheme.cardGreen} />
          <Ionicons name="checkmark" size={16} color={HomeTheme.cardGreen} style={styles.checkOverlap} />
        </View>
      ) : isSkipped ? (
        <AppText variant="caption" weight="600" color={HomeTheme.textMuted}>
          Skipped
        </AppText>
      ) : row.kind === 'walk' && (onCompleteWalk || onSkipWalk) ? (
        <WalkTimer
          scheduleId={rowId(row)}
          isDone={isDone}
          isSkipped={isSkipped}
          isPremium={isPremium}
          targetDuration={row.kind === 'walk' ? (row.item.metadata?.duration ?? row.item.duration ?? 30) : undefined}
          onComplete={onCompleteWalk!}
          onSkip={onSkipWalk!}
          onCancelWalk={onCancelWalk}
          activeSession={row.kind === 'walk' ? row.item.metadata?.activeSession : null}
          currentUserId={currentUserId}
          token={token}
        />
      ) : (row.kind === 'feeding' || row.kind === 'medicine') && (onComplete || onSkipFeeding || onSkipMedicine) ? (
        <View style={styles.actionRow}>
          {((row.kind === 'feeding' && onSkipFeeding) ||
            (row.kind === 'medicine' && onSkipMedicine)) ? (
            <Pressable
              style={({ pressed }) => [
                styles.skipBtn,
                pressed && styles.pressedBtn
              ]}
              disabled={busy}
              onPress={
                row.kind === 'feeding' ? handleSkip :
                async () => {
                  if (!onSkipMedicine || clickedRef.current) return;
                  clickedRef.current = true;
                  setSkipBusy(true);
                  try {
                    await onSkipMedicine(rowId(row));
                  } catch (e: any) {
                    dispatch(showToastAction(getErrorMessage(e, 'Could not skip the schedule.'), 'error'));
                    clickedRef.current = false;
                  } finally {
                    setSkipBusy(false);
                  }
                }
              }
            >
              {skipBusy ? (
                <ActivityIndicator size="small" color="#4B5563" />
              ) : (
                <AppText variant="caption" weight="800" color="#4B5563">
                  Skip
                </AppText>
              )}
            </Pressable>
          ) : null}
          {onComplete ? (
            <Pressable
              style={({ pressed }) => [
                styles.doneBtn,
                {
                  backgroundColor: isPremium ? '#D4A017' : '#3A8F3B',
                  borderColor: isPremium ? '#D4A017' : '#3A8F3B',
                },
                pressed && styles.pressedBtn
              ]}
              disabled={busy}
              onPress={handleComplete}
            >
              {completeBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Done
                </AppText>
              )}
            </Pressable>
          ) : null}
        </View>
      ) : row.kind === 'grooming' && (onManageGrooming || onComplete) ? (
        <View style={styles.actionRow}>
          {onManageGrooming ? (
            <Pressable
              style={({ pressed }) => [
                styles.settingsBtn,
                pressed && styles.pressedBtn
              ]}
              onPress={() => onManageGrooming(rowId(row))}
            >
              <Ionicons name="settings-outline" size={16} color="#7A869A" />
            </Pressable>
          ) : null}
          {onComplete ? (
            <Pressable
              style={({ pressed }) => [
                styles.doneBtn,
                {
                  backgroundColor: isPremium ? '#D4A017' : '#3A8F3B',
                  borderColor: isPremium ? '#D4A017' : '#3A8F3B',
                },
                pressed && styles.pressedBtn
              ]}
              disabled={busy}
              onPress={handleComplete}
            >
              {completeBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppText variant="caption" weight="800" color="#FFFFFF">
                  Done
                </AppText>
              )}
            </Pressable>
          ) : null}
        </View>
      ) : onComplete ? (
        <Pressable
          style={({ pressed }) => [
            styles.doneBtn,
            {
              backgroundColor: isPremium ? '#D4A017' : '#3A8F3B',
              borderColor: isPremium ? '#D4A017' : '#3A8F3B',
            },
            pressed && styles.pressedBtn
          ]}
          disabled={busy}
          onPress={handleComplete}
        >
          {completeBusy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <AppText variant="caption" weight="800" color="#FFFFFF">
              Done
            </AppText>
          )}
        </Pressable>
      ) : null}
    </View>
  );
});

const isSameDay = (date1: Date | string | null | undefined, date2: Date | string | null | undefined): boolean => {
  if (!date1 || !date2) return false;
  const cleanDate = (val: Date | string) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        return trimmed.replace(/-/g, '/');
      }
      return trimmed;
    }
    return val;
  };
  const d1 = new Date(cleanDate(date1));
  const d2 = new Date(cleanDate(date2));
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

export const flattenSchedules = (data: any) => {
  if (!data) return [];
  const allSchedules: any[] = [];
  Object.keys(data).forEach((key) => {
    const list = data[key];
    if (Array.isArray(list)) {
      allSchedules.push(...list);
    }
  });
  return allSchedules;
};

function parseDateString(val: string | Date | number | undefined | null): Date | null {
  if (!val) return null;
  
  if (val instanceof Date) {
    const d = new Date(val.getTime());
    d.setHours(0, 0, 0, 0);
    return d;
  }
  
  if (typeof val === 'number') {
    const d = new Date(val);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  const str = String(val);
  const parts = str.split('T')[0].split('-');
  if (parts.length !== 3) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      d.setHours(0, 0, 0, 0);
      return d;
    }
    return null;
  }
  
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const date = new Date(y, m, d);
  date.setHours(0, 0, 0, 0);
  return date;
}

function isScheduleActiveToday(row: ScheduleRow): boolean {
  return isScheduleActiveOnDate(row.item, new Date());
}

function isPastPendingRow(row: ScheduleRow): boolean {
  if (rowIsDone(row) || rowIsSkipped(row)) return false;
  // If it's active today (e.g. daily recurring or scheduled for today), it is NOT past pending
  if (isScheduleActiveOnDate(row.item, new Date())) {
    return false;
  }
  // If it was a single day task scheduled for before today and not completed
  const item = row.item as any;
  const mode = resolveScheduleMode(item);
  if (mode === 'single') {
    const singleStr =
      item.date ||
      item.dateTime ||
      item.scheduleDate ||
      item.metadata?.dueDate ||
      item.scheduledDate;
    const itemDate = parseDateToMidnight(singleStr);
    const today = parseDateToMidnight(new Date());
    if (itemDate && today && itemDate.getTime() < today.getTime()) {
      return true;
    }
  }
  return false;
}

export function TodaysScheduleSection({
  feedingSchedules,
  walkSchedules = [],
  medicineSchedules = [],
  groomingRecords = [],
  vaccinationSchedules = [],
  loading = false,
  onCompleteFeeding,
  onSkipFeeding,
  onCompleteWalk,
  onSkipWalk,
  onCompleteMedicine,
  onSkipMedicine,
  onCompleteGrooming,
  onManageGrooming,
  onCompleteVaccination,
  onReopenTask,
  onCancelWalk,
  isPremium = false,
  onViewAll,
  onSetUpSchedule,
  currentUserId,
  token,
}: TodaysScheduleSectionProps) {
  const todaySchedules = {
    feeding: feedingSchedules,
    walk: walkSchedules,
    medicine: medicineSchedules,
    grooming: groomingRecords,
    vaccination: vaccinationSchedules,
  };
  const [selectedDetailRow, setSelectedDetailRow] = useState<ScheduleRow | null>(null);

  const handleDetailComplete = async (id: string, elapsedMinutes?: number) => {
    if (!selectedDetailRow) return;
    if (selectedDetailRow.kind === 'feeding' && onCompleteFeeding) {
      await onCompleteFeeding(id);
    } else if (selectedDetailRow.kind === 'walk' && onCompleteWalk) {
      await onCompleteWalk(id, elapsedMinutes);
    } else if (selectedDetailRow.kind === 'medicine' && onCompleteMedicine) {
      await onCompleteMedicine(id);
    } else if (selectedDetailRow.kind === 'grooming' && onCompleteGrooming) {
      await onCompleteGrooming(id);
    } else if (selectedDetailRow.kind === 'vaccination' && onCompleteVaccination) {
      await onCompleteVaccination(id);
    }
  };

  const handleDetailSkip = async (id: string) => {
    if (!selectedDetailRow) return;
    if (selectedDetailRow.kind === 'feeding' && onSkipFeeding) {
      await onSkipFeeding(id);
    } else if (selectedDetailRow.kind === 'walk' && onSkipWalk) {
      await onSkipWalk(id);
    } else if (selectedDetailRow.kind === 'medicine' && onSkipMedicine) {
      await onSkipMedicine(id);
    }
  };

  const { activeWalk } = useActiveWalk();
  const activePetId = useAppSelector(selectActivePetId);
  const hasActiveWalkToday = Boolean(
    activeWalk && (!activeWalk.petId || !activePetId || activeWalk.petId === activePetId)
  );

  const [showCompleted, setShowCompleted] = useState(true);

  const { pendingItems, completedItems } = useMemo(() => {
    const merged = mergeScheduleRows(
      feedingSchedules,
      walkSchedules,
      medicineSchedules,
      groomingRecords,
      vaccinationSchedules,
    );

    const pending: ScheduleRow[] = [];
    const completed: ScheduleRow[] = [];

    for (const row of merged) {
      const item = row.item as any;
      const status = item.status || 'pending';
      const isComplete = rowIsDone(row) || item.isComplete === true || status === 'completed';

      // Hide walk item from list if it's currently active (tracked by ActiveWalkHeroCard)
      if (
        row.kind === 'walk' &&
        activeWalk &&
        (activeWalk.scheduleId === item._id || activeWalk.scheduleId === item.id)
      ) {
        continue;
      }

      if (isComplete || status === 'completed') {
        completed.push(row);
      } else {
        pending.push(row);
      }
    }

    pending.sort((a, b) => rowSortKey(a) - rowSortKey(b));
    completed.sort((a, b) => rowSortKey(a) - rowSortKey(b));

    return { pendingItems: pending, completedItems: completed };
  }, [
    feedingSchedules,
    walkSchedules,
    medicineSchedules,
    groomingRecords,
    vaccinationSchedules,
    activeWalk,
  ]);

  const cardBorderColor = isPremium
    ? 'rgba(212, 160, 23, 0.35)'
    : 'rgba(46, 125, 50, 0.12)';

  const MAX_HOME_ITEMS = 5;
  const visibleItems = pendingItems.slice(0, MAX_HOME_ITEMS);
  const overflowCount = pendingItems.length - MAX_HOME_ITEMS;

  return (
    <View style={styles.section}>
      <SectionHeader title="Today's Schedule" actionLabel="VIEW ALL" onActionPress={onViewAll} />

      <ActiveWalkHeroCard onComplete={onCompleteWalk} onSkip={onSkipWalk} onCancelWalk={onCancelWalk} />

      {loading ? (
        <SkeletonScheduleSections count={2} />
      ) : pendingItems.length === 0 && completedItems.length === 0 ? (
        hasActiveWalkToday ? null : (
          <View style={{ marginVertical: Spacing.xs }}>
            <EmptyState
              mascot="schedule_empty"
              icon="calendar-check-outline"
              title="No tasks scheduled today"
              description="Your pet's care schedule is clear for today."
              buttonLabel="Set Up Schedule"
              onButtonPress={onSetUpSchedule ?? onViewAll}
              buttonVariant="success"
            />
          </View>
        )
      ) : (
        <>
          {pendingItems.length === 0 && completedItems.length > 0 ? (
            <View style={styles.allDoneBanner}>
              <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
              <AppText style={styles.allDoneText} weight="700">
                All scheduled tasks completed for today! Tap any task below to view details or reopen.
              </AppText>
            </View>
          ) : null}

          {visibleItems.map((row, index) => (
            <AnimatedStackItem
              key={`${row.kind}-${rowId(row)}`}
              index={index}
              direction="up"
              staggerMs={55}
              distance={24}
            >
              <ScheduleRowCard
                row={row}
                onOpenDetail={setSelectedDetailRow}
                onCompleteFeeding={onCompleteFeeding}
                onSkipFeeding={onSkipFeeding}
                onCompleteWalk={onCompleteWalk}
                onSkipWalk={onSkipWalk}
                onCompleteMedicine={onCompleteMedicine}
                onSkipMedicine={onSkipMedicine}
                onCompleteGrooming={onCompleteGrooming}
                onManageGrooming={onManageGrooming}
                onCompleteVaccination={onCompleteVaccination}
                onCancelWalk={onCancelWalk}
                isPremium={isPremium}
                currentUserId={currentUserId}
                token={token}
              />
            </AnimatedStackItem>
          ))}
          {overflowCount > 0 && onViewAll ? (
            <TouchableOpacity
              onPress={onViewAll}
              style={styles.moreBtn}
              activeOpacity={0.75}
            >
              <AppText variant="caption" weight="700" color={HomeTheme.cardGreen}>
                +{overflowCount} more task{overflowCount !== 1 ? 's' : ''} · View All
              </AppText>
            </TouchableOpacity>
          ) : null}

          {completedItems.length > 0 ? (
            <View style={styles.completedSection}>
              <TouchableOpacity
                style={styles.completedHeader}
                onPress={() => setShowCompleted((prev) => !prev)}
                activeOpacity={0.7}
              >
                <View style={styles.completedHeaderLeft}>
                  <Ionicons name="checkmark-done-circle" size={17} color={HomeTheme.cardGreen} />
                  <AppText variant="caption" weight="800" color="#334155" style={{ marginLeft: 6 }}>
                    Completed Today ({completedItems.length})
                  </AppText>
                </View>
                <View style={styles.completedToggleBadge}>
                  <AppText variant="caption" weight="700" color="#64748B" style={{ marginRight: 4 }}>
                    {showCompleted ? 'Hide' : 'Show'}
                  </AppText>
                  <Ionicons
                    name={showCompleted ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color="#64748B"
                  />
                </View>
              </TouchableOpacity>

              {showCompleted &&
                completedItems.map((row, index) => (
                  <AnimatedStackItem
                    key={`completed-${row.kind}-${rowId(row)}`}
                    index={index}
                    direction="up"
                    staggerMs={40}
                    distance={16}
                  >
                    <ScheduleRowCard
                      row={row}
                      onOpenDetail={setSelectedDetailRow}
                      onCompleteFeeding={onCompleteFeeding}
                      onSkipFeeding={onSkipFeeding}
                      onCompleteWalk={onCompleteWalk}
                      onSkipWalk={onSkipWalk}
                      onCompleteMedicine={onCompleteMedicine}
                      onSkipMedicine={onSkipMedicine}
                      onCompleteGrooming={onCompleteGrooming}
                      onManageGrooming={onManageGrooming}
                      onCompleteVaccination={onCompleteVaccination}
                      onCancelWalk={onCancelWalk}
                      isPremium={isPremium}
                      currentUserId={currentUserId}
                      token={token}
                    />
                  </AnimatedStackItem>
                ))}
            </View>
          ) : null}
        </>
      )}

      <ScheduleDetailSheet
        visible={!!selectedDetailRow}
        row={selectedDetailRow}
        onClose={() => setSelectedDetailRow(null)}
        onComplete={handleDetailComplete}
        onSkip={handleDetailSkip}
        onReopen={onReopenTask}
        onCancelWalk={onCancelWalk}
        isPremium={isPremium}
        currentUserId={currentUserId}
        token={token}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.md,
  },
  loader: {
    marginVertical: Spacing.md,
  },
  emptyCard: {
    justifyContent: 'center',
  },
  cardContentPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textBlock: {
    flex: 1,
    marginLeft: 10,
    marginRight: 6,
    justifyContent: 'center',
    gap: 2,
  },
  cardTitle: {
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    alignSelf: 'center',
  },
  checks: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkOverlap: {
    marginLeft: -8,
  },
  doneBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 100,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 64,
    ...Platform.select({
      ios: {
        shadowColor: '#1A2B4E',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  skipBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 100,
    backgroundColor: '#F3F4F6', // Clean light gray tint
    borderColor: '#E5E7EB', // Crisp contrast gray border
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
    ...Platform.select({
      ios: {
        shadowColor: '#1A2B4E',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  settingsBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 100,
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    ...Platform.select({
      ios: {
        shadowColor: '#1A2B4E',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  pressedBtn: {
    transform: [{ scale: 0.96 }, { translateY: 2 }],
    opacity: 0.95,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 1,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  moreBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 2,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(46, 125, 50, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(46, 125, 50, 0.12)',
  },
  completedSection: {
    marginTop: Spacing.sm,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  completedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completedToggleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  allDoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: Spacing.xs,
    gap: 8,
  },
  allDoneText: {
    fontSize: 13,
    color: '#15803D',
    flex: 1,
  },
});
