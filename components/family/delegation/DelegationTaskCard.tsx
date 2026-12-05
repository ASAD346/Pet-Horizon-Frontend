import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { JournalTheme, Palette, Radius, Spacing } from '@/constants/theme';
import type { DelegationTask, TaskCategory } from '@/types/delegation';
import { resolveMediaUrl } from '@/lib/mediaUrl';

interface DelegationTaskCardProps {
  task: DelegationTask;
  currentUserId?: string;
  onAssignPress: (task: DelegationTask) => void;
  onWindowPress: (task: DelegationTask) => void;
  onSwapPress: (task: DelegationTask) => void;
  onCompletePress: (task: DelegationTask) => void;
  onTakeChorePress: (task: DelegationTask) => void;
}

const CATEGORY_STYLES: Record<
  TaskCategory,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  feeding: { label: 'Feeding', icon: 'restaurant-outline', color: '#D32F2F', bg: '#FFEBEE' },
  walk: { label: 'Walk & Exercise', icon: 'paw-outline', color: '#E65100', bg: '#FFF3E0' },
  medicine: { label: 'Medication', icon: 'medkit-outline', color: '#1565C0', bg: '#E3F2FD' },
  grooming: { label: 'Grooming', icon: 'cut-outline', color: '#C2185B', bg: '#FCE4EC' },
  vaccination: { label: 'Vaccination', icon: 'shield-checkmark-outline', color: '#6A1B9A', bg: '#F3E5F5' },
};

