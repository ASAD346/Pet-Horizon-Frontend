import React from 'react';
import { View, StyleSheet } from 'react-native';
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
      <View style={styles.banner}>
        <View style={styles.mainRow}>
          <View style={styles.planCol}>
            <AppText variant="caption" color="rgba(255, 255, 255, 0.55)" weight="500" style={styles.label}>
              Active subscription
            </AppText>
            <AppText variant="bodySmall" weight="700" color="#FFFFFF">
              {displayPlan}
            </AppText>
          </View>

          <View style={styles.infoCol}>
            <AppText variant="caption" color="rgba(255, 255, 255, 0.55)" weight="500" style={styles.label}>
              {autoRenew ? 'Renews' : 'Expires'}
            </AppText>
            <AppText variant="bodySmall" weight="600" color={autoRenew ? 'rgba(255,255,255,0.9)' : '#FCA5A5'}>
              {displayDate}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  banner: {
    backgroundColor: '#1E4D35',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planCol: {
    flexDirection: 'column',
    gap: 1,
  },
  infoCol: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 1,
  },
  label: {
    fontSize: 9,
  },
});
