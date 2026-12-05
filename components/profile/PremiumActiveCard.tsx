import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';

interface PremiumActiveCardProps {
  planName?: string;
  expiresAt?: string;
  autoRenew?: boolean;
}

export function PremiumActiveCard({ planName, expiresAt, autoRenew = true }: PremiumActiveCardProps) {
  let displayPlan = 'PREMIUM MEMBER';
  if (planName) {
    const lower = planName.toLowerCase();
    if (lower.includes('yearly') || lower.includes('annual')) {
      displayPlan = 'Premium Yearly';
    } else if (lower.includes('monthly')) {
      displayPlan = 'Premium Monthly';
    } else if (lower === 'pethorizon_premium' || lower === 'premium') {
      displayPlan = 'PetHorizon Premium';
    } else {
      displayPlan = planName
        .replace(/_/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    }
  }

  const displayDate = expiresAt 
    ? new Date(expiresAt).toLocaleDateString(undefined, { dateStyle: 'medium' })
    : 'N/A';

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['#1B5E4A', '#2D9D6E', '#3BB281']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.ringTopRight} pointerEvents="none" />
        <View style={styles.ringBottomLeft} pointerEvents="none" />

        <View style={styles.mainRow}>
          <View style={styles.planCol}>
            <View style={styles.badgeRow}>
              <MaterialCommunityIcons name="crown-outline" size={13} color="#D8F3E5" />
              <AppText variant="caption" color="rgba(255, 255, 255, 0.78)" weight="600" style={styles.label}>
                Active subscription
              </AppText>
            </View>
            <AppText variant="body" weight="800" color="#FFFFFF">
              {displayPlan}
            </AppText>
          </View>

          <View style={styles.infoCol}>
            <AppText variant="caption" color="rgba(255, 255, 255, 0.72)" weight="500" style={styles.label}>
              {autoRenew ? 'Renews' : 'Expires'}
            </AppText>
            <AppText variant="bodySmall" weight="700" color={autoRenew ? '#FFFFFF' : '#FCA5A5'}>
              {displayDate}
            </AppText>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#164E3D',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.22,
        shadowRadius: 14,
      },
      android: {
        elevation: 7,
      },
    }),
  },
  banner: {
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  ringTopRight: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -45,
    right: -30,
  },
  ringBottomLeft: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    bottom: -35,
    left: -20,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  planCol: {
    flexDirection: 'column',
    gap: 2,
  },
  infoCol: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 2,
  },
  label: {
    fontSize: 10.5,
  },
});
