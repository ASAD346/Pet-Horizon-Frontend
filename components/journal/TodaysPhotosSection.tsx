import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { JournalTheme, Radius, Spacing } from '../../constants/theme';
import type { ApiJournalEntry } from '@/types/journal';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';

export interface JournalPhoto {
  uri: string;
  entryId: string;
  entry: ApiJournalEntry;
}

interface TodaysPhotosSectionProps {
  title?: string;
  photos?: JournalPhoto[];
  canAddPhoto?: boolean;
  uploading?: boolean;
  onAddPhoto?: () => void;
  onPhotoPress?: (photo: JournalPhoto) => void;
  themeColor?: string;
  isPremium?: boolean;
  maxPhotos?: number;
}

export function TodaysPhotosSection({
  title = "Today's Photos",
  photos = [],
  canAddPhoto = false,
  uploading = false,
  onAddPhoto,
  onPhotoPress,
  themeColor = '#1E4D35',
  isPremium = false,
  maxPhotos,
}: TodaysPhotosSectionProps) {
  const hasPhotos = photos.length > 0;
  const maxAllowed = maxPhotos ?? (isPremium ? 20 : 5);
  const canAddMore = canAddPhoto && photos.length < maxAllowed;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <AppText variant="body" weight="800" color={JournalTheme.text} style={styles.title}>
            {title}
          </AppText>
          {hasPhotos && (
            <View style={styles.counterBadge}>
              <AppText variant="caption" weight="700" color={JournalTheme.textMuted} style={styles.counterText}>
                {photos.length}/{maxAllowed}
              </AppText>
            </View>
          )}
        </View>

        {canAddMore ? (
          <TouchableOpacity
            style={[
              styles.headerAddBtn,
              { backgroundColor: themeColor, opacity: uploading ? 0.6 : 1 },
            ]}
            activeOpacity={0.8}
            onPress={onAddPhoto}
            disabled={uploading}
          >
            <Ionicons name="camera" size={16} color="#FFFDF9" style={styles.btnIcon} />
            <AppText variant="caption" weight="700" color="#FFFDF9">
              Add Photo
            </AppText>
          </TouchableOpacity>
        ) : null}
      </View>

      {hasPhotos ? (
        <View style={styles.photoRow}>
          {photos.map((photo, index) => (
            <AnimatedStackItem
              key={`${photo.entryId}-${photos.length}`}
              index={index}
              direction="up"
              staggerMs={55}
              distance={22}
            >
              <View style={styles.photoContainer}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => onPhotoPress?.(photo)}
                  style={styles.photoClickable}
                >
                  <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
                </TouchableOpacity>
              </View>
            </AnimatedStackItem>
          ))}

          {uploading && (
            <View style={[styles.uploadingPhotoCard, { borderColor: themeColor }]}>
              <ActivityIndicator size="small" color={themeColor} />
              <AppText variant="caption" weight="600" color={themeColor} style={styles.uploadingCardText}>
                Uploading...
              </AppText>
            </View>
          )}

          {canAddMore && !uploading ? (
            <TouchableOpacity
              style={[styles.addPhotoCard, { borderColor: themeColor }]}
              activeOpacity={0.75}
              onPress={onAddPhoto}
            >
              <View style={[styles.addPhotoCardIcon, { backgroundColor: themeColor + '18' }]}>
                <Ionicons name="add" size={24} color={themeColor} />
              </View>
              <AppText variant="caption" weight="700" color={themeColor} style={styles.addCardText}>
                Add Photo
              </AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : canAddPhoto ? (
        <TouchableOpacity
          style={[styles.emptySlotInteractive, { borderColor: themeColor + '60' }]}
          activeOpacity={uploading ? 1 : 0.8}
          onPress={uploading ? undefined : onAddPhoto}
          disabled={uploading}
        >
          {uploading ? (
            <View style={styles.uploadingContainer}>
              <View style={[styles.emptyIconCircle, { backgroundColor: themeColor + '15' }]}>
                <ActivityIndicator size="small" color={themeColor} />
              </View>
              <AppText variant="body" weight="700" color={JournalTheme.text} style={styles.emptyTitle}>
                Uploading Photo...
              </AppText>
              <AppText variant="caption" color={JournalTheme.textMuted} style={styles.emptySubtitle}>
                Please wait while your photo is being added
              </AppText>
            </View>
          ) : (
            <>
              <View style={[styles.emptyIconCircle, { backgroundColor: themeColor + '15' }]}>
                <Ionicons name="camera" size={28} color={themeColor} />
              </View>
              <AppText variant="body" weight="700" color={JournalTheme.text} style={styles.emptyTitle}>
                Add Todayâ€™s Photo
              </AppText>
              <AppText variant="caption" color={JournalTheme.textMuted} style={styles.emptySubtitle}>
                Capture or select a memory from your gallery
              </AppText>
              <View style={[styles.emptyActionPill, { backgroundColor: themeColor }]}>
                <Ionicons name="add" size={16} color="#FFFDF9" />
                <AppText variant="caption" weight="700" color="#FFFDF9">
                  Upload Photo
                </AppText>
              </View>
            </>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.emptySlot}>
          <Ionicons name="images-outline" size={32} color={JournalTheme.textLight} />
          <AppText variant="caption" color={JournalTheme.textMuted} style={styles.emptyText}>
            No photos for this day
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
  },
  counterBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  counterText: {
    fontSize: 11,
  },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  btnIcon: {
    marginRight: 4,
  },
  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  photoContainer: {
    width: 100,
    height: 100,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  photoClickable: {
    width: '100%',
    height: '100%',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.md,
    backgroundColor: JournalTheme.photoPlaceholder,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  uploadingPhotoCard: {
    width: 100,
    height: 100,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F6F1E7',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xs,
    gap: 6,
  },
  uploadingCardText: {
    fontSize: 11,
    textAlign: 'center',
  },
  addPhotoCard: {
    width: 100,
    height: 100,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    backgroundColor: '#F6F1E7',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xs,
  },
  addPhotoCardIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  addCardText: {
    fontSize: 11,
    textAlign: 'center',
  },
  emptySlotInteractive: {
    width: '100%',
    minHeight: 140,
    borderRadius: Radius.lg,
    backgroundColor: '#F6F1E7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  uploadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  emptyTitle: {
    fontSize: 15,
    marginTop: 2,
  },
  emptySubtitle: {
    marginTop: 2,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  emptyActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    gap: 4,
    marginTop: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  emptySlot: {
    width: '100%',
    minHeight: 100,
    borderRadius: Radius.md,
    backgroundColor: JournalTheme.photoPlaceholder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  emptyText: {
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
});
