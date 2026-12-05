import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Radius, Spacing } from '../../constants/theme';
import { parseSafeDate } from '@/lib/timezone';
import { resolveMediaUrl } from '@/lib/mediaUrl';

const CARD_GRAD: readonly [string, string, string] = ['#1B5E4A', '#2D9D6E', '#3BB281'];

interface WeeklySpendingCardProps {
  periodLabel: string;
  limitLabel: string;
  spentPercent: number;
  remainingLabel: string;
  status: string;
  hasBudget?: boolean;
  loading?: boolean;
  isPremium?: boolean;
  onEditPress?: (isNew?: boolean) => void;
  periodStart?: string;
  periodEnd?: string;
  petName?: string;
  petAvatar?: string | null;
}

export function WeeklySpendingCard({
  periodLabel,
  limitLabel,
  spentPercent,
  remainingLabel,
  status,
  hasBudget = false,
  onEditPress,
  periodEnd,
  petName,
  petAvatar,
}: WeeklySpendingCardProps) {
  const isOver = status === 'Over budget';
  const clampedPercent = Math.min(Number(spentPercent) || 0, 100);
  const resolvedPetAvatar = petAvatar ? resolveMediaUrl(petAvatar) : null;

  const gradientColors = CARD_GRAD;
  const accentColor = '#D8F3E5';

  const formattedEnd = periodEnd
    ? parseSafeDate(periodEnd).toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' })
    : '00/00';

  const cleanPeriodLabel = React.useMemo(() => {
    const lower = (periodLabel || '').toLowerCase();
    if (lower.includes('week')) return 'Week';
    if (lower.includes('month')) return 'Month';
    return periodLabel;
  }, [periodLabel]);

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={gradientColors as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Subtle 3D layered card rings */}
        <View style={styles.cardRingTopRight} pointerEvents="none" />
        <View style={styles.cardRingBottomLeft} pointerEvents="none" />

        {/* Card Header: Pet Badge + Wallet Name + Quick Budget Pill */}
        <View style={styles.topRow}>
          <View style={styles.logoContainer}>
            {resolvedPetAvatar ? (
              <Image source={{ uri: resolvedPetAvatar }} style={styles.petAvatarImg} contentFit="cover" />
            ) : (
              <View style={styles.petAvatarFallback}>
                <MaterialCommunityIcons name="paw" size={14} color="#FFFFFF" />
              </View>
            )}
            <AppText variant="caption" weight="700" color="#FFFFFF" style={styles.logoText} numberOfLines={1}>
              {petName ? `${petName}'s Wallet` : 'Pet Wallet'}
            </AppText>
          </View>
          <View style={styles.topRight}>
            {hasBudget && (
              <View style={styles.statusTag}>
                <View style={[styles.statusDot, { backgroundColor: isOver ? '#FCA5A5' : accentColor }]} />
                <AppText variant="caption" weight="600" color={isOver ? '#FECACA' : 'rgba(255,255,255,0.88)'} style={styles.statusText}>
                  {isOver ? 'Over budget' : `${spentPercent}% spent`}
                </AppText>
              </View>
            )}
            {onEditPress && (
              <TouchableOpacity
                style={styles.budgetPillBtn}
                activeOpacity={0.8}
                onPress={() => onEditPress(!hasBudget)}
              >
                <Ionicons name={hasBudget ? 'add' : 'wallet-outline'} size={13} color="#FFFFFF" />
                <AppText variant="caption" weight="700" color="#FFFFFF" style={styles.budgetPillText}>
                  {hasBudget ? 'Budget' : 'Set'}
                </AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {hasBudget ? (
          <>
            {/* Main Balance Display */}
            <View style={styles.balanceContainer}>
              <AppText variant="caption" weight="500" color="rgba(255,255,255,0.6)" style={styles.balanceLabel}>
                Available balance
              </AppText>
              <AppText variant="h1" weight="800" color="#FFFFFF" style={styles.balanceText}>
                {remainingLabel}
              </AppText>
            </View>

            {/* Premium Sleek Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${clampedPercent}%`, backgroundColor: isOver ? '#F87171' : accentColor },
                  ]}
                />
              </View>
            </View>

            {/* Bottom Metadata Info */}
            <View style={styles.bottomRow}>
              <View style={styles.metaCol}>
                <AppText variant="caption" weight="500" color="rgba(255,255,255,0.55)" style={styles.metaHeader}>
                  Period
                </AppText>
                <AppText variant="bodySmall" weight="700" color="#FFFFFF" style={styles.metaVal}>
                  {cleanPeriodLabel}
                </AppText>
              </View>

              <View style={styles.metaCol}>
                <AppText variant="caption" weight="500" color="rgba(255,255,255,0.55)" style={styles.metaHeader}>
                  Limit
                </AppText>
                <AppText variant="bodySmall" weight="700" color="#FFFFFF" style={styles.metaVal}>
                  {limitLabel}
                </AppText>
              </View>

              <View style={[styles.metaCol, { alignItems: 'flex-end' }]}>
                <AppText variant="caption" weight="500" color="rgba(255,255,255,0.55)" style={styles.metaHeader}>
                  Expiry
                </AppText>
                <AppText variant="bodySmall" weight="700" color="#FFFFFF" style={styles.metaVal}>
                  {formattedEnd}
                </AppText>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyHeader}>
              <MaterialCommunityIcons name="wallet-plus-outline" size={24} color={accentColor} />
              <AppText variant="body" weight="800" color="#FFFFFF" style={styles.emptyTitle}>
                No Budget Configured
              </AppText>
            </View>
            <AppText variant="caption" color="rgba(255,255,255,0.5)" style={styles.emptySubtitle}>
              Take control of your pet expenses. Configure a spending limit to start tracking.
            </AppText>
            <TouchableOpacity
              style={styles.setupBtn}
              activeOpacity={0.8}
              onPress={() => onEditPress?.(true)}
            >
              <Ionicons name="add-circle" size={15} color="#2D9D6E" />
              <AppText variant="bodySmall" weight="700" color="#2D9D6E">
                Configure Spending Budget
              </AppText>
            </TouchableOpacity>
          </View>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 22,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    backgroundColor: '#1B5E4A',
    ...Platform.select({
      ios: {
        shadowColor: '#164E3D',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.24,
        shadowRadius: 16,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  card: {
    padding: 20,
    borderRadius: 22,
    minHeight: 178,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardRingTopRight: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -55,
    right: -40,
  },
  cardRingBottomLeft: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    bottom: -45,
    left: -25,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 8,
  },
  petAvatarImg: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  petAvatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  logoText: {
    letterSpacing: 0.1,
    fontSize: 13,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  budgetPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  budgetPillText: {
    fontSize: 11,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  statusText: {
    fontSize: 11,
  },
  balanceContainer: {
    marginBottom: 10,
  },
  balanceLabel: {
    fontSize: 11,
    marginBottom: 3,
  },
  balanceText: {
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaCol: {
    flex: 1,
  },
  metaHeader: {
    fontSize: 10,
    marginBottom: 2,
  },
  metaVal: {
    fontSize: 11,
  },
  setupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFDF9',
    paddingVertical: 10,
    borderRadius: 14,
    width: '100%',
    justifyContent: 'center',
    marginTop: 8,
  },
  skeletonContainer: {
    width: '100%',
  },
  emptyContainer: {
    paddingVertical: 4,
    alignItems: 'flex-start',
    width: '100%',
  },
  emptyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  emptyTitle: {
    letterSpacing: -0.2,
  },
  emptySubtitle: {
    lineHeight: 16,
    marginBottom: 8,
  },
});
