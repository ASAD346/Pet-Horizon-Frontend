import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  Animated,
  RefreshControl,
} from 'react-native';
import { SafeModal } from '@/components/ui/SafeModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { HomeTheme, Radius, Spacing, Palette } from '@/constants/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ScheduleScreenHeader } from './ScheduleScreenHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skeleton, SkeletonCircle } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonScheduleSetup } from '@/components/ui/skeletons';
import { ScheduleDetailSheet, type ScheduleDetailRow } from '@/components/home/ScheduleDetailSheet';
import { dateToTimeHHmm } from '@/lib/feeding/feedingForm';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/useToast';
import { useActivePet } from '@/hooks/useActivePet';
import { useNotifications } from '@/hooks/useNotifications';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import { useFocusReload } from '@/hooks/useStaleLoadScope';
import { cancelTaskNotifications, cleanupPendingNotifications } from '@/lib/push/notificationSetup';
import {
  featureOptionsFromRemote,
  hydrateScheduleFeaturesFromSpecies,
  type ScheduleFeatureOptions,
} from '@/lib/schedule/hydrateScheduleFeatures';
import { getSpeciesFeatures } from '@/lib/species/speciesFeatures';
import {
  createFeedingEntry,
  createGroomingEntry,
  createInitialScheduleState,
  createMedicineEntry,
  createVaccinationEntry,
  createWalkEntry,
} from '@/lib/schedule/defaults';
import { deleteScheduleEntry } from '@/lib/schedule/deleteScheduleEntry';
import { loadExistingSchedules } from '@/lib/schedule/loadSchedules';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import {
  getCachedSchedules,
  setCachedSchedules,
} from '@/lib/schedule/scheduleCache';
import {
  scheduleEntryRemoteId,
  scheduleEntrySubtitle,
  scheduleEntryTitle,
} from '@/lib/schedule/mapSchedules';
import type { ScheduleDateState } from '@/lib/schedule/scheduleDate';
import { saveScheduleEntry } from '@/lib/schedule/saveScheduleEntry';
import type {
  FeedingEntryState,
  GroomingEntryState,
  MedicineEntryState,
  ScheduleSectionKey,
  ScheduleSectionsState,
  VaccinationEntryState,
  WalkEntryState,
} from '@/lib/schedule/types';
import { fetchGroomingTypes } from '@/services/grooming/groomingApi';
import { fetchPetPermissions } from '@/services/schedules/feedingApi';
import { updatePet } from '@/services/pets/petApi';
import { setActivePetCache } from '@/lib/pet/activePetCache';
import type { GroomingTypeOption } from '@/types/grooming';
import { ScheduleSectionCard } from './ScheduleSectionCard';
import { ScheduleEntrySummaryCard } from './ScheduleEntrySummaryCard';
import { LogFoodSheet } from '../log-food/LogFoodSheet';
import { LogWalkSheet } from '../log-walk/LogWalkSheet';
import { LogMedicineSheet } from '../log-medicine/LogMedicineSheet';
import { LogVaccinationSheet } from '../log-vaccination/LogVaccinationSheet';
import { LogGroomingSheet } from '../log-grooming/LogGroomingSheet';
import { SCHEDULE_SECTIONS, type ScheduleSectionTheme } from './scheduleTheme';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { scheduleFieldStyles } from './scheduleStyles';

type EditorEntry =
  | FeedingEntryState
  | WalkEntryState
  | MedicineEntryState
  | VaccinationEntryState
  | GroomingEntryState;

interface EditorState {
  mode: 'add' | 'edit';
  section: ScheduleSectionTheme;
  entry: EditorEntry;
}

interface ScheduleSetupViewProps {
  onJournalPress?: () => void;
  onNotificationsPress?: () => void;
  /** Called after a successful toggle so the parent can force-reload pet state */
  onPetReload?: () => void;
}

