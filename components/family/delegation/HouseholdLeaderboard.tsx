import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { FamilyGoalStats } from '@/types/delegation';
import { resolveMediaUrl } from '@/lib/mediaUrl';

interface HouseholdLeaderboardProps {
  stats: FamilyGoalStats | null;
  familyName?: string;
}

export function HouseholdLeaderboard({ stats, familyName = 'Household' }: HouseholdLeaderboardProps) {
  const members = stats?.currentWeekStats?.memberBreakdown || [];
  const adherence = stats?.currentWeekStats?.adherencePercentage ?? 95;

  if (members.length === 0) return null;

  return (
    <View style={styles.container}>
      {/* Inspiring Positive Adherence Card */}
      <View style={styles.adherenceBanner}>
        <View style={styles.trophyIconWrap}>
          <Ionicons name="trophy-outline" size={18} color="#2D9D6E" />
        </View>
        <View style={styles.bannerTextCol}>
          <AppText variant="bodySmall" weight="700" color="#2B2A28">
            {familyName} Adherence: {adherence}%
          </AppText>
          <AppText variant="caption" color="#8A8178" style={{ lineHeight: 16 }}>
            Wonderful team effort keeping your pet cared for and healthy this week!
          </AppText>
        </View>
      </View>

      {/* Contribution Table Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="ribbon-outline" size={14} color="#8A8178" />
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.headerTitle}>
            Family activity
          </AppText>
        </View>

        {members.map((member, index) => {
          const isFirst = index === 0 && member.minutesWalked > 0;
          const media = resolveMediaUrl(member.avatarUrl);

          return (
            <View
              key={member.userId || index}
              style={[styles.memberRow, index !== members.length - 1 && styles.rowDivider]}
            >
              <View style={styles.rankWrap}>
                {isFirst ? (
                  <Ionicons name="ribbon" size={18} color="#2D9D6E" />
                ) : (
                  <AppText variant="caption" weight="500" color="#B9AFA2">
                    #{index + 1}
                  </AppText>
                )}
              </View>

              {/* Avatar */}
              <View style={styles.avatarWrap}>
                {media ? (
                  <Image source={{ uri: media }} style={styles.avatarImg} contentFit="cover" />
                ) : (
                  <View style={styles.avatarFallback}>
                    <AppText variant="caption" weight="700" color="#2D9D6E">
                      {member.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>
                )}
              </View>

              {/* Member Details */}
              <View style={styles.memberInfo}>
                <AppText variant="bodySmall" weight="700" color="#2B2A28">
                  {member.name}
                </AppText>
                <View style={styles.badgeRow}>
                  <View style={styles.badgeChip}>
                    <AppText variant="caption" weight="500" color="#8A8178" style={{ fontSize: 10 }}>
                      {member.badge || 'Care Champion'}
                    </AppText>
                  </View>
                </View>
              </View>

              {/* Stats */}
              <View style={styles.metricWrap}>
                {member.minutesWalked > 0 ? (
                  <AppText variant="bodySmall" weight="700" color="#2D9D6E">
                    {member.minutesWalked} mins
                  </AppText>
                ) : (
                  <AppText variant="bodySmall" weight="700" color="#2D9D6E">
                    {member.totalTasksCount} tasks
                  </AppText>
                )}
                <AppText variant="caption" color="#8A8178" style={{ fontSize: 11 }}>
                  {member.walksCount} walks • {member.feedingsCount} feeds
                </AppText>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  adherenceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  trophyIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextCol: {
    flex: 1,
    gap: 2,
  },
  card: {
    backgroundColor: 'transparent',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
  },
  headerTitle: {
    fontSize: 11,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  rankWrap: {
    width: 22,
    alignItems: 'center',
  },
  avatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 36,
    height: 36,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  badgeChip: {
    paddingHorizontal: 0,
    paddingVertical: 2,
  },
  metricWrap: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
