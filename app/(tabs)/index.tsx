import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { Alert, ScrollView, StyleSheet, View, AppState, RefreshControl, ActivityIndicator } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';
import { type Href, useFocusEffect } from 'expo-router';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { useNotificationStore } from '@/context/NotificationContext';

import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { log } from '@/lib/log';
import { getErrorMessage } from '@/lib/api/errors';

import {
    HomeHeader,
    PetProfileCard,
    QuickActionsSection,
    PetBirthdayBanner,
    TodaysScheduleSection,
    EmptyPetStateCard,
} from '@/components/home';

import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import { usePets } from '@/hooks/usePets';
import { useDashboardQuery } from '@/hooks/useDashboardQuery';
import { useTimezone } from '@/hooks/useTimezone';
import { formatInTimeZone, parseSafeDate } from '@/lib/timezone';
import { isScheduleActiveOnDate } from '@/lib/schedule/scheduleRecurrence';
import { useToast } from '@/hooks/useToast';
import { PetSwitcherSheet } from '@/components/pet/PetSwitcherSheet';
import { useQueryClient } from '@tanstack/react-query';
import { prefetchAllPetTabData } from '@/lib/query/prefetchQueries';

import { resolveMediaUrl } from '@/lib/mediaUrl';

import { activatePetSession } from '@/lib/pet/activatePetSession';
import { isBirthdayToday } from '@/lib/pet/birthdayUtils';
import { dashboardTaskModule } from '@/lib/pet/petPermissionAccess';
import { getSpeciesFeatures } from '@/lib/species/speciesFeatures';

import { petToProfileProps, formatPetAge } from '@/services/pets/petDisplay';
import { useActiveWalk } from '@/context/ActiveWalkContext';
import { ActiveWalkOverlay } from '@/components/home/ActiveWalkOverlay';

import { AuthInfoBanner } from '@/components/auth/AuthInfoBanner';

import { LogFoodSheet } from '@/components/log-food';

import { LogGroomingSheet } from '@/components/log-grooming';

import { GroomingManageSheet } from '@/components/log-grooming/GroomingManageSheet';

import { LogJournalSheet } from '@/components/journal';

import { LogMedicineSheet } from '@/components/log-medicine';

import { LogWalkSheet } from '@/components/log-walk';

import { LogVaccinationSheet } from '@/components/log-vaccination';

import {
  mapActivityTypeToCategory,
  formatEntryTitle,
  categoryToMaterialIcon,
  isJournalEntryValidForTargetDate,
} from '@/lib/journal/journalMappers';

import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { canAddAnotherPet } from '@/lib/premium/canAddPet';
import { HomeTheme, Spacing } from '@/constants/theme';
import { SkeletonDashboard } from '@/components/ui/skeletons';
import type { FeedingScheduleItem } from '@/types/feeding';
import type { WalkScheduleItem } from '@/types/walk';
import type { MedicineScheduleItem } from '@/types/medicine';
import type { GroomingRecord } from '@/types/grooming';
import type { VaccinationScheduleItem } from '@/types/vaccination';
import type { ApiPet } from '@/types/pet';
import { QrScannerModal } from '@/components/family/QrScannerModal';
import { AcceptInviteModal } from '@/components/family/AcceptInviteModal';
import { deleteFeedingSchedule } from '@/services/schedules/feedingApi';
import { deleteWalkSchedule } from '@/services/schedules/walkApi';
import { deleteMedicineSchedule } from '@/services/schedules/medicineApi';
import { deleteGroomingRecord } from '@/services/grooming/groomingApi';
import { deleteVaccinationSchedule } from '@/services/schedules/vaccinationApi';



function formatDateLabel(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, 'EEEE, MMMM d');
}