export function DelegationTaskCard({
  task,
  currentUserId,
  onAssignPress,
  onWindowPress,
  onSwapPress,
  onCompletePress,
  onTakeChorePress,
}: DelegationTaskCardProps) {
  const categoryConfig = CATEGORY_STYLES[task.category] || CATEGORY_STYLES.feeding;
  const isCompleted = Boolean(task.completion?.isCompleted);
  const isAssigned = Boolean(task.assignment?.userId);
  const isAssignedToMe = Boolean(currentUserId && task.assignment?.userId === currentUserId);
  const isLockedByOther = Boolean(task.isLockedByOther);

  const windowLabel = task.timingMode === 'window'
    ? `${task.window?.preset ? `${task.window.preset.charAt(0).toUpperCase() + task.window.preset.slice(1)} • ` : ''}${task.window?.startTime || '--:--'} – ${task.window?.endTime || '--:--'}`
    : task.exactTime || 'Scheduled';

  const avatarMedia = resolveMediaUrl(task.assignment?.avatarUrl);

  return (
    <View style={[styles.card, isCompleted && styles.cardCompleted]}>
      <View style={[styles.iconWrap, { backgroundColor: categoryConfig.bg }]}>
        <Ionicons name={categoryConfig.icon} size={16} color={categoryConfig.color} />
      </View>

      <View style={styles.inner}>
        {/* Top Row: Task Title + Time Window */}
        <View style={styles.topMetaRow}>
          <AppText
            variant="bodySmall"
            weight="600"
            color={isCompleted ? '#A39A8E' : '#2B2A28'}
            numberOfLines={1}
            style={[styles.title, isCompleted && styles.titleCompleted]}
          >
            {task.title || categoryConfig.label}
          </AppText>

          <TouchableOpacity
            style={styles.windowPill}
            onPress={() => onWindowPress(task)}
            activeOpacity={0.7}
            disabled={isCompleted}
          >
            <Ionicons
              name={task.timingMode === 'window' ? 'hourglass-outline' : 'alarm-outline'}
              size={11}
              color="#8A8178"
            />
            <AppText
              variant="caption"
              weight="500"
              color="#8A8178"
              style={styles.metaText}
            >
              {windowLabel}
            </AppText>
            {!isCompleted ? (
              <Ionicons name="chevron-down" size={11} color="#B9AFA2" />
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Middle Meta Line: Category · Assignee · Swap Tag */}
        <View style={styles.assigneeLine}>
          <AppText variant="caption" weight="500" color="#8A8178" style={styles.metaText}>
            {categoryConfig.label}
          </AppText>
          <AppText variant="caption" color="#C5BBAE" style={styles.metaText}>
            ·
          </AppText>
          <TouchableOpacity
            style={styles.assigneeChip}
            onPress={() => onAssignPress(task)}
            activeOpacity={0.75}
            disabled={isCompleted}
          >
            {isAssigned ? (
              avatarMedia ? (
                <Image source={{ uri: avatarMedia }} style={styles.avatarImg} contentFit="cover" />
              ) : (
                <View style={[styles.avatarFallback, isAssignedToMe && { backgroundColor: '#2F6B4F' }]}>
                  <AppText variant="caption" weight="800" color={isAssignedToMe ? '#FFFFFF' : '#2F6B4F'} style={{ fontSize: 9 }}>
                    {task.assignment.name.charAt(0).toUpperCase()}
                  </AppText>
                </View>
              )
            ) : (
              <Ionicons name="person-add-outline" size={12} color="#8A8178" />
            )}

            <AppText
              variant="caption"
              weight="600"
              color={isAssignedToMe ? '#2F6B4F' : !isAssigned ? '#8A8178' : '#6B6257'}
              style={styles.metaText}
              numberOfLines={1}
            >
              {isAssignedToMe
                ? 'Assigned: You'
                : task.assignment?.name
                  ? `Assigned: ${task.assignment.name}`
                  : 'Unassigned · Tap to assign'}
            </AppText>

            {!isCompleted ? (
              <Ionicons name="chevron-down" size={11} color="#B9AFA2" />
            ) : null}
          </TouchableOpacity>

          {/* Pending Swap Tag */}
          {task.activeSwap?.isRequested ? (
            <>
              <AppText variant="caption" color="#C5BBAE" style={styles.metaText}>
                ·
              </AppText>
              <View style={styles.swapRequestedTag}>
                <Ionicons name="swap-horizontal" size={11} color="#8A8178" />
                <AppText variant="caption" weight="600" color="#8A8178" style={{ fontSize: 11 }}>
                  Swap Requested
                </AppText>
              </View>
            </>
          ) : null}
        </View>

        {/* Real-time concurrency lock alert */}
        {isLockedByOther ? (
          <View style={styles.lockNotice}>
            <Ionicons name="hand-right" size={12} color="#8A8178" />
            <AppText variant="caption" weight="500" color="#8A8178" style={styles.metaText}>
              {task.inProgressLock?.lockedByName || 'A family member'} is doing this right now
            </AppText>
          </View>
        ) : null}

        {/* Footer: Completed vs Active actions */}
        {isCompleted ? (
          <View style={styles.completedBanner}>
            <Ionicons name="checkmark-circle" size={14} color="#2F6B4F" />
            <AppText variant="caption" weight="500" color="#8A8178" style={styles.metaText}>
              Completed by {task.completion?.performedBy?.name || 'Family Member'}
              {task.completion?.wasCovered ? ' (Covered)' : ''}
            </AppText>
          </View>
        ) : (
          <View style={styles.actionRow}>
            {isAssignedToMe && !isLockedByOther ? (
              <TouchableOpacity
                style={styles.requestSwapBtn}
                onPress={() => onSwapPress(task)}
                activeOpacity={0.7}
              >
                <Ionicons name="swap-horizontal" size={13} color="#8A8178" />
                <AppText variant="caption" weight="500" color="#8A8178">
                  Swap
                </AppText>
              </TouchableOpacity>
            ) : !isAssigned ? (
              <TouchableOpacity
                style={styles.takeChoreBtn}
                onPress={() => onTakeChorePress(task)}
                activeOpacity={0.75}
              >
                <Ionicons name="hand-right-outline" size={13} color="#2F6B4F" />
                <AppText variant="caption" weight="600" color="#2F6B4F">
                  Claim
                </AppText>
              </TouchableOpacity>
            ) : (
              <View style={{ flex: 1 }} />
            )}

            <TouchableOpacity
              style={[
                styles.markDoneBtn,
                isLockedByOther && styles.markDoneDisabled,
              ]}
              onPress={() => onCompletePress(task)}
              activeOpacity={0.7}
              disabled={isLockedByOther}
            >
              <Ionicons
                name="checkmark"
                size={14}
                color={isLockedByOther ? '#B9AFA2' : '#2F6B4F'}
              />
              <AppText
                variant="caption"
                weight="700"
                color={isLockedByOther ? '#B9AFA2' : '#2F6B4F'}
              >
                Done
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: Spacing.lg,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  cardCompleted: {
    opacity: 0.72,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  inner: {
    flex: 1,
    gap: 3,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  windowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  title: {
    flex: 1,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
  },
  metaText: {
    fontSize: 11.5,
  },
  assigneeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  assigneeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  avatarImg: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  avatarFallback: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapRequestedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 1,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  requestSwapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  takeChoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  markDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 4,
    backgroundColor: 'transparent',
  },
  markDoneDisabled: {
    opacity: 0.6,
  },
});
