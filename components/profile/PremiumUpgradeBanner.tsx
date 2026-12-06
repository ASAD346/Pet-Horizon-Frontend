import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebounce';

interface PremiumUpgradeBannerProps {
  onUpgradePress: () => void;
}

export function PremiumUpgradeBanner({ onUpgradePress }: PremiumUpgradeBannerProps) {
  const debouncedUpgradePress = useDebouncedCallback(onUpgradePress, 600);
  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['#2D9D6E', '#2D9D6E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        <View style={styles.contentCol}>
          <AppText variant="caption" weight="600" color="rgba(255,255,255,0.62)" style={styles.badgeText}>
            Premium
          </AppText>
          
          <AppText variant="body" weight="700" color="#FFFFFF" style={styles.headline}>
            Give Your Pets the Best Care
          </AppText>
          
          <AppText variant="caption" color="rgba(255, 255, 255, 0.65)" style={styles.description}>
            Includes unlimited pets, family chore delegation, health cards & smart reminders.
          </AppText>
        </View>

        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={debouncedUpgradePress}
          activeOpacity={0.85}
        >
          <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.ctaText}>
            Upgrade
          </AppText>
          <Ionicons name="arrow-forward" size={11} color="#2D9D6E" />
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    padding: Spacing.lg - 2,
    gap: Spacing.md,
  },
  contentCol: {
    flex: 1,
    gap: 3,
  },
  badgeText: {
    fontSize: 10,
  },
  headline: {
    fontSize: 16,
    lineHeight: 21,
  },
  description: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FFFDF9',
    borderRadius: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
  },
  ctaText: {
    fontSize: 11.5,
  },
});