function entryToScheduleDetailRow(
  key: ScheduleSectionKey,
  entry: EditorEntry,
): ScheduleDetailRow {
  const raw = entry.rawItem || {};

  if (key === 'feeding') {
    const fe = entry as FeedingEntryState;
    return {
      kind: 'feeding',
      item: {
        ...raw,
        _id: fe.scheduleId || fe.id || raw._id,
        id: fe.scheduleId || fe.id || raw.id,
        title: fe.mealType ? `${fe.mealType.charAt(0).toUpperCase() + fe.mealType.slice(1)} Feeding` : raw.title || 'Feeding',
        timeOfDay: dateToTimeHHmm(fe.feedingTime) || raw.timeOfDay,
        status: fe.status || raw.status || 'pending',
        isComplete: fe.isComplete ?? raw.isComplete,
        scheduleDate: fe.scheduleDate || raw.scheduleDate,
        reminder: fe.notificationsOn ?? raw.reminder,
        reminderMinutes: fe.reminderMinutes ?? raw.reminderMinutes,
        notes: fe.notes || raw.notes || raw.description,
        metadata: {
          ...raw.metadata,
          mealType: fe.mealType || raw.metadata?.mealType,
          amount: fe.amount || raw.metadata?.amount,
          unit: fe.unit || raw.metadata?.unit,
          notes: fe.notes || raw.metadata?.notes,
          reminder: fe.notificationsOn ?? raw.metadata?.reminder,
          reminderMinutes: fe.reminderMinutes ?? raw.metadata?.reminderMinutes,
        },
      } as any,
    };
  }

  if (key === 'walk') {
    const we = entry as WalkEntryState;
    return {
      kind: 'walk',
      item: {
        ...raw,
        _id: we.scheduleId || we.id || raw._id,
        id: we.scheduleId || we.id || raw.id,
        title: `${we.walkTime ? we.walkTime.charAt(0).toUpperCase() + we.walkTime.slice(1) : 'Daily'} Walk`,
        timeOfDay: dateToTimeHHmm(we.walkClockTime) || raw.timeOfDay,
        duration: Number(we.duration) || raw.duration || 30,
        status: we.status || raw.status || 'pending',
        isComplete: we.isComplete ?? raw.isComplete,
        scheduleDate: we.scheduleDate || raw.scheduleDate,
        reminder: we.notificationsOn ?? raw.reminder,
        reminderMinutes: we.reminderMinutes ?? raw.reminderMinutes,
        notes: we.notes || raw.notes || raw.description,
        metadata: {
          ...raw.metadata,
          walkTime: we.walkTime || raw.metadata?.walkTime,
          duration: Number(we.duration) || raw.metadata?.duration || 30,
          notes: we.notes || raw.metadata?.notes,
          reminder: we.notificationsOn ?? raw.metadata?.reminder,
          reminderMinutes: we.reminderMinutes ?? raw.metadata?.reminderMinutes,
        },
      } as any,
    };
  }

  if (key === 'medicine') {
    const me = entry as MedicineEntryState;
    return {
      kind: 'medicine',
      item: {
        ...raw,
        _id: me.scheduleId || me.id || raw._id,
        id: me.scheduleId || me.id || raw.id,
        title: me.medicineName || raw.title || 'Medicine',
        timeOfDay: dateToTimeHHmm(me.medicineTime) || raw.timeOfDay,
        status: me.status || raw.status || 'pending',
        isComplete: me.isComplete ?? raw.isComplete,
        scheduleDate: me.scheduleDate || raw.scheduleDate,
        reminder: me.reminderOn ?? raw.reminder,
        reminderMinutes: me.reminderMinutes ?? raw.reminderMinutes,
        totalPills: me.totalPills ?? raw.totalPills,
        remainingPills: me.totalPills ?? raw.remainingPills,
        notes: me.notes || raw.notes || raw.description,
        metadata: {
          ...raw.metadata,
          medicineName: me.medicineName || raw.metadata?.medicineName,
          dose: `${me.doseAmount} ${me.doseForm}`.trim() || raw.metadata?.dose,
          doseAmount: me.doseAmount || raw.metadata?.doseAmount,
          doseForm: me.doseForm || raw.metadata?.doseForm,
          frequency: me.frequency || raw.metadata?.frequency,
          daysOfWeek: me.daysOfWeek || raw.metadata?.daysOfWeek,
          totalPills: me.totalPills ?? raw.metadata?.totalPills,
          remainingPills: me.totalPills ?? raw.metadata?.remainingPills,
          notes: me.notes || raw.metadata?.notes,
          reminder: me.reminderOn ?? raw.metadata?.reminder,
          reminderMinutes: me.reminderMinutes ?? raw.metadata?.reminderMinutes,
        },
      } as any,
    };
  }

  if (key === 'vaccination') {
    const ve = entry as VaccinationEntryState;
    return {
      kind: 'vaccination',
      item: {
        ...raw,
        _id: ve.scheduleId || ve.id || raw._id,
        id: ve.scheduleId || ve.id || raw.id,
        title: ve.vaccineName ? `${ve.vaccineName} Vaccine` : raw.title || 'Vaccination',
        startDate: ve.scheduleDate?.singleDate ? ve.scheduleDate.singleDate.toISOString() : (raw.startDate || (raw.scheduleDate ? String(raw.scheduleDate) : undefined)),
        scheduleDate: ve.scheduleDate || raw.scheduleDate,
        status: ve.status || raw.status || 'pending',
        isComplete: ve.isComplete ?? raw.isComplete,
        isRecurring: ve.isRecurring ?? raw.isRecurring,
        recurrenceInterval: ve.recurrenceInterval ?? raw.recurrenceInterval,
        reminder: ve.reminderOn ?? raw.reminder,
        reminderTime: dateToTimeHHmm(ve.reminderTime) || raw.reminderTime,
        frequency: ve.frequency || raw.frequency,
        notes: ve.notes || raw.notes || raw.description,
        metadata: {
          ...raw.metadata,
          vaccineName: ve.vaccineName || raw.metadata?.vaccineName,
          isRecurring: ve.isRecurring ?? raw.metadata?.isRecurring,
          recurrenceInterval: ve.recurrenceInterval ?? raw.metadata?.recurrenceInterval,
          frequency: ve.frequency || raw.metadata?.frequency,
          reminder: ve.reminderOn ?? raw.metadata?.reminder,
          reminderTime: dateToTimeHHmm(ve.reminderTime) || raw.metadata?.reminderTime,
          notes: ve.notes || raw.metadata?.notes,
        },
      } as any,
    };
  }

  const ge = entry as GroomingEntryState;
  return {
    kind: 'grooming',
    item: {
      ...raw,
      _id: ge.recordId || ge.id || raw._id,
      id: ge.recordId || ge.id || raw.id,
      groomingType: ge.groomingType || raw.groomingType || raw.type,
      scheduledDate: ge.scheduleDate?.singleDate ? ge.scheduleDate.singleDate.toISOString() : (raw.scheduledDate || raw.date),
      scheduleDate: ge.scheduleDate || raw.scheduleDate,
      status: ge.status || raw.status || 'pending',
      isComplete: ge.isComplete ?? raw.isComplete,
      reminderEnabled: ge.reminderOn ?? raw.reminderEnabled,
      notes: ge.notes || raw.notes,
      performedAt: ge.performedAt || raw.performedAt,
    } as any,
  };
}

function ScheduleEntriesSkeleton() {
  return (
    <View style={styles.entriesSkeleton}>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#FFFDF9',
            borderRadius: Radius.lg,
            padding: 12,
            
            borderColor: '#F1F5F9',
            gap: 12,
          }}
        >
          <SkeletonCircle size={40} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width="45%" height={15} borderRadius={4} />
            <Skeleton width="75%" height={12} borderRadius={4} />
          </View>
          <Skeleton width={32} height={32} borderRadius={8} />
        </View>
      ))}
    </View>
  );
}

// â”€â”€ Animated expandable chip â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface AnimatedChipProps {
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  isSelected: boolean;
  brandColor: string;
  brandBg: string;
  onPress: () => void;
}

function AnimatedChip({ label, icon, isSelected, onPress }: AnimatedChipProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.72}
      style={[styles.chipButton, isSelected && styles.chipButtonActive]}
    >
      <MaterialCommunityIcons
        name={icon}
        size={16}
        color={isSelected ? '#2D9D6E' : '#8A8178'}
      />
      <AppText
        style={styles.chipLabel}
        weight={isSelected ? '700' : '500'}
        color={isSelected ? '#2D9D6E' : '#8A8178'}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </TouchableOpacity>
  );
}

