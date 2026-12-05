import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { SkeletonCodeBlock } from '@/components/ui/skeletons';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';

interface FamilyOverviewCardProps {
  familyName: string;
  memberCount: number;
  petCount: number;
  isPremium: boolean;
  joinCode: string | null;
  loadingInvite?: boolean;
  canInvite: boolean;
  showInviteSection?: boolean;
  onShareCode?: () => void;
  onInvitePress?: () => void;
  onUpgradePress?: () => void;
}

export function FamilyOverviewCard({
  familyName,
  memberCount,
  petCount,
  isPremium,
  joinCode,
  loadingInvite,
  canInvite,
  showInviteSection = true,
  onShareCode,
  onInvitePress,
  onUpgradePress,
}: FamilyOverviewCardProps) {
  // Single flat deep-green card for every tier.
  const gradientColors = ['#2D9D6E', '#2D9D6E'] as const;
  const themeGreen = '#2D9D6E';

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.gradient,
          { paddingVertical: showInviteSection ? 18 : 14 },
        ]}
      >
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <AppText variant="h3" weight="700" color="#FFFFFF" style={styles.familyName} ellipsizeMode="tail" numberOfLines={1}>
              {familyName}
            </AppText>
          </View>

          <View style={[styles.statsRow, { marginBottom: showInviteSection ? Spacing.md : 0 }]}>
            <Ionicons name="people-outline" size={13} color="rgba(255, 255, 255, 0.75)" style={{ marginRight: 4 }} />
            <AppText variant="bodySmall" color="rgba(255, 255, 255, 0.85)" style={styles.statsText}>
              {memberCount} active member{memberCount === 1 ? '' : 's'}
            </AppText>
            <AppText variant="bodySmall" color="rgba(255, 255, 255, 0.4)" style={styles.separator}>
              •
            </AppText>
            <Ionicons name="paw-outline" size={13} color="rgba(255, 255, 255, 0.75)" style={{ marginRight: 4 }} />
            <AppText variant="bodySmall" color="rgba(255, 255, 255, 0.85)" style={styles.statsText}>
              {petCount} pet{petCount === 1 ? '' : 's'}
            </AppText>
          </View>

          {showInviteSection ? (
            <>
              <View style={styles.codeBox}>
                <View style={styles.codeTextBlock}>
                  <AppText variant="caption" weight="500" color="rgba(255,255,255,0.6)" style={styles.codeLabel}>
                    Invitation code
                  </AppText>
                  {loadingInvite ? (
                    <SkeletonCodeBlock />
                  ) : joinCode ? (
                    <AppText variant="h3" weight="700" color="#FFFFFF" style={styles.codeValue}>
                      {joinCode}
                    </AppText>
                  ) : (
                    <AppText variant="bodySmall" color="rgba(255,255,255,0.6)" style={styles.codeEmptyText}>
                      No invite code generated yet
                    </AppText>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.shareBtn}
                  onPress={onShareCode ?? (() => {})}
                  disabled={loadingInvite}
                  activeOpacity={0.7}
                  accessibilityLabel="Share join code"
                >
                  <Ionicons name="share-outline" size={18} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.inviteBtn}
                onPress={onInvitePress ?? (() => {})}
                disabled={loadingInvite}
                activeOpacity={0.9}
              >
                <Ionicons name="person-add-outline" size={16} color={themeGreen} />
                <AppText variant="bodySmall" weight="700" color={themeGreen}>
                  Invite Member
                </AppText>
              </TouchableOpacity>
            </>
          ) : null}

          {!isPremium && onUpgradePress ? (
            <TouchableOpacity onPress={onUpgradePress} activeOpacity={0.7} style={styles.upgradeLink}>
              <AppText variant="caption" weight="600" color="rgba(255,255,255,0.75)">
                Upgrade to invite family
              </AppText>
            </TouchableOpacity>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderRadius: 18,
    backgroundColor: '#2D9D6E',
    overflow: 'hidden',
  },
  gradient: {
    borderRadius: 18,
    padding: 18,
    position: 'relative',
  },
  bgCircle1: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    top: -40,
    right: -30,
  },
  bgCircle2: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    bottom: -30,
    left: -20,
  },
  watermark: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    zIndex: 1,
  },
  content: {
    zIndex: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  familyName: {
    flex: 1,
    marginRight: Spacing.sm,
    fontSize: 20,
    lineHeight: 26,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 220, 80, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 220, 80, 0.35)',
  },
  freePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  freePillInteractive: {
    backgroundColor: 'rgba(255, 241, 118, 0.18)',
    borderColor: 'rgba(255, 241, 118, 0.45)',
  },
  pillText: {
    fontSize: 9,
    letterSpacing: 0.4,
    lineHeight: 11,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  statsText: {
    fontSize: 12,
    opacity: 0.9,
  },
  separator: {
    marginHorizontal: Spacing.sm,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 10,
    marginBottom: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  codeTextBlock: {
    flex: 1,
  },
  codeLabel: {
    marginBottom: 2,
    fontSize: 10,
  },
  codeValue: {
    letterSpacing: 1.5,
    fontSize: 16,
    lineHeight: 20,
  },
  codeEmptyText: {
    fontSize: 12,
    lineHeight: 17,
    opacity: 0.85,
    marginTop: 2,
  },
  shareBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    minHeight: 44,
  },
  upgradeLink: {
    alignSelf: 'center',
    marginTop: 12,
  },
});
