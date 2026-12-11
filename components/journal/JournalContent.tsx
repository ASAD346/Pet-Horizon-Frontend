import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { AuthInfoBanner } from '@/components/auth/AuthInfoBanner';
import { AppText } from '@/components/ui/AppText';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchJournalEntries } from '@/services/journal/journalApi';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import {
  buildDateStrip,
  extractPhotoUrls,
  filterEntriesByDate,
  findPhotoUploadTarget,
  formatMonthLabel,
  isSameCalendarDay,
  mapEntryToTimelineEvent,
  parseDateKey,
  shiftWeekStart,
  startOfWeek,
  toDateKey,
  mapActivityTypeToCategory,
  isJournalEntryValidForTargetDate,
} from '@/lib/journal/journalMappers';
import { parseSafeDate } from '@/lib/timezone';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { getErrorMessage } from '@/lib/api/errors';
import {
  enqueueSyncJob,
  isRetryableNetworkError,
  persistImageForQueue,
  processSyncQueue,
} from '@/lib/syncQueue';
import { prepareImageForUpload } from '@/lib/uploadUtils';
import { createJournalEntry, deleteJournalEntry, updateJournalEntry } from '@/services/journal/journalApi';
import { uploadJournalImage } from '@/services/journal/uploadJournalImage';
import { ActivityTimelineSection } from './ActivityTimelineSection';
import { JournalEntryEditSheet } from './JournalEntryEditSheet';
import { JournalEntryCreateSheet } from './JournalEntryCreateSheet';
import { JournalCategoryChips } from './JournalCategoryChips';
import { JournalDateStrip } from './JournalDateStrip';
import { JournalMonthHeader } from './JournalMonthHeader';
import { JOURNAL_CATEGORY_CHIPS, type JournalCategory } from './journalData';
import { TodaysPhotosSection, type JournalPhoto } from './TodaysPhotosSection';
import { JournalTheme, Spacing } from '../../constants/theme';
import { SkeletonJournalScreen } from '@/components/ui/skeletons';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';

interface JournalContentProps {
  active?: boolean;
  onClose?: () => void;
  createTrigger?: number;
  hideInlineAddButton?: boolean;
  onCanAddDailyUpdateChange?: (allowed: boolean) => void;
}

