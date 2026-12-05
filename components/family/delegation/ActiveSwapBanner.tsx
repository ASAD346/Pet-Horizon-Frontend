import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { DelegationTask } from '@/types/delegation';

interface ActiveSwapBannerProps {
  pendingSwaps: DelegationTask[];
  onAcceptSwap: (task: DelegationTask) => void;
}

export function ActiveSwapBanner({ pendingSwaps, onAcceptSwap }: ActiveSwapBannerProps) {
  if (!pendingSwaps || pendingSwaps.length === 0) return null;

  return (
    <View style={styles.container}>
      {pendingSwaps.map((task) => (
        <View key={task._id} style={styles.card}>
          <View style={styles.leftBar} />
          <View style={styles.content}>
            <View style={styles.headerRow}>
              <View style={styles.pillBadge}>
                <Ionicons name="swap-horizontal" size={13} color="#2D9D6E" />
                <AppText variant="caption" weight="600" color="#2D9D6E" style={{ fontSize: 11 }}>
                  Swap needed
                </AppText>
              </View>
              <AppText variant="caption" color="#8A8178">
                {task.timingMode === 'window'
                  ? `${task.window?.startTime} – ${task.window?.endTime}`
                  : task.exactTime}
              </AppText>
            </View>

            <AppText variant="bodySmall" weight="600" color="#2B2A28" style={styles.title}>
              {task.activeSwap?.requestedByName || 'Family Member'} requested cover for{' '}
              <AppText variant="bodySmall" weight="700" color="#2D9D6E">
                {task.title || task.category}
              </AppText>
            </AppText>

            {task.activeSwap?.note ? (
              <AppText variant="caption" color="#8A8178" style={styles.note}>
                “{task.activeSwap.note}”
              </AppText>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.coverButton}
                activeOpacity={0.8}
                onPress={() => onAcceptSwap(task)}
              >
                <Ionicons name="hand-right" size={13} color="#FFFFFF" />
                <AppText variant="caption" weight="600" color="#FFFFFF">
                  I Can Cover
                </AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  card: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
    paddingVertical: 8,
  },
  leftBar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: '#2D9D6E',
  },
  content: {
    flex: 1,
    paddingLeft: 10,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    lineHeight: 18,
  },
  note: {
    fontStyle: 'italic',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  coverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
});
