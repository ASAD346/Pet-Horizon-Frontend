import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Radius, Spacing } from '@/constants/theme';
import type { InProgressLock } from '@/types/delegation';

interface DoubleCareBannerProps {
  locks: { taskTitle: string; lock: InProgressLock }[];
}

export function DoubleCareBanner({ locks }: DoubleCareBannerProps) {
  if (!locks || locks.length === 0) return null;

  return (
    <View style={styles.container}>
      {locks.map(({ taskTitle, lock }, idx) => (
        <View key={idx} style={styles.bannerRow}>
          <View style={styles.iconContainer}>
            <Ionicons name="hand-right" size={15} color="#8A8178" />
            <View style={styles.pulseDot} />
          </View>
          <View style={styles.textContainer}>
            <AppText variant="bodySmall" weight="600" color="#2B2A28">
              {lock.lockedByName || 'A family member'} is doing this right now
            </AppText>
            <AppText variant="caption" color="#8A8178">
              Currently handling “{taskTitle}”. Chore locked to prevent duplicate care.
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 0,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#1E4D35',
  },
  textContainer: {
    flex: 1,
  },
});
