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
    ? `${task.window?.preset ? `${task.window.preset.charAt(0).toUpperCase() + task.window.preset.slice(1)} â€¢ ` : ''}${task.window?.startTime || '--:--'} â€“ ${task.window?.endTime || '--:--'}`
    : task.exactTime || 'Scheduled';

  const avatarMedia = resolveMediaUrl(task.assignment?.avatarUrl);

  return (
    <View style={[styles.card, isCompleted && styles.cardCompleted]}>
      {/* 4px Left Organic Accent Bar */}
      <View
        style={[
          styles.leftAccentBar,
          { backgroundColor: isCompleted ? '#B9AFA2' : '#1E4D35' },
        ]}
      />

      <View style={styles.inner}>
        {/* Top Meta Line: Category Badge + Time Window Pill */}
        <View style={styles.topMetaRow}>
          <View style={styles.categoryPill}>
            <Ionicons name={categoryConfig.icon} size={13} color={categoryConfig.color} />
            <AppText variant="caption" weight="600" color="#6B6257" style={{ fontSize: 11 }}>
              {categoryConfig.label}
            </AppText>
          </View>

          {/* Time Window Pill */}
          <TouchableOpacity
            style={styles.windowPill}
            onPress={() => onWindowPress(task)}
            activeOpacity={0.7}
            disabled={isCompleted}
          >
            <Ionicons
              name={task.timingMode === 'window' ? 'hourglass-outline' : 'alarm-outline'}
              size={12}
              color="#8A8178"
            />
            <AppText
              variant="caption"
              weight="500"
              color="#8A8178"
              style={{ fontSize: 11 }}
            >
              {windowLabel}
            </AppText>
            {!isCompleted ? (
              <Ionicons name="chevron-down" size={11} color="#B9AFA2" />
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Task Title */}
        <AppText
          variant="body"
          weight="700"
          color={isCompleted ? '#A39A8E' : '#2B2A28'}
          style={[styles.title, isCompleted && styles.titleCompleted]}
        >
          {task.title || categoryConfig.label}
        </AppText>

        {/* Caretaker Assignment & Swap Status */}
        <View style={styles.assigneeLine}>
          <TouchableOpacity
            style={[
              styles.assigneeChip,
              isAssignedToMe && styles.assigneeChipMe,
              !isAssigned && styles.assigneeChipUnassigned,
            ]}
            onPress={() => onAssignPress(task)}
            activeOpacity={0.75}
            disabled={isCompleted}
          >
            {isAssigned ? (
              avatarMedia ? (
                <Image source={{ uri: avatarMedia }} style={styles.avatarImg} contentFit="cover" />
              ) : (
                <View style={[styles.avatarFallback, isAssignedToMe && { backgroundColor: '#1E4D35' }]}>
                  <AppText variant="caption" weight="800" color={isAssignedToMe ? '#FFFFFF' : '#1E4D35'} style={{ fontSize: 10 }}>
                    {task.assignment.name.charAt(0).toUpperCase()}
                  </AppText>
                </View>
              )
            ) : (
              <View style={[styles.unassignedIcon]}>
                <Ionicons name="person-add" size={11} color="#8A8178" />
              </View>
            )}

            <AppText
              variant="caption"
              weight="600"
              color={isAssignedToMe ? '#1E4D35' : !isAssigned ? '#8A8178' : '#6B6257'}
              numberOfLines={1}
            >
              {isAssignedToMe ? 'Assigned to You' : task.assignment?.name || 'Open to Family'}
            </AppText>

            {!isCompleted ? (
              <Ionicons name="swap-vertical" size={11} color="#B9AFA2" />
            ) : null}
          </TouchableOpacity>

          {/* Pending Swap Tag */}
          {task.activeSwap?.isRequested ? (
            <View style={styles.swapRequestedTag}>
              <Ionicons name="swap-horizontal" size={12} color="#8A8178" />
              <AppText variant="caption" weight="600" color="#8A8178" style={{ fontSize: 11 }}>
                Swap Requested
              </AppText>
            </View>
          ) : null}
        </View>

        {/* Real-time concurrency lock alert */}
        {isLockedByOther ? (
          <View style={styles.lockNotice}>
            <Ionicons name="hand-right" size={13} color="#8A8178" />
            <AppText variant="caption" weight="500" color="#8A8178">
              {task.inProgressLock?.lockedByName || 'A family member'} is doing this right now
            </AppText>
          </View>
        ) : null}

        {/* Footer: Completed vs Active actions */}
        {isCompleted ? (
          <View style={styles.completedBanner}>
            <Ionicons name="checkmark-circle" size={17} color="#1E4D35" />
            <AppText variant="caption" weight="500" color="#8A8178">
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
                <Ionicons name="swap-horizontal" size={14} color="#8A8178" />
                <AppText variant="caption" weight="500" color="#8A8178">
                  Request Swap
                </AppText>
              </TouchableOpacity>
            ) : !isAssigned ? (
              <TouchableOpacity
                style={styles.takeChoreBtn}
                onPress={() => onTakeChorePress(task)}
                activeOpacity={0.75}
              >
                <Ionicons name="hand-right-outline" size={13} color="#1E4D35" />
                <AppText variant="caption" weight="600" color="#1E4D35">
                  I'll Take This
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
              activeOpacity={0.8}
              disabled={isLockedByOther}
            >
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              <AppText variant="caption" weight="600" color="#FFFFFF">
                Mark Done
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
    overflow: 'hidden',
    marginHorizontal: Spacing.lg,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  cardCompleted: {
    opacity: 0.75,
  },
  leftAccentBar: {
    width: 3,
    borderRadius: 2,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  windowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 16,
    lineHeight: 20,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
  },
  assigneeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  assigneeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  assigneeChipMe: {
    backgroundColor: 'transparent',
  },
  assigneeChipUnassigned: {
    backgroundColor: 'transparent',
  },
  avatarImg: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  avatarFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unassignedIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapRequestedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#EFE6D8',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#EFE6D8',
  },
  requestSwapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 0,
  },
  takeChoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
  markDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#1E4D35',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  markDoneDisabled: {
    backgroundColor: '#B9AFA2',
  },
});
