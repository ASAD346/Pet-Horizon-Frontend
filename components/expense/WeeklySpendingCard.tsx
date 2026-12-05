import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Skeleton } from '@/components/ui/skeletons';
import { Radius, Spacing } from '../../constants/theme';
import { parseSafeDate } from '@/lib/timezone';

const CARD_GRAD: readonly [string, string] = ['#2D9D6E', '#2D9D6E'];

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
}

export function WeeklySpendingCard({
  periodLabel,
  limitLabel,
  spentPercent,
  remainingLabel,
  status,
  hasBudget = false,
  loading,
  onEditPress,
  periodStart,
  periodEnd,
}: WeeklySpendingCardProps) {
  const isOver = status === 'Over budget';
  const clampedPercent = Math.min(Number(spentPercent) || 0, 100);

  const gradientColors = CARD_GRAD;
  const accentColor = '#D8E8DA';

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
        {/* Card Header */}
        <View style={styles.topRow}>
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons name="paw" size={16} color={accentColor} />
            <AppText variant="caption" weight="600" color="rgba(255,255,255,0.72)" style={styles.logoText}>
              Spending
            </AppText>
          </View>
          <View style={styles.topRight}>
            {hasBudget && (
              <View style={styles.statusTag}>
                <View style={[styles.statusDot, { backgroundColor: isOver ? '#F87171' : accentColor }]} />
                <AppText variant="caption" weight="600" color={isOver ? '#FCA5A5' : 'rgba(255,255,255,0.72)'} style={styles.statusText}>
                  {isOver ? 'over budget' : `${spentPercent}% spent`}
                </AppText>
              </View>
            )}
            {onEditPress && (
              <TouchableOpacity
                style={styles.actionBtn}
                activeOpacity={0.8}
                onPress={() => onEditPress(!hasBudget)}
              >
                <Ionicons name="ellipsis-horizontal" size={14} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {loading ? (
          <View style={styles.skeletonContainer}>
            <View style={styles.balanceContainer}>
              <Skeleton width={110} height={10} tone="dark" style={{ marginBottom: 6 }} />
              <Skeleton width="55%" height={30} tone="dark" borderRadius={Radius.sm} style={{ marginBottom: 4 }} />
            </View>

            <View style={styles.progressContainer}>
              <Skeleton width="100%" height={4} tone="dark" borderRadius={2} />
            </View>

            <View style={styles.bottomRow}>
              <View style={styles.metaCol}>
                <Skeleton width={55} height={8} tone="dark" style={{ marginBottom: 4 }} />
                <Skeleton width={45} height={12} tone="dark" />
              </View>

              <View style={styles.metaCol}>
                <Skeleton width={70} height={8} tone="dark" style={{ marginBottom: 4 }} />
                <Skeleton width={55} height={12} tone="dark" />
              </View>

              <View style={[styles.metaCol, { alignItems: 'flex-end' }]}>
                <Skeleton width={40} height={8} tone="dark" style={{ marginBottom: 4 }} />
                <Skeleton width={35} height={12} tone="dark" />
              </View>
            </View>
          </View>
        ) : hasBudget ? (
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
    borderRadius: 18,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    backgroundColor: '#2D9D6E',
  },
  card: {
    padding: 18,
    borderRadius: 18,
    minHeight: 168,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoText: {
    letterSpacing: 0.2,
    fontSize: 11,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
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
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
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