export function JournalContent({
  active = true,
  createTrigger = 0,
  hideInlineAddButton = false,
  onCanAddDailyUpdateChange,
}: JournalContentProps) {
  const { token, user } = useAuth();
  const { pet, loading: petLoading } = useActivePet(token);
  const { canViewJournal, canEditJournal, accessBannerMessage } = usePetPermissions(
    token,
    pet,
    user?._id,
  );
  const queryClient = useQueryClient();
  const { data: journalData, isLoading, isFetching: loading, error, refetch: reload } = useQuery({
    queryKey: ['journalEntries', pet?._id],
    queryFn: async () => {
      if (!token || !pet?._id) return { items: [], total: 0 };
      return fetchJournalEntries(token, pet._id, 1, 100);
    },
    enabled: active && Boolean(token) && Boolean(pet?._id),
    staleTime: 1000 * 60 * 5, // 5 min cache for instant loading without skeleton on every open
  });
  
  const entries = journalData?.items ?? [];
  const { showToast, showErrorToast } = useToast();

  useEffect(() => {
    if (error) {
      showErrorToast(getErrorMessage(error));
    }
  }, [error, showErrorToast]);

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [selectedDateId, setSelectedDateId] = useState(() => toDateKey(new Date()));
  const [category, setCategory] = useState<JournalCategory>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editEntryId, setEditEntryId] = useState<string | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [activePhoto, setActivePhoto] = useState<JournalPhoto | null>(null);
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<JournalPhoto | null>(null);

  const dateStrip = useMemo(() => buildDateStrip(weekStart), [weekStart]);

  const dateCategoryMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    dateStrip.forEach((d) => {
      map[d.id] = [];
    });
    entries.forEach((entry) => {
      const entryDate = parseSafeDate(entry.createdAt);
      const dateKey = toDateKey(entryDate);
      if (map[dateKey] !== undefined && isJournalEntryValidForTargetDate(entry, entryDate)) {
        const cat = mapActivityTypeToCategory(entry.activityType);
        if (!map[dateKey].includes(cat)) {
          map[dateKey].push(cat);
        }
      }
    });
    return map;
  }, [dateStrip, entries]);

  const selectedDate = useMemo(() => parseDateKey(selectedDateId), [selectedDateId]);
  const monthLabel = useMemo(() => formatMonthLabel(selectedDate), [selectedDate]);

  const dayEntries = useMemo(
    () => filterEntriesByDate(entries, selectedDateId),
    [entries, selectedDateId],
  );

  const editEntry = useMemo(
    () => (editEntryId ? dayEntries.find((entry) => entry._id === editEntryId) ?? null : null),
    [editEntryId, dayEntries],
  );

  const timelineEvents = useMemo(
    () => dayEntries.map(mapEntryToTimelineEvent),
    [dayEntries],
  );

  const photos = useMemo(() => {
    return dayEntries
      .filter((entry) => entry.imagePath)
      .map((entry) => ({
        uri: resolveMediaUrl(entry.imagePath!)!,
        entryId: entry._id,
        entry,
      }))
      .filter((p) => p.uri);
  }, [dayEntries]);

  const handleDeletePhoto = useCallback((photo: JournalPhoto) => {
    setDeleteConfirmPhoto(photo);
  }, []);

  const isSelectedToday = isSameCalendarDay(selectedDate, new Date());
  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);
  const selectedStart = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [selectedDate]);
  const canAddDailyUpdate = canEditJournal && selectedStart >= todayStart;
  const canAddPhoto = isSelectedToday && canEditJournal;

  const lastHandledTriggerRef = React.useRef(createTrigger);

  useEffect(() => {
    onCanAddDailyUpdateChange?.(canAddDailyUpdate);
  }, [canAddDailyUpdate, onCanAddDailyUpdateChange]);

  useEffect(() => {
    if (!active) {
      setCreateVisible(false);
      lastHandledTriggerRef.current = createTrigger;
      return;
    }
    if (createTrigger > lastHandledTriggerRef.current && canAddDailyUpdate) {
      lastHandledTriggerRef.current = createTrigger;
      setCreateVisible(true);
    } else {
      lastHandledTriggerRef.current = createTrigger;
    }
  }, [active, createTrigger, canAddDailyUpdate]);

  useEffect(() => {
    if (!dateStrip.some((item) => item.id === selectedDateId)) {
      setSelectedDateId(dateStrip[0]?.id ?? toDateKey(new Date()));
    }
  }, [dateStrip, selectedDateId]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const handlePreviousWeek = useCallback(() => {
    setWeekStart((current) => shiftWeekStart(current, -1));
  }, []);

  const handleNextWeek = useCallback(() => {
    setWeekStart((current) => shiftWeekStart(current, 1));
  }, []);

  const router = useRouter();
  const dispatch = useAppDispatch();

  const { isPremium } = usePremiumStatus();

  const handleAddPhoto = useCallback(async () => {
    if (!token || !pet?._id) {
      showErrorToast('Select a pet before adding a photo.');
      return;
    }
    if (!isSelectedToday) {
      showErrorToast('Photos can only be added for today.');
      return;
    }

    const currentPhotoCount = photos.length;

    if (!isPremium && currentPhotoCount >= 5) {
      dispatch(showUpgradePromptAction({ feature: 'photos' }));
      return;
    }

    if (isPremium && currentPhotoCount >= 20) {
      showToast('Daily photo limit reached for today.', 'info');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showErrorToast('Allow photo library access to add journal photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    setUploadingPhoto(true);
    try {
      let target = findPhotoUploadTarget(dayEntries);
      if (!target) {
        target = await createJournalEntry(token, {
          petId: pet._id,
          activityType: 'General',
          note: 'Journal photo',
        });
      }
      await uploadJournalImage(token, target._id, result.assets[0].uri);
      void queryClient.invalidateQueries({ queryKey: ['journalEntries', pet?._id] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
    } catch (err) {
      showErrorToast(getErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  }, [token, pet?._id, isSelectedToday, dayEntries, isPremium, photos.length, reload, showToast, showErrorToast, queryClient]);

  if (!petLoading && !pet) {
    return (
      <View style={styles.messageWrap}>
        <AuthInfoBanner message="Add a pet from the Home tab to start viewing their activity journal." />
      </View>
    );
  }

  if (!petLoading && pet && !canViewJournal) {
    return (
      <View style={styles.messageWrap}>
        <AuthInfoBanner message="You don't have journal access for this pet. Ask the owner to update your permissions." />
      </View>
    );
  }

  const themeColor = '#2D9D6E';

  return (
    <>
    <View style={[styles.content, styles.containerFlex]}>
      {accessBannerMessage ? (
        <View style={styles.messageWrap}>
          <AuthInfoBanner message={accessBannerMessage} />
        </View>
      ) : null}

      {canAddDailyUpdate && !hideInlineAddButton ? (
        <TouchableOpacity
          style={styles.addUpdateBtn}
          activeOpacity={0.85}
          onPress={() => setCreateVisible(true)}
        >
          <Ionicons name="add-circle-outline" size={16} color="#FFFDF9" />
          <AppText variant="caption" weight="700" color="#FFFDF9">
            Add Daily Update
          </AppText>
        </TouchableOpacity>
      ) : null}

      <JournalMonthHeader
        monthLabel={monthLabel}
        onPrevious={handlePreviousWeek}
        onNext={handleNextWeek}
      />
      <JournalDateStrip
        dates={dateStrip}
        selectedId={selectedDateId}
        onSelect={setSelectedDateId}
        themeColor={themeColor}
        dateCategories={dateCategoryMap}
      />
      <JournalCategoryChips
        chips={JOURNAL_CATEGORY_CHIPS}
        selected={category}
        onSelect={setCategory}
        themeColor={themeColor}
      />
      <ActivityTimelineSection
        events={timelineEvents}
        categoryFilter={category}
        onEventPress={canEditJournal ? setEditEntryId : undefined}
        scrollable
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={themeColor} />
        }
      />
      <TodaysPhotosSection
        title={isSelectedToday ? "Today's Photos" : 'Photos'}
        photos={photos}
        canAddPhoto={canAddPhoto}
        uploading={uploadingPhoto}
        onAddPhoto={handleAddPhoto}
        onPhotoPress={setActivePhoto}
        themeColor={themeColor}
        isPremium={isPremium}
      />
    </View>
    <JournalEntryEditSheet
      visible={Boolean(editEntry)}
      entry={editEntry}
      token={token}
      onClose={() => setEditEntryId(null)}
      onSaved={() => {
        queryClient.invalidateQueries({ queryKey: ['journalEntries', pet?._id] });
        queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
      }}
    />
    <JournalEntryCreateSheet
      visible={createVisible}
      petId={pet?._id ?? null}
      token={token}
      onClose={() => setCreateVisible(false)}
      onSaved={() => {
        queryClient.invalidateQueries({ queryKey: ['journalEntries', pet?._id] });
        queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
      }}
    />
    <Modal
      visible={Boolean(activePhoto)}
      transparent
      animationType="fade"
      onRequestClose={() => setActivePhoto(null)}
    >
      <View style={styles.modalContainer}>
        <TouchableOpacity style={styles.modalCloseArea} activeOpacity={1} onPress={() => setActivePhoto(null)} />
        {activePhoto && (
          <View style={styles.modalContent}>
            <Image source={{ uri: activePhoto.uri }} style={styles.modalImage} contentFit="contain" />
            <View style={styles.modalOverlay}>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setActivePhoto(null)}>
                <Ionicons name="close" size={24} color="#FFFDF9" />
              </TouchableOpacity>
              {canAddPhoto && (
                <TouchableOpacity style={styles.modalDeleteButton} onPress={() => handleDeletePhoto(activePhoto)}>
                  <Ionicons name="trash-outline" size={22} color="#FFFDF9" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>
    </Modal>
    <AppConfirmModal
      visible={Boolean(deleteConfirmPhoto)}
      title="Delete Photo"
      message="Are you sure you want to permanently delete this photo from the journal? This action cannot be undone."
      confirmLabel="Delete"
      cancelLabel="Cancel"
      variant="danger"
      onConfirm={async () => {
        if (!deleteConfirmPhoto || !token) return;
        try {
          const entry = deleteConfirmPhoto.entry;
          if (
            entry.activityType === 'General' &&
            (entry.note === 'Journal photo' || !entry.note)
          ) {
            await deleteJournalEntry(token, entry._id);
          } else {
            await updateJournalEntry(token, entry._id, { imagePath: null });
          }
          setDeleteConfirmPhoto(null);
          setActivePhoto(null);
          await queryClient.invalidateQueries({ queryKey: ['journalEntries', pet?._id] });
          await queryClient.invalidateQueries({ queryKey: ['dashboard', pet?._id] });
        } catch (err) {
          showErrorToast(getErrorMessage(err));
        }
      }}
      onCancel={() => setDeleteConfirmPhoto(null)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  addUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    marginBottom: 12,
  },
  containerFlex: {
    flexShrink: 1,
  },
  content: {
    paddingBottom: Spacing.xs,
  },
  messageWrap: {
    marginBottom: Spacing.md,
  },
  loaderWrap: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: '90%',
    height: '75%',
  },
  modalOverlay: {
    position: 'absolute',
    top: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDeleteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