const ACTIVITY_COLORS: Record<string, { color: string; bg: string }> = {
  food: { color: '#D97706', bg: '#FEF3C7' },
  walk: { color: '#2563EB', bg: '#DBEAFE' },
  medicine: { color: '#9333EA', bg: '#F3E8FF' },
  grooming: { color: '#0D9488', bg: '#CCFBF1' },
  vaccination: { color: '#DB2777', bg: '#FCE7F3' },
  general: { color: '#4B5563', bg: '#F3F4F6' },
};

export default function HomeScreen() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const { timezone } = useTimezone();
  const { clearance: tabBarClearance } = useTabBarLayout();
  const { paddingLeft, paddingRight, tabletConstraintStyle } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const router = useDebouncedRouter();
  const { activeWalk } = useActiveWalk();

  const { token, user, setSession } = useAuth();

  const { pet, loading, reload: reloadPet } = useActivePet(token);
  const effectivePet = pet;
  const effectiveLoading = loading && !effectivePet;

  const petPermissions = usePetPermissions(token, effectivePet, user?._id);
  const {
    canView,
    canEdit,
    canViewJournal,
    isOwner,
    accessBannerMessage,
  } = petPermissions;

  const { pets, switchingId, switchPet, reload: reloadPets } = usePets(
    token,
    effectivePet?._id ?? user?.activePetId,
    user?._id,
  );

  const {
    data: dashboardData,
    isLoading: dashboardLoading,
    isFetching: dashboardFetching,
    refetch: refetchDashboard,
    completeFeeding,
    skipFeeding,
    completeWalk,
    skipWalk,
    completeMedicine,
    skipMedicine,
    completeGrooming,
    completeVaccination,
    cancelWalk,
    reopenTask,
  } = useDashboardQuery(token, effectivePet?._id, false);

  const { showToast } = useToast();

  const [isDataFresh, setIsDataFresh] = useState(true);
  const lastSyncDateRef = useRef(new Date().toDateString());

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        const today = new Date().toDateString();
        if (lastSyncDateRef.current !== today) {
          setIsDataFresh(false);
          lastSyncDateRef.current = today;
          void refetchDashboard().finally(() => {
            setIsDataFresh(true);
          });
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refetchDashboard]);

  useFocusEffect(
    useCallback(() => {
      // Validate on focus
      const today = new Date().toDateString();
      if (lastSyncDateRef.current !== today) {
        setIsDataFresh(false);
        lastSyncDateRef.current = today;
        void refetchDashboard().finally(() => {
          setIsDataFresh(true);
        });
      } else {
        void refetchDashboard();
      }
    }, [refetchDashboard])
  );

  const deduplicateByIdOrProps = <T extends { _id?: string; id?: string }>(
    array: T[],
    keyFn: (item: T) => string
  ): T[] => {
    const seenIds = new Set<string>();
    const seenKeys = new Set<string>();
    return array.filter((item) => {
      const id = item._id || item.id;
      if (id) {
        if (seenIds.has(id)) return false;
        seenIds.add(id);
      }
      const key = keyFn(item);
      if (key && key !== '--' && key !== '---') {
        if (seenKeys.has(key)) return false;
        seenKeys.add(key);
      }
      return true;
    });
  };

  const isDateWithinRange = useCallback(
    (s: any) => {
      return isScheduleActiveOnDate(s, new Date(), timezone);
    },
    [timezone],
  );

  const effectiveDashboardData = dashboardData;

  const rawFeeding = (effectiveDashboardData?.todaySchedules?.feeding ?? []).filter(isDateWithinRange);
  const feedingSchedules = useMemo(() =>
    deduplicateByIdOrProps<FeedingScheduleItem>(rawFeeding, () => ''),
    [rawFeeding]
  );

  const rawWalk = (effectiveDashboardData?.todaySchedules?.walk ?? []).filter(isDateWithinRange);
  const walkSchedules = useMemo(() =>
    deduplicateByIdOrProps<WalkScheduleItem>(rawWalk, () => ''),
    [rawWalk]
  );

  const rawMedicine = (effectiveDashboardData?.todaySchedules?.medicine ?? []).filter(isDateWithinRange);
  const medicineSchedules = useMemo(() =>
    deduplicateByIdOrProps<MedicineScheduleItem>(rawMedicine, () => ''),
    [rawMedicine]
  );

  const rawGrooming = (effectiveDashboardData?.todaySchedules?.grooming ?? []).filter(isDateWithinRange);
  const groomingRecords = useMemo(() =>
    deduplicateByIdOrProps<GroomingRecord>(rawGrooming, () => ''),
    [rawGrooming]
  );

  const rawVaccination = (effectiveDashboardData?.todaySchedules?.vaccination ?? []).filter(isDateWithinRange);
  const vaccinationSchedules = useMemo(() =>
    deduplicateByIdOrProps<VaccinationScheduleItem>(rawVaccination, () => ''),
    [rawVaccination]
  );

  const rawTasks = (effectiveDashboardData?.upcomingTasks ?? []).filter((task: any) => {
    // For upcoming tasks, check if the date is scheduled for today (supporting multiple field formats)
    const taskDateStr = task.scheduledDate || task.date || task.dateTime || task.scheduleDate;
    if (taskDateStr) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const scheduled = new Date(taskDateStr);
      scheduled.setHours(0, 0, 0, 0);
      if (today < scheduled || today > scheduled) return false;
    }
    return true;
  });
  const dashboardTasks = useMemo(() => 
    deduplicateByIdOrProps(rawTasks, (s: any) => `${s.scheduledDate || ''}-${s.title || ''}-${s.timeOfDay || ''}`),
    [rawTasks]
  );
  const { unreadCount: globalUnreadCount, setUnreadCount } = useNotificationStore();

  useEffect(() => {
    if (effectiveDashboardData?.notifications?.unreadCount !== undefined) {
      setUnreadCount(effectiveDashboardData.notifications.unreadCount);
    }
  }, [effectiveDashboardData?.notifications?.unreadCount, setUnreadCount]);

  const unreadCount = globalUnreadCount;
  
  const scheduleLoading = dashboardLoading && !dashboardFetching;

  const visibleFeedingSchedules = feedingSchedules;
  const visibleWalkSchedules = walkSchedules;
  const visibleMedicineSchedules = medicineSchedules;
  const visibleGroomingRecords = groomingRecords;
  const visibleVaccinationSchedules = vaccinationSchedules;



  const profileStats = effectiveDashboardData?.activePet;
  const isPremium = profileStats?.isPremium ?? user?.premiumStatus === 'premium';

  const profile = useMemo(() => {
    let baseProfile: any = null;
    if (profileStats && profileStats.petId === effectivePet?._id) {
      baseProfile = {
        ...profileStats,
        species: profileStats.species || effectivePet?.species || '—',
        birthday: profileStats.birthday || effectivePet?.birthday,
        activity: profileStats.plan ? String(profileStats.plan).toUpperCase() : 'FREE',
        health: profileStats.weight != null ? `${profileStats.weight} ${String(profileStats.weightUnit || 'kg').toUpperCase()}` : '—',
        mood: profileStats.isPremium ? 'Premium' : 'Free',
      };
    } else if (effectivePet) {
      const mapped = petToProfileProps(effectivePet);
      baseProfile = {
        ...mapped,
        species: effectivePet.species || '—',
        activity: isPremium ? 'PREMIUM' : 'FREE',
        health: mapped.weight,
        mood: isPremium ? 'Premium' : 'Free',
      };
    } else if (profileStats) {
      baseProfile = {
        ...profileStats,
        species: profileStats.species || '—',
        activity: profileStats.plan ? String(profileStats.plan).toUpperCase() : 'FREE',
        health: profileStats.weight != null ? `${profileStats.weight} ${String(profileStats.weightUnit || 'kg').toUpperCase()}` : '—',
        mood: profileStats.isPremium ? 'Premium' : 'Free',
      };
    }

    if (baseProfile) {
      let ageStr = baseProfile.birthday ? formatPetAge(baseProfile.birthday) : '—';
      if (ageStr === '—') {
        if (baseProfile.age != null) {
          const ageVal = String(baseProfile.age);
          ageStr = /^\d+$/.test(ageVal) ? `${ageVal} years` : ageVal;
        } else {
          ageStr = '—';
        }
      }
      return {
        ...baseProfile,
        age: ageStr,
      };
    }
    return null;
  }, [effectivePet, profileStats, isPremium]);

  const petImageUrl = resolveMediaUrl(
    profileStats?.petId === effectivePet?._id ? profileStats?.photoUrl ?? effectivePet?.image : effectivePet?.image,
  );

  const petBirthday = profileStats?.birthday ?? effectivePet?.birthday ?? null;
  const showBirthdayBanner =
    !effectiveLoading && Boolean(effectivePet?.name) && isBirthdayToday(petBirthday);
  const petCardLoading = effectiveLoading && !effectivePet;

  const recentActivities = useMemo(() => {
    const list = (effectiveDashboardData?.recentActivities ?? []).filter((entry) => {
      if (entry.status === 'missed') return false;
      const lowerNote = (entry.note || '').toLowerCase();
      if (lowerNote.startsWith('missed') || lowerNote.startsWith('not performed')) return false;
      const entryDate = parseSafeDate(entry.createdAt);
      return isJournalEntryValidForTargetDate(entry, entryDate);
    });
    return list.slice(0, 5).map((entry) => {
      const category = mapActivityTypeToCategory(entry.activityType);
      const colors = ACTIVITY_COLORS[category] || ACTIVITY_COLORS.general;
      
      const date = new Date(entry.createdAt);
      const dayEntry = formatInTimeZone(date, timezone, 'yyyy-MM-dd');
      const dayNow = formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd');
      
      let timeLabel = formatInTimeZone(date, timezone, 'h:mm a');
      if (dayEntry !== dayNow) {
        const entryMidnight = new Date(dayEntry + 'T00:00:00');
        const nowMidnight = new Date(dayNow + 'T00:00:00');
        const diffTime = Math.abs(nowMidnight.getTime() - entryMidnight.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          timeLabel = 'Yesterday';
        } else {
          timeLabel = `${diffDays} days ago`;
        }
      }

      const isMe = entry.userId?._id === user?._id || entry.userId === user?._id;
      const actorName = isMe 
        ? 'You' 
        : (entry.userId?.fullName ? entry.userId.fullName : 'A family member');
      
      const actorImage = isMe 
        ? (user?.profileImage ? resolveMediaUrl(user.profileImage) : undefined) 
        : (entry.userId?.profileImage ? resolveMediaUrl(entry.userId.profileImage) : undefined);
      
      const actorInitial = isMe
        ? (user?.fullName?.trim()?.charAt(0)?.toUpperCase() || 'Y')
        : (entry.userId?.fullName?.trim()?.charAt(0)?.toUpperCase() || 'F');

      const actorColor = isMe
        ? '#2D9D6E' 
        : (entry.userId?.avatarColor || '#5B9BD5');
      
      let actionText = entry.note ? entry.note.trim() : `logged ${category}`;
      // Deduplicate redundant suffix combinations
      actionText = actionText.replace(/Feed Feeding/gi, 'Feeding');
      actionText = actionText.replace(/Walk Walking/gi, 'Walking');
      actionText = actionText.replace(/Walk Walk/gi, 'Walk');
      actionText = actionText.replace(/feed feeding/gi, 'feeding');
      actionText = actionText.replace(/walk walking/gi, 'walking');
      actionText = actionText.replace(/walk walk/gi, 'walk');

      // Normalise leading verb — keep the raw note including any duration "(X min)"
      if (actionText.toLowerCase().startsWith('completed')) {
        // Leave as-is so duration suffix is preserved
      } else if (actionText.toLowerCase().startsWith('skipped')) {
        // Leave as-is
      } else if (actionText.toLowerCase().startsWith('logged')) {
        actionText = actionText.replace(/^[Ll]ogged\s*/, 'logged ');
        if (category === 'general') {
          actionText = actionText.replace(/^logged\s+general:?/i, 'added journal:');
        }
      } else {
        if (category === 'general') {
          actionText = `added journal: ${actionText}`;
        } else {
          actionText = `logged ${category}: ${actionText}`;
        }
      }

      const walkDuration = entry.duration ?? entry.relatedScheduleLogId?.duration ?? entry.metadata?.duration ?? entry.metadata?.targetDuration;
      if (category === 'walk' && walkDuration && !/\(\d+\s*min\)/i.test(actionText)) {
        actionText = `${actionText} (${walkDuration} min)`;
      }

      const isSkipped = actionText.toLowerCase().startsWith('skipped');

      return {
        id: entry._id,
        actorName,
        actionText,
        time: timeLabel,
        icon: categoryToMaterialIcon(category) as any,
        color: colors.color,
        bg: colors.bg,
        createdAt: entry.createdAt,
        duration: walkDuration,
        durationLabel: walkDuration ? `${walkDuration} min` : undefined,
        exactTime: formatInTimeZone(date, timezone, 'h:mm a'),
        actorImage,
        actorInitial,
        actorColor,
        category,
        isSkipped,
        scheduleId: entry.relatedScheduleId || entry.scheduleId || entry.metadata?.scheduleId || entry.referenceId || entry.metadata?.referenceId || entry.scheduleRef || entry.sourceScheduleId,
      };
    });
  }, [effectiveDashboardData?.recentActivities, user]);



  const userName = user?.fullName?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'there';

  const [logFoodVisible, setLogFoodVisible] = useState(false);

  const [logWalkVisible, setLogWalkVisible] = useState(false);

  const [logMedicineVisible, setLogMedicineVisible] = useState(false);

  const [logGroomingVisible, setLogGroomingVisible] = useState(false);

  const [logVaccinationVisible, setLogVaccinationVisible] = useState(false);

  const [journalVisible, setJournalVisible] = useState(false);

  const [petSwitcherVisible, setPetSwitcherVisible] = useState(false);

  const [groomingManageVisible, setGroomingManageVisible] = useState(false);

  const [groomingManageRecord, setGroomingManageRecord] = useState<GroomingRecord | null>(null);

  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [scannedToken, setScannedToken] = useState<string | null>(null);
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);

  const handleQrScanSuccess = useCallback((scannedToken: string) => {
    setQrScannerVisible(false);
    setScannedToken(scannedToken);
    setAcceptModalVisible(true);
  }, []);


  const openGroomingManage = useCallback((recordId: string) => {
    const record = groomingRecords.find((item: GroomingRecord) => item._id === recordId) ?? null;
    setGroomingManageRecord(record);
    setGroomingManageVisible(true);
  }, [groomingRecords]);
  const handleSwitchPet = useCallback(
    async (petId: string, directPet?: ApiPet) => {
      if (!token || petId === pet?._id) {
        setPetSwitcherVisible(false);
        return;
      }

      // Close switcher sheet instantly for snappy UX
      setPetSwitcherVisible(false);

      const nextPet = directPet || pets.find((p) => p._id === petId) || null;
      if (nextPet?.isLockedByPlan) {
        dispatch(showUpgradePromptAction({ feature: 'pets' }));
        return;
      }

      // Prefetch multi-tab queries immediately in background
      if (nextPet) {
        void prefetchAllPetTabData(queryClient, token, nextPet);
      }

      try {
        if (user) {
          await activatePetSession({
            token,
            petId,
            user,
            setSession,
            nextPet,
          });
        }
        // Reload pet list and dashboard in sync (activatePetSession already updated activePet in Redux)
        await Promise.all([
          nextPet ? Promise.resolve() : reloadPet(true),
          reloadPets(),
          refetchDashboard(),
        ]);
      } catch (err) {
        log.fail('Home', 'Switch pet failed', getErrorMessage(err));
        showToast(getErrorMessage(err, 'Failed to switch pet profile. Please try again.'), 'error');
      }
    },
    [token, pet?._id, pets, user, setSession, reloadPet, reloadPets, refetchDashboard, queryClient],
  );

  const handleAddPet = useCallback(() => {
    const ownedPetsCount = pets.filter(
      (p) => !p.ownerUserId || !user?._id || p.ownerUserId === user._id,
    ).length;
    if (ownedPetsCount > 0 && !canAddAnotherPet(ownedPetsCount, isPremium)) {
      setPetSwitcherVisible(false);
      dispatch(showUpgradePromptAction({ feature: 'pets' }));
      return;
    }
    setPetSwitcherVisible(false);
    router.push({ pathname: '/pet/register', params: ownedPetsCount > 0 ? { mode: 'add' } : undefined });
  }, [pets, user?._id, isPremium, router, dispatch]);



  const handleCompleteFeeding = useCallback(async (scheduleId: string) => {
    await completeFeeding(scheduleId);
  }, [completeFeeding]);

  const handleSkipFeeding = useCallback(async (scheduleId: string) => {
    await skipFeeding(scheduleId);
  }, [skipFeeding]);

  const handleCompleteWalk = useCallback(async (scheduleId: string, elapsedMinutes?: number) => {
    await completeWalk(scheduleId, elapsedMinutes);
  }, [completeWalk]);

  const handleSkipWalk = useCallback(async (scheduleId: string) => {
    await skipWalk(scheduleId);
  }, [skipWalk]);

  const handleCompleteMedicine = useCallback(async (scheduleId: string) => {
    await completeMedicine(scheduleId);
  }, [completeMedicine]);

  const handleSkipMedicine = useCallback(async (scheduleId: string) => {
    await skipMedicine(scheduleId);
  }, [skipMedicine]);

  const handleCompleteGrooming = useCallback(async (recordId: string) => {
    await completeGrooming(recordId);
  }, [completeGrooming]);

  const handleCompleteVaccination = useCallback(async (scheduleId: string) => {
    await completeVaccination(scheduleId);
  }, [completeVaccination]);

  const invalidateScheduleCaches = useCallback(() => {
    void refetchDashboard();
    if (effectivePet?._id) {
      void queryClient.invalidateQueries({ queryKey: ['schedules', effectivePet._id] });
      void queryClient.invalidateQueries({ queryKey: ['familyDelegation', effectivePet._id] });
    }
  }, [refetchDashboard, queryClient, effectivePet?._id]);

  const handleDeleteTodaySchedule = useCallback(
    (id: string, kind: 'feeding' | 'walk' | 'medicine' | 'grooming' | 'vaccination') => {
      if (!token) return;
      Alert.alert(
        'Delete Schedule?',
        'This will permanently remove this schedule.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              void (async () => {
                try {
                  if (kind === 'feeding') await deleteFeedingSchedule(token, id);
                  else if (kind === 'walk') await deleteWalkSchedule(token, id);
                  else if (kind === 'medicine') await deleteMedicineSchedule(token, id);
                  else if (kind === 'grooming') await deleteGroomingRecord(token, id);
                  else if (kind === 'vaccination') await deleteVaccinationSchedule(token, id);
                  showToast('Schedule deleted.');
                  invalidateScheduleCaches();
                } catch (err) {
                  showToast(getErrorMessage(err, 'Failed to delete schedule.'), 'error');
                }
              })();
            },
          },
        ]
      );
    },
    [token, invalidateScheduleCaches]
  );

  const handleReopenTask = useCallback(async (id: string, kind: 'feeding' | 'walk' | 'medicine' | 'grooming' | 'vaccination') => {
    await reopenTask({ id, kind });
  }, [reopenTask]);

  const handleCancelWalk = useCallback(async (id: string) => {
    await cancelWalk(id);
  }, [cancelWalk]);

  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const handlePullRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await refetchDashboard();
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetchDashboard]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Sticky header — lives outside ScrollView, extends behind status bar */}
      <HomeHeader
        userName={userName}
        dateLabel={formatDateLabel(new Date(), timezone)}
        notificationCount={unreadCount}
        onJournalPress={canViewJournal ? () => setJournalVisible(true) : undefined}
        onHealthCardPress={() => router.navigate('/pet/health-card' as Href)}
        onNotificationsPress={() => router.navigate('/notifications' as Href)}
        showJournal={canViewJournal}
        showHealthCard={Boolean(effectivePet)}
        topInset={insets.top}
        isPremium={isPremium}
      />

      {/* Fixed top dashboard cards; only Today's schedule items scroll */}
      <View style={[styles.scroll, styles.content, { paddingLeft, paddingRight }, tabletConstraintStyle]}>
        {!petCardLoading && accessBannerMessage ? <AuthInfoBanner message={accessBannerMessage} /> : null}

        {!effectivePet && !petCardLoading ? (
          <EmptyPetStateCard
            onAddPetPress={handleAddPet}
            onScanQrPress={() => setQrScannerVisible(true)}
            isPremium={isPremium}
          />
        ) : (
          <>
            <PetProfileCard
              key={effectivePet?._id || 'empty-pet'}
              petId={effectivePet?._id}
              {...(profile ?? {})}
              imageUrl={petImageUrl}
              loading={false}
              isBirthdayToday={showBirthdayBanner}
              isPremium={isPremium}
              onPress={effectivePet ? () => setPetSwitcherVisible(true) : undefined}
              onEditPress={effectivePet ? () => router.push({ pathname: '/pet/register', params: { mode: 'edit', petId: effectivePet._id } }) : undefined}
            />

            {showBirthdayBanner ? (
              <PetBirthdayBanner
                petName={effectivePet?.name ?? profile?.name ?? 'Your pet'}
                birthday={petBirthday}
                species={effectivePet?.species ?? profile?.species ?? ''}
                isPremium={isPremium}
              />
            ) : null}

            <QuickActionsSection
              onLogFoodPress={() => setLogFoodVisible(true)}
              onLogWalkPress={() => setLogWalkVisible(true)}
              onMedicinePress={() => setLogMedicineVisible(true)}
              onGroomingPress={() => setLogGroomingVisible(true)}
              onVaccinationPress={() => setLogVaccinationVisible(true)}
              groomingVisible={canView('grooming') && getSpeciesFeatures(pet?.species).groomingVisible}
              walkingVisible={canView('walks') && getSpeciesFeatures(pet?.species).walkingVisible}
              canView={canView}
              canEdit={canEdit}
              isPremium={isPremium}
              onPermissionDenied={(actionLabel) => {
                showToast(`You do not have permission to edit ${actionLabel.toLowerCase()}.`);
              }}
            />

            <TodaysScheduleSection
              feedingSchedules={visibleFeedingSchedules}
              walkSchedules={visibleWalkSchedules}
              medicineSchedules={visibleMedicineSchedules}
              groomingRecords={visibleGroomingRecords}
              vaccinationSchedules={visibleVaccinationSchedules}
              loading={false}
              feedingActionId={undefined}
              walkActionId={undefined}
              medicineActionId={undefined}
              groomingActionId={undefined}
              vaccinationActionId={undefined}
              onCompleteFeeding={canEdit('feeding') ? handleCompleteFeeding : undefined}
              onSkipFeeding={canEdit('feeding') ? handleSkipFeeding : undefined}
              onCompleteWalk={canEdit('walks') ? handleCompleteWalk : undefined}
              onSkipWalk={canEdit('walks') ? handleSkipWalk : undefined}
              onCompleteMedicine={canEdit('medicine') ? handleCompleteMedicine : undefined}
              onSkipMedicine={canEdit('medicine') ? handleSkipMedicine : undefined}
              onCompleteGrooming={canEdit('grooming') ? handleCompleteGrooming : undefined}
              onManageGrooming={canEdit('grooming') ? openGroomingManage : undefined}
              onCompleteVaccination={canEdit('vaccination') ? handleCompleteVaccination : undefined}
              onReopenTask={handleReopenTask}
              onCancelWalk={handleCancelWalk}
              onDeleteSchedule={handleDeleteTodaySchedule}
              isPremium={isPremium}
              onViewAll={() => router.push('/explore' as Href)}
              onSetUpSchedule={() => router.push('/explore' as Href)}
              onViewJournal={canViewJournal ? () => setJournalVisible(true) : undefined}
              currentUserId={user?._id ?? undefined}
              token={token ?? undefined}
              scrollable
              contentBottomPadding={tabBarClearance}
              refreshControl={
                <RefreshControl
                  refreshing={isPullRefreshing}
                  onRefresh={handlePullRefresh}
                  tintColor="#2D9D6E"
                />
              }
            />

          </>
        )}
      </View>

        <LogFoodSheet
          visible={logFoodVisible}
          onClose={() => setLogFoodVisible(false)}
          petId={effectivePet?._id ?? null}
          token={token}
          mode="schedule"
          onSaved={invalidateScheduleCaches}
          hasPermission={canEdit('feeding')}
        />

        <LogWalkSheet
          visible={logWalkVisible}
          onClose={() => setLogWalkVisible(false)}
          petId={effectivePet?._id ?? null}
          token={token}
          isReadOnly={!canEdit('walks')}
          onSaved={invalidateScheduleCaches}
        />

        <LogMedicineSheet
          visible={logMedicineVisible}
          onClose={() => setLogMedicineVisible(false)}
          petId={effectivePet?._id ?? null}
          token={token}
          isReadOnly={!canEdit('medicine')}
          onSaved={invalidateScheduleCaches}
        />

        <LogGroomingSheet
          visible={logGroomingVisible}
          onClose={() => setLogGroomingVisible(false)}
          petId={effectivePet?._id ?? null}
          token={token}
          species={effectivePet?.species}
          isReadOnly={!canEdit('grooming')}
          onSaved={invalidateScheduleCaches}
        />

        <LogVaccinationSheet
          visible={logVaccinationVisible}
          onClose={() => setLogVaccinationVisible(false)}
          petId={effectivePet?._id ?? null}
          token={token}
          isReadOnly={!canEdit('vaccination')}
          onSaved={invalidateScheduleCaches}
        />

        <LogJournalSheet
          visible={journalVisible && canViewJournal}
          onClose={() => setJournalVisible(false)}
        />

        <GroomingManageSheet
          visible={groomingManageVisible}
          record={groomingManageRecord}
          token={token}
          isReadOnly={!canEdit('grooming')}
          onClose={() => {
            setGroomingManageVisible(false);
            setGroomingManageRecord(null);
          }}
          onUpdated={invalidateScheduleCaches}
        />

        <PetSwitcherSheet
          visible={petSwitcherVisible}
          pets={pets}
          activePetId={effectivePet?._id}
          currentUserId={user?._id}
          switchingId={switchingId}
          onClose={() => setPetSwitcherVisible(false)}
          onSelectPet={handleSwitchPet}
          onAddPet={handleAddPet}
        />

        <QrScannerModal
          visible={qrScannerVisible}
          onClose={() => setQrScannerVisible(false)}
          onScanSuccess={handleQrScanSuccess}
        />

        <AcceptInviteModal
          visible={acceptModalVisible}
          inviteToken={scannedToken}
          onClose={() => {
            setAcceptModalVisible(false);
            setScannedToken(null);
          }}
          onSuccess={() => {
            // Refetch active pet/dashboard state on success
            void refetchDashboard();
            if (reloadPet) void reloadPet();
          }}
        />

    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  scroll: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  skeletonArea: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  centeredLoadingArea: {
    flex: 1,
    backgroundColor: '#EDF2EA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
});