export function ScheduleSetupView({
  onJournalPress,
  onNotificationsPress,
  onPetReload,
}: ScheduleSetupViewProps) {
  const { clearance: tabBarClearance, fabBottom, fabClearance } = useTabBarLayout();
  const { token, user } = useAuth();
  const { pet, loading: petLoading } = useActivePet(token);
  const { unreadCount } = useNotifications(token);
  // Stable ref so focusReload closure always reads the latest pet without
  // needing pet as a dependency (which would loop).
  const petRef = useRef(pet);
  petRef.current = pet;
  const queryClient = useQueryClient();
  const { showToast, showErrorToast } = useToast();
  const {
    canViewSchedule,
    canEditSchedule,
    canViewJournal,
    canViewAnySchedule,
    accessBannerMessage,
  } = usePetPermissions(token, pet, user?._id);

  const isPremium = user?.premiumStatus === 'premium';
  const brandColor = '#2D9D6E';
  const brandBg = '#D9F2E6';

  const [sections, setSections] = useState<ScheduleSectionsState>(() => {
    if (pet?._id) {
      return (
        queryClient.getQueryData<ScheduleSectionsState>(['schedules', pet._id]) ??
        getCachedSchedules(pet._id) ??
        createInitialScheduleState()
      );
    }
    return createInitialScheduleState();
  });
  const [mealTypeOptions, setMealTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [unitOptions, setUnitOptions] = useState<{ value: string; label: string }[]>([]);
  const [groomingTypeOptions, setGroomingTypeOptions] = useState<GroomingTypeOption[]>([]);
  const [groomingVisible, setGroomingVisible] = useState(true);
  const [walkingVisible, setWalkingVisible] = useState(true);
  const [defaultMeal, setDefaultMeal] = useState('');
  const [defaultUnit, setDefaultUnit] = useState('');
  const [defaultGrooming, setDefaultGrooming] = useState('');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorSaving, setEditorSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [pendingDeleteInfo, setPendingDeleteInfo] = useState<{
    sectionMeta: ScheduleSectionTheme;
    remoteId: string;
    entry: EditorEntry;
  } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ScheduleSectionKey>('all');
  const SCHEDULES_PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const scrollRef = useRef<ScrollView>(null);
  const [fabMenuVisible, setFabMenuVisible] = useState(false);
  const [selectedDetailRow, setSelectedDetailRow] = useState<ScheduleDetailRow | null>(null);

  const groomingVisibleRef = useRef(groomingVisible);
  groomingVisibleRef.current = groomingVisible;

  const applyFeatureOptions = useCallback((options: ScheduleFeatureOptions) => {
    setMealTypeOptions(options.mealTypeOptions);
    setUnitOptions(options.unitOptions);
    setGroomingTypeOptions(options.groomingTypeOptions);
    setGroomingVisible(options.groomingVisible);
    setWalkingVisible(options.walkingVisible);
    setDefaultMeal(options.defaultMeal);
    setDefaultUnit(options.defaultUnit);
    setDefaultGrooming(options.defaultGrooming);
  }, []);

  const { data: querySections, isLoading: schedulesQueryLoading, refetch: refetchSchedules } = useQuery({
    queryKey: ['schedules', pet?._id],
    queryFn: async () => {
      if (!token || !pet?._id) return createInitialScheduleState();
      return loadExistingSchedules(token, pet._id, {
        groomingVisible: groomingVisibleRef.current,
        disabledCategories: pet.disabledCategories ?? [],
      });
    },
    enabled: Boolean(token && pet?._id && pet._id !== 'fallback-pet-id-123'),
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
  });

  useEffect(() => {
    if (querySections) {
      setSections(querySections);
      if (pet?._id) {
        setCachedSchedules(pet._id, querySections);
      }

      // Cleanup pending notifications that no longer exist in the database
      const activeIds: string[] = [];
      Object.values(querySections).forEach((section: any) => {
        if (section && Array.isArray(section.entries)) {
          section.entries.forEach((entry: any) => {
            if (entry._id) activeIds.push(entry._id);
            if (entry.id && entry.id !== entry._id) activeIds.push(entry.id);
          });
        }
      });
      void cleanupPendingNotifications(activeIds);
    } else if (!petLoading && !pet?._id) {
      setSections(createInitialScheduleState());
    }
  }, [querySections, pet?._id, petLoading]);

  const reloadSchedules = useCallback(
    async (petId: string) => {
      await queryClient.invalidateQueries({ queryKey: ['schedules', petId] });
      await refetchSchedules();
    },
    [queryClient, refetchSchedules],
  );

  // React Query handles background refreshes based on staleTime and explicit invalidation;
  // avoid forcing a full refetch on every tab focus so navigation is 0ms instant.

  useEffect(() => {
    if (!token || !pet?._id || pet._id === 'fallback-pet-id-123') {
      if (!petLoading) {
        setSections(createInitialScheduleState());
        setMealTypeOptions([]);
        setUnitOptions([]);
        setGroomingTypeOptions([]);
      }
      return;
    }

    const petId = pet._id;
    const localOptions = hydrateScheduleFeaturesFromSpecies(pet.species);
    applyFeatureOptions(localOptions);

    let cancelled = false;

    void (async () => {
      try {
        const [permsResult, groomingResult] = await Promise.allSettled([
          fetchPetPermissions(token, petId),
          fetchGroomingTypes(token, petId),
        ]);

        if (cancelled) return;

        const localFeatures = getSpeciesFeatures(pet.species);
        let remoteMealTypes = localFeatures.mealTypes;
        let remoteInventoryUnits = localFeatures.inventoryUnits;
        let remoteGroomingVisible = localOptions.groomingVisible;
        let remoteGroomingTypes = localOptions.groomingTypeOptions;
        let remoteWalkingVisible = localOptions.walkingVisible;

        if (permsResult.status === 'fulfilled' && permsResult.value.speciesFeatures) {
          const remote = permsResult.value.speciesFeatures;
          if (remote.mealTypes?.length) remoteMealTypes = remote.mealTypes;
          if (remote.inventoryUnits?.length) remoteInventoryUnits = remote.inventoryUnits;
          if (typeof remote.groomingVisible === 'boolean') {
            remoteGroomingVisible = remote.groomingVisible;
          }
          if (typeof remote.walkingVisible === 'boolean') {
            remoteWalkingVisible = remote.walkingVisible;
          }
        }

        if (groomingResult.status === 'fulfilled') {
          if (groomingResult.value.types?.length) {
            remoteGroomingTypes = groomingResult.value.types;
          }
          remoteGroomingVisible = groomingResult.value.groomingVisible;
        }

        applyFeatureOptions(
          featureOptionsFromRemote(pet.species, {
            mealTypes: remoteMealTypes,
            inventoryUnits: remoteInventoryUnits,
            groomingVisible: remoteGroomingVisible,
            groomingTypes: remoteGroomingTypes,
            walkingVisible: remoteWalkingVisible,
          }),
        );
      } catch (err) {
        console.error('Failed to load setup features:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, pet?._id, pet?.species, petLoading, applyFeatureOptions]);

  const toggleSection = async (key: ScheduleSectionKey, enabled: boolean) => {
    if (!token || !pet?._id) return;

    const currentDisabled = pet.disabledCategories || [];
    let newDisabled = [...currentDisabled];
    if (enabled) {
      newDisabled = newDisabled.filter((c) => c !== key);
    } else {
      if (!newDisabled.includes(key)) {
        newDisabled.push(key);
      }
    }

    // Optimistic UI update — apply toggle immediately
    setSections((prev) => ({
      ...prev,
      [key]: { ...prev[key], enabled },
    }));

    try {
      const updatedPet = await updatePet(token, pet._id, { disabledCategories: newDisabled });

      // Update the in-memory + AsyncStorage cache with fresh pet data
      setActivePetCache(token, updatedPet);

      // Force parent to re-read the updated pet from cache so focusReload
      // uses the correct disabledCategories on the next screen visit
      onPetReload?.();

      // Invalidate dashboard so Today's Schedule & counts reflect the change
      queryClient.invalidateQueries({ queryKey: ['dashboard', pet._id] });
    } catch (e) {
      // Rollback optimistic update on failure
      setSections((prev) => ({
        ...prev,
        [key]: { ...prev[key], enabled: !enabled },
      }));
      showToast(e instanceof Error ? e.message : 'Failed to update schedule status.');
    }
  };

  const createEntryForSection = (key: ScheduleSectionKey): EditorEntry => {
    if (key === 'feeding') return createFeedingEntry(defaultMeal, defaultUnit);
    if (key === 'walk') return createWalkEntry();
    if (key === 'medicine') return createMedicineEntry();
    if (key === 'vaccination') return createVaccinationEntry();
    return createGroomingEntry(defaultGrooming);
  };

  const openAddEditor = (sectionMeta: ScheduleSectionTheme) => {
    setEditorError(null);
    setEditor({
      mode: 'add',
      section: sectionMeta,
      entry: createEntryForSection(sectionMeta.key),
    });
  };

  const openEditEditor = (sectionMeta: ScheduleSectionTheme, entry: EditorEntry) => {
    setEditorError(null);
    setEditor({
      mode: 'edit',
      section: sectionMeta,
      entry: { ...entry },
    });
  };

  const closeEditor = () => {
    if (editorSaving) return;
    setEditor(null);
    setEditorError(null);
  };

  const applySavedScheduleToCaches = useCallback(
    (sectionKey: ScheduleSectionKey, saved: any, entry: EditorEntry) => {
      if (!pet?._id) return;
      const savedId =
        saved?._id || saved?.id || (entry as any).scheduleId || (entry as any).recordId;
      const nowIso = new Date().toISOString();
      const existingRaw = (entry as any).rawItem || {};
      const optimisticEntry: EditorEntry = {
        ...(entry as any),
        ...(sectionKey === 'grooming'
          ? { recordId: savedId }
          : { scheduleId: savedId }),
        isActive: true,
        rawItem: {
          ...existingRaw,
          ...(saved || {}),
          createdAt: (saved as any)?.createdAt || existingRaw.createdAt || nowIso,
          updatedAt: (saved as any)?.updatedAt || nowIso,
        },
      };

      const isEdit = Boolean((entry as any).scheduleId || (entry as any).recordId);

      setSections((prev) => {
        const currentList = prev[sectionKey].entries;
        const nextList = isEdit
          ? currentList.map((item) =>
              (scheduleEntryRemoteId(sectionKey, item) || (item as any)._id) === savedId
                ? optimisticEntry
                : item
            )
          : [optimisticEntry, ...currentList];
        const nextSections = {
          ...prev,
          [sectionKey]: { ...prev[sectionKey], entries: nextList },
        };
        queryClient.setQueryData(['schedules', pet._id], nextSections);
        setCachedSchedules(pet._id, nextSections);
        return nextSections;
      });

      if (saved && savedId) {
        const dashItem = {
          ...saved,
          createdAt: saved.createdAt || nowIso,
          updatedAt: saved.updatedAt || nowIso,
        };
        queryClient.setQueriesData({ queryKey: ['dashboard', pet._id] }, (prevDash: any) => {
          if (!prevDash?.todaySchedules) return prevDash;
          const catList = Array.isArray(prevDash.todaySchedules[sectionKey])
            ? prevDash.todaySchedules[sectionKey]
            : [];
          const exists = catList.some((x: any) => (x._id || x.id) === savedId);
          const nextCatList = exists
            ? catList.map((x: any) => ((x._id || x.id) === savedId ? { ...x, ...dashItem } : x))
            : [dashItem, ...catList];
          return {
            ...prevDash,
            todaySchedules: {
              ...prevDash.todaySchedules,
              [sectionKey]: nextCatList,
            },
          };
        });
      }

      void queryClient.invalidateQueries({ queryKey: ['dashboard', pet._id] });
      void reloadSchedules(pet._id);
    },
    [pet?._id, queryClient, reloadSchedules],
  );

  const handleEditorSave = async () => {
    if (!editor || !token || !pet?._id || editorSaving) return;

    setEditorSaving(true);
    setEditorError(null);

    try {
      const saved = await saveScheduleEntry(token, pet._id, editor.section.key, editor.entry, {
        groomingVisible,
      });

      const savedId = saved?._id || saved?.id || (editor.entry as any).scheduleId || (editor.entry as any).recordId;
      const sectionKey = editor.section.key;
      const nowIso = new Date().toISOString();
      const existingRaw = (editor.entry as any).rawItem || {};
      const optimisticEntry: EditorEntry = {
        ...(editor.entry as any),
        ...(sectionKey === 'grooming'
          ? { recordId: savedId }
          : { scheduleId: savedId }),
        isActive: true,
        rawItem: {
          ...existingRaw,
          ...(saved || {}),
          createdAt: (saved as any)?.createdAt || existingRaw.createdAt || nowIso,
          updatedAt: (saved as any)?.updatedAt || nowIso,
        },
      };

      // Optimistically update local sections & React Query schedules cache immediately (0ms UI update)
      setSections((prev) => {
        const currentList = prev[sectionKey].entries;
        const nextList =
          editor.mode === 'add'
            ? [optimisticEntry, ...currentList]
            : currentList.map((item) =>
                (scheduleEntryRemoteId(sectionKey, item) || (item as any)._id) === savedId
                  ? optimisticEntry
                  : item
              );
        const nextSections = {
          ...prev,
          [sectionKey]: { ...prev[sectionKey], entries: nextList },
        };
        queryClient.setQueryData(['schedules', pet._id], nextSections);
        setCachedSchedules(pet._id, nextSections);
        return nextSections;
      });

      // Optimistically upsert into Home Today dashboard cache too
      if (saved && savedId) {
        queryClient.setQueriesData({ queryKey: ['dashboard', pet._id] }, (prevDash: any) => {
          if (!prevDash?.todaySchedules) return prevDash;
          const catList = Array.isArray(prevDash.todaySchedules[sectionKey])
            ? prevDash.todaySchedules[sectionKey]
            : [];
          const exists = catList.some((x: any) => (x._id || x.id) === savedId);
          const nextCatList = exists
            ? catList.map((x: any) => ((x._id || x.id) === savedId ? { ...x, ...saved } : x))
            : [saved, ...catList];
          return {
            ...prevDash,
            todaySchedules: {
              ...prevDash.todaySchedules,
              [sectionKey]: nextCatList,
            },
          };
        });
      }

      void queryClient.invalidateQueries({ queryKey: ['dashboard', pet._id] });
      setEditorSaving(false);
      setEditor(null);
      const msg = editor.mode === 'add' ? 'Schedule added successfully.' : 'Schedule updated successfully.';
      showToast(msg);
      void reloadSchedules(pet._id);
    } catch (e) {
      setEditorSaving(false);
      const err = e instanceof Error ? e.message : 'Unable to save schedule.';
      setEditorError(err);
      showToast(err);
    } finally {
      setEditorSaving(false);
    }
  };

  const confirmDeleteEntry = (sectionMeta: ScheduleSectionTheme, entry: EditorEntry) => {
    const remoteId = scheduleEntryRemoteId(sectionMeta.key, entry) || (entry as any)._id || (entry as any).id || (entry as any).scheduleId || (entry as any).recordId;
    console.log('[confirmDeleteEntry] key:', sectionMeta.key, 'remoteId:', remoteId, 'hasToken:', !!token);
    if (!remoteId || !token) {
      console.warn('[confirmDeleteEntry] Aborted. remoteId or token missing.');
      return;
    }

    setPendingDeleteInfo({
      sectionMeta,
      remoteId,
      entry,
    });
    setDeleteModalVisible(true);
  };

  const handleDeleteEntry = async (
    key: ScheduleSectionKey,
    remoteId: string,
    entry: EditorEntry,
  ) => {
    console.log('[handleDeleteEntry] key:', key, 'remoteId:', remoteId, 'petId:', pet?._id, 'deletingId:', deletingId);
    if (!token || !pet?._id || deletingId === remoteId) {
      console.warn('[handleDeleteEntry] Aborted due to missing token/petId or already deleting.');
      return;
    }

    setDeletingId(remoteId);

    // Optimistic UI removal — immediately hide the entry before the API call
    const removedEntryId = entry.id;
    console.log('[handleDeleteEntry] Optimistically removing entry ID:', removedEntryId);
    setSections((prev) => {
      const section = prev[key];
      return {
        ...prev,
        [key]: {
          ...section,
          // Filter by local entry.id (generated client-side UUID, always unique)
          entries: (section.entries as EditorEntry[]).filter((e) => e.id !== removedEntryId),
        },
      };
    });

    try {
      console.log('[handleDeleteEntry] Calling deleteScheduleEntry API...');
      await deleteScheduleEntry(token, key, remoteId);
      await cancelTaskNotifications(remoteId);
      console.log('[handleDeleteEntry] API succeeded. Optimistically updating cache, invalidating queries and reloading...');
      
      // Optimistically remove from dashboard todaySchedules & upcomingTasks
      queryClient.setQueryData(['dashboard', pet._id], (prev: any) => {
        if (!prev) return prev;
        const newTodaySchedules = { ...prev.todaySchedules };
        if (newTodaySchedules[key]) {
          newTodaySchedules[key] = newTodaySchedules[key].filter(
            (item: any) => item._id !== remoteId && item.id !== remoteId
          );
        }
        const newUpcomingTasks = (prev.upcomingTasks || []).filter(
          (task: any) => task.id !== remoteId && task._id !== remoteId
        );
        return {
          ...prev,
          todaySchedules: newTodaySchedules,
          upcomingTasks: newUpcomingTasks,
        };
      });

      queryClient.invalidateQueries({ queryKey: ['dashboard', pet._id] });
      setDeletingId(null);
      showToast('Schedule deleted.');
      // Reload in background to sync server state (no loading flash)
      void reloadSchedules(pet._id);
    } catch (e) {
      console.error('[handleDeleteEntry] API failed:', e);
      setDeletingId(null);
      // Rollback optimistic removal on failure
      const err = e instanceof Error ? e.message : 'Unable to delete schedule.';
      showErrorToast(err);
      void reloadSchedules(pet._id);
    } finally {
      setDeletingId(null);
    }
  };

  const isSectionApplicable = useCallback((key: ScheduleSectionKey) => {
    if (key === 'grooming') return groomingVisible;
    if (key === 'walk') return walkingVisible;
    return true;
  }, [groomingVisible, walkingVisible]);

  const visibleSections = SCHEDULE_SECTIONS.filter(
    (section) => canViewSchedule(section.key),
  );

  const filterChips: { key: 'all' | ScheduleSectionKey; label: string; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'] }[] = [
    { key: 'all',        label: 'All',      icon: 'view-grid-outline' },
    { key: 'feeding',   label: 'Feeding',   icon: 'bowl-mix-outline' },
    { key: 'walk',      label: 'Walks',     icon: 'paw' },
    { key: 'grooming',  label: 'Grooming',  icon: 'content-cut' },
    { key: 'medicine',  label: 'Medicine',  icon: 'pill' },
    { key: 'vaccination', label: 'Vaccines', icon: 'shield-plus-outline' },
  ];

  const filteredChips = filterChips.filter(
    (chip) => chip.key === 'all' || visibleSections.some((s) => s.key === chip.key)
  );

  const getEntryTime = (key: ScheduleSectionKey, entry: EditorEntry): Date => {
    if (key === 'feeding') return (entry as FeedingEntryState).feedingTime ?? new Date();
    if (key === 'walk') return (entry as WalkEntryState).walkClockTime ?? new Date();
    if (key === 'medicine') return (entry as MedicineEntryState).medicineTime ?? new Date();
    if (key === 'vaccination') return (entry as VaccinationEntryState).reminderTime ?? new Date();
    if (key === 'grooming') {
      const gDate = (entry as GroomingEntryState).scheduleDate.singleDate || new Date();
      return gDate;
    }
    return new Date();
  };

  const timelineItems = useMemo(() => {
    const list: {
      key: ScheduleSectionKey;
      entry: EditorEntry;
      time: Date;
      title: string;
      subtitle: string;
      sectionMeta: ScheduleSectionTheme;
    }[] = [];

    visibleSections.forEach((sectionMeta) => {
      if (selectedCategory !== 'all' && selectedCategory !== sectionMeta.key) {
        return;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const sectionState = sections[sectionMeta.key];
      const visibleEntries = sectionState.entries.filter((entry: any) => {
        // Basic completion checks
        if (
          entry.status === 'done' ||
          entry.status === 'skipped' ||
          entry.isComplete ||
          (sectionMeta.key === 'grooming' && entry.performedAt)
        ) {
          return false;
        }

        // Hide expired single-day or date-range schedules
        const dateMode = entry.scheduleDate?.mode;
        if (dateMode === 'single' && entry.scheduleDate?.singleDate) {
          const sDate = new Date(entry.scheduleDate.singleDate);
          sDate.setHours(0, 0, 0, 0);
          if (sDate < today) return false;
        }
        if (dateMode === 'range' && entry.scheduleDate?.endDate) {
          const eDate = new Date(entry.scheduleDate.endDate);
          eDate.setHours(0, 0, 0, 0);
          if (eDate < today) return false;
        }

        return true;
      });

      visibleEntries.forEach((entry) => {
        list.push({
          key: sectionMeta.key,
          entry,
          time: getEntryTime(sectionMeta.key, entry),
          title: scheduleEntryTitle(sectionMeta.key, entry),
          subtitle: scheduleEntrySubtitle(sectionMeta.key, entry),
          sectionMeta,
        });
      });
    });

    const getNextScheduledTs = (key: ScheduleSectionKey, entry: any, entryTime: Date): number => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      let targetDay = new Date(todayStart);
      const dateMode = entry?.scheduleDate?.mode;

      if (dateMode === 'single' && entry?.scheduleDate?.singleDate) {
        const parsed = new Date(entry.scheduleDate.singleDate);
        if (!Number.isNaN(parsed.getTime())) {
          parsed.setHours(0, 0, 0, 0);
          targetDay = parsed;
        }
      } else if (dateMode === 'range' && entry?.scheduleDate?.startDate) {
        const parsed = new Date(entry.scheduleDate.startDate);
        if (!Number.isNaN(parsed.getTime())) {
          parsed.setHours(0, 0, 0, 0);
          targetDay = parsed > todayStart ? parsed : todayStart;
        }
      } else if (key === 'vaccination' && (entry?.nextDueDate || entry?.date)) {
        const parsed = new Date(entry.nextDueDate || entry.date);
        if (!Number.isNaN(parsed.getTime())) {
          parsed.setHours(0, 0, 0, 0);
          targetDay = parsed;
        }
      } else if (key === 'grooming' && (entry?.date || entry?.scheduledAt)) {
        const parsed = new Date(entry.date || entry.scheduledAt);
        if (!Number.isNaN(parsed.getTime())) {
          parsed.setHours(0, 0, 0, 0);
          targetDay = parsed;
        }
      }

      const minutes = entryTime.getHours() * 60 + entryTime.getMinutes();
      return targetDay.getTime() + minutes * 60_000;
    };

    return list.sort((a, b) => {
      const schedA = getNextScheduledTs(a.key, a.entry, a.time);
      const schedB = getNextScheduledTs(b.key, b.entry, b.time);
      if (schedA !== schedB) {
        return schedA - schedB;
      }
      const timeA = a.time.getHours() * 60 + a.time.getMinutes();
      const timeB = b.time.getHours() * 60 + b.time.getMinutes();
      return timeA - timeB;
    });
  }, [sections, visibleSections, selectedCategory]);

  const insets = useSafeAreaInsets();
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const handleManualRefresh = useCallback(async () => {
    if (!pet?._id) return;
    setManualRefreshing(true);
    try {
      await refetchSchedules();
    } finally {
      setManualRefreshing(false);
    }
  }, [pet?._id, refetchSchedules]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScheduleScreenHeader
        notificationCount={unreadCount}
        onNotificationsPress={onNotificationsPress}
        onJournalPress={canViewJournal ? onJournalPress : undefined}
        showJournal={canViewJournal}
        isPremium={isPremium}
        topInset={insets.top}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: fabClearance, flexGrow: 1 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={manualRefreshing}
              onRefresh={handleManualRefresh}
              tintColor={brandColor}
            />
          }
        >
         

          {/* Category Chips Selector */}
          {pet && canViewAnySchedule && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsContainer}
              contentContainerStyle={styles.chipsContent}
            >
              {filteredChips.map((chip) => {
                const isSelected = selectedCategory === chip.key;
                return (
                  <AnimatedChip
                    key={chip.key}
                    label={chip.label}
                    icon={chip.icon}
                    isSelected={isSelected}
                    brandColor={brandColor}
                    brandBg={brandBg}
                    onPress={() => {
                      setSelectedCategory(chip.key);
                      setCurrentPage(1);
                    }}
                  />
                );
              })}
            </ScrollView>
          )}

          {accessBannerMessage ? <View style={{ marginVertical: 12, padding: 12, backgroundColor: '#E3F2FD', borderRadius: 8 }}><AppText variant="caption">{accessBannerMessage}</AppText></View> : null}

          {!pet && !petLoading ? (
            <View style={styles.emptyBox}>
              <AppText variant="bodySmall" color={HomeTheme.textMuted}>
                Add a pet from the Home tab to start building their care schedule.
              </AppText>
            </View>
          ) : !canViewAnySchedule && !(schedulesQueryLoading || (petLoading && !pet)) ? (
            <View style={styles.emptyBox}>
              <AppText variant="bodySmall" color={HomeTheme.textMuted}>
                Schedule access was not shared for this pet. Switch pets or ask the owner to update your permissions.
              </AppText>
            </View>
          ) : (
            <View style={[
              styles.timelineList,
              timelineItems.length === 0 && { flex: 1, justifyContent: 'center', paddingBottom: 0 }
            ]}>
              {timelineItems.length === 0 ? (
                <EmptyState
                  mascot={
                    selectedCategory === 'walk'
                      ? 'walk'
                      : selectedCategory === 'grooming'
                        ? 'grooming'
                        : 'schedule_empty'
                  }
                  mascotSize={120}
                  icon={
                    selectedCategory === 'all'
                      ? 'calendar-clock-outline'
                      : SCHEDULE_SECTIONS.find((s) => s.key === selectedCategory)?.icon || 'calendar-clock-outline'
                  }
                  title="No care routines yet"
                  description={
                    selectedCategory === 'all'
                      ? "Create feeding, walking, grooming, or medication schedules to keep your pet healthy and organised."
                      : `No ${filterChips.find((c) => c.key === selectedCategory)?.label?.toLowerCase() ?? selectedCategory} routines set up yet. Add one to get started.`
                  }
                  buttonLabel={
                    visibleSections.some((s) => (selectedCategory === 'all' || selectedCategory === s.key) && canEditSchedule(s.key) && isSectionApplicable(s.key))
                      ? selectedCategory === 'all'
                        ? 'Create First Schedule'
                        : `Add ${filterChips.find((c) => c.key === selectedCategory)?.label ?? 'Schedule'}`
                      : undefined
                  }
                  onButtonPress={() => {
                    if (selectedCategory === 'all') {
                      setFabMenuVisible(true);
                    } else {
                      const meta = SCHEDULE_SECTIONS.find((s) => s.key === selectedCategory);
                      if (meta && isSectionApplicable(meta.key)) openAddEditor(meta);
                    }
                  }}
                  buttonVariant="success"
                />
              ) : (() => {
                const totalPages = Math.max(1, Math.ceil(timelineItems.length / SCHEDULES_PAGE_SIZE));
                const safePage = Math.min(currentPage, totalPages);
                const startIdx = (safePage - 1) * SCHEDULES_PAGE_SIZE;
                const pageItems = timelineItems.slice(startIdx, startIdx + SCHEDULES_PAGE_SIZE);

                const goToPage = (next: number) => {
                  setCurrentPage(next);
                  scrollRef.current?.scrollTo({ y: 0, animated: true });
                };

                return (
                  <>
                    {pageItems.map(({ key, entry, title, subtitle, sectionMeta }) => {
                      const remoteId = scheduleEntryRemoteId(key, entry);
                      const canEdit = canEditSchedule(key);
                      return (
                        <ScheduleEntrySummaryCard
                          key={entry.id}
                          title={title}
                          subtitle={subtitle}
                          accentColor={sectionMeta.color}
                          accentBg={sectionMeta.bg}
                          iconName={sectionMeta.icon}
                          onPress={() => setSelectedDetailRow(entryToScheduleDetailRow(key, entry))}
                          onEdit={() => openEditEditor(sectionMeta, entry)}
                          onDelete={() => confirmDeleteEntry(sectionMeta, entry)}
                          deleting={!!remoteId && deletingId === remoteId}
                          readOnly={!canEdit}
                          isPremium={isPremium}
                        />
                      );
                    })}
                    {totalPages > 1 ? (
                      <View style={styles.paginationBar}>
                        <TouchableOpacity
                          style={styles.pageNavBtn}
                          onPress={() => goToPage(Math.max(1, safePage - 1))}
                          disabled={safePage <= 1}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name="chevron-back"
                            size={15}
                            color={safePage <= 1 ? '#C5BBAE' : '#2F6B4F'}
                          />
                          <AppText
                            variant="caption"
                            weight="600"
                            color={safePage <= 1 ? '#C5BBAE' : '#2F6B4F'}
                          >
                            Prev
                          </AppText>
                        </TouchableOpacity>

                        <AppText variant="caption" weight="600" color="#8A8178">
                          {`Page ${safePage} of ${totalPages}`}
                        </AppText>

                        <TouchableOpacity
                          style={styles.pageNavBtn}
                          onPress={() => goToPage(Math.min(totalPages, safePage + 1))}
                          disabled={safePage >= totalPages}
                          activeOpacity={0.7}
                        >
                          <AppText
                            variant="caption"
                            weight="600"
                            color={safePage >= totalPages ? '#C5BBAE' : '#2F6B4F'}
                          >
                            Next
                          </AppText>
                          <Ionicons
                            name="chevron-forward"
                            size={15}
                            color={safePage >= totalPages ? '#C5BBAE' : '#2F6B4F'}
                          />
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </>
                );
              })()}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Floating Action Button (FAB) */}
      {pet && canViewAnySchedule && visibleSections.some((s) => canEditSchedule(s.key)) && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: '#2D9D6E', bottom: fabBottom }]}
          onPress={() => {
            if (selectedCategory !== 'all') {
              const meta = SCHEDULE_SECTIONS.find((s) => s.key === selectedCategory);
              if (meta) openAddEditor(meta);
            } else {
              setFabMenuVisible(true);
            }
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color="#FFFDF9" />
        </TouchableOpacity>
      )}

      {/* FAB Category Selector Modal */}
      <SafeModal
        visible={fabMenuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFabMenuVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setFabMenuVisible(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <AppText variant="h3" weight="800" color={HomeTheme.text}>
                Add Care Schedule
              </AppText>
              <Pressable onPress={() => setFabMenuVisible(false)}>
                <Ionicons name="close" size={24} color={HomeTheme.textMuted} />
              </Pressable>
            </View>
            <View style={styles.modalList}>
              {visibleSections.map((section) => {
                const isApplicable = isSectionApplicable(section.key);
                const canEdit = canEditSchedule(section.key);
                const isDisabled = !isApplicable || !canEdit;

                return (
                  <TouchableOpacity
                    key={section.key}
                    style={[styles.modalItem, isDisabled && { opacity: 0.55 }]}
                    onPress={() => {
                      if (!isApplicable) {
                        showToast(`${section.title} is not applicable for ${pet?.species?.toLowerCase() ?? 'this pet'}.`, 'info');
                        return;
                      }
                      if (!canEdit) {
                        showToast(`You do not have permission to edit ${section.title.toLowerCase()}.`, 'info');
                        return;
                      }
                      setFabMenuVisible(false);
                      openAddEditor(section);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.modalIconWrap, { backgroundColor: isDisabled ? '#F1F5F9' : section.bg }]}>
                      <MaterialCommunityIcons 
                        name={section.icon} 
                        size={22} 
                        color={isDisabled ? '#94A3B8' : section.color} 
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText variant="body" weight="700" color={isDisabled ? '#94A3B8' : HomeTheme.text}>
                        {section.title}
                      </AppText>
                      {!isApplicable && (
                        <AppText variant="caption" color="#EF4444" weight="600" style={{ fontSize: 10, marginTop: 1 }}>
                          Not applicable for {pet?.species?.toLowerCase() ?? 'this species'}
                        </AppText>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </Pressable>
      </SafeModal>

      {editor?.section.key === 'feeding' ? (
        <LogFoodSheet
          visible
          petId={pet?._id ?? null}
          token={token}
          mode="schedule"
          mealTypeOptions={mealTypeOptions}
          unitOptions={unitOptions}
          initialEntry={editor.entry as FeedingEntryState}
          onSaved={(saved, savedEntry) => {
            if (savedEntry) {
              applySavedScheduleToCaches('feeding', saved, savedEntry);
            } else {
              queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
              if (pet?._id) void reloadSchedules(pet._id);
            }
          }}
          onClose={closeEditor}
          hasPermission={canEditSchedule('feeding')}
        />
      ) : null}

      {editor?.section.key === 'walk' ? (
        <LogWalkSheet
          visible
          petId={pet?._id ?? null}
          token={token}
          initialEntry={editor.entry as WalkEntryState}
          onSaved={(saved, savedEntry) => {
            if (savedEntry) {
              applySavedScheduleToCaches('walk', saved, savedEntry);
            } else {
              queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
              if (pet?._id) void reloadSchedules(pet._id);
            }
          }}
          onClose={closeEditor}
          isReadOnly={!canEditSchedule('walk')}
        />
      ) : null}

      {editor?.section.key === 'medicine' ? (
        <LogMedicineSheet
          visible
          petId={pet?._id ?? null}
          token={token}
          initialEntry={editor.entry as MedicineEntryState}
          onSaved={(saved, savedEntry) => {
            if (savedEntry) {
              applySavedScheduleToCaches('medicine', saved, savedEntry);
            } else {
              queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
              if (pet?._id) void reloadSchedules(pet._id);
            }
          }}
          onClose={closeEditor}
          isReadOnly={!canEditSchedule('medicine')}
        />
      ) : null}

      {editor?.section.key === 'vaccination' ? (
        <LogVaccinationSheet
          visible
          petId={pet?._id ?? null}
          token={token}
          initialEntry={editor.entry as VaccinationEntryState}
          onSaved={(saved, savedEntry) => {
            if (savedEntry) {
              applySavedScheduleToCaches('vaccination', saved, savedEntry);
            } else {
              queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
              if (pet?._id) void reloadSchedules(pet._id);
            }
          }}
          onClose={closeEditor}
          isReadOnly={!canEditSchedule('vaccination')}
        />
      ) : null}

      {editor?.section.key === 'grooming' ? (
        <LogGroomingSheet
          visible
          petId={pet?._id ?? null}
          token={token}
          typeOptions={groomingTypeOptions}
          groomingVisible={groomingVisible}
          initialEntry={editor.entry as GroomingEntryState}
          onSaved={(saved, savedEntry) => {
            if (savedEntry) {
              applySavedScheduleToCaches('grooming', saved, savedEntry);
            } else {
              queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
              if (pet?._id) void reloadSchedules(pet._id);
            }
          }}
          onClose={closeEditor}
          isReadOnly={!canEditSchedule('grooming')}
        />
      ) : null}

      <AppConfirmModal
        visible={deleteModalVisible}
        title="Delete Schedule?"
        message="Are you sure you want to delete this schedule? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={async () => {
          if (pendingDeleteInfo) {
            setDeleteModalVisible(false);
            await handleDeleteEntry(
              pendingDeleteInfo.sectionMeta.key,
              pendingDeleteInfo.remoteId,
              pendingDeleteInfo.entry,
            );
            setPendingDeleteInfo(null);
          }
        }}
        onCancel={() => {
          setDeleteModalVisible(false);
          setPendingDeleteInfo(null);
        }}
      />

      <ScheduleDetailSheet
        visible={!!selectedDetailRow}
        row={selectedDetailRow}
        onClose={() => setSelectedDetailRow(null)}
        showActions={false}
        isPremium={isPremium}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 4,
  },
  subtitle: {
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  awaitingPet: {
    marginBottom: Spacing.lg,
  },
  entriesSkeleton: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  emptyBox: {
    backgroundColor: HomeTheme.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  emptyHintBox: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  emptyHintIcon: {
    marginBottom: Spacing.sm,
    opacity: 0.85,
  },
  chipsContainer: {
    marginBottom: 6,
    maxHeight: 38,
  },
  chipsContent: {
    gap: 6,
    paddingRight: Spacing.lg,
    alignItems: 'center',
  },
  chipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'transparent',
  },
  chipButtonActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  chipLabel: {
    fontSize: 12,
  },
  timelineList: {
    gap: 0,
    paddingBottom: 72,
  },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingHorizontal: 6,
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
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 5.5,
      },
      android: { elevation: 8 },
    }),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalList: {
    gap: Spacing.sm,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F5',
  },
  modalIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
