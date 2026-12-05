import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';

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
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <AppText variant="h3" weight="700" color="#212121" style={styles.familyName} ellipsizeMode="tail" numberOfLines={1}>
          {familyName}
        </AppText>
      </View>

      <View style={[styles.statsRow, { marginBottom: showInviteSection ? Spacing.md : 0 }]}>
        <Ionicons name="people-outline" size={14} color="#2D9D6E" style={{ marginRight: 4 }} />
        <AppText variant="bodySmall" color="#5F5B54" style={styles.statsText}>
          {memberCount} active member{memberCount === 1 ? '' : 's'}
        </AppText>
        <AppText variant="bodySmall" color="#B9AFA2" style={styles.separator}>
          •
        </AppText>
        <Ionicons name="paw-outline" size={14} color="#2D9D6E" style={{ marginRight: 4 }} />
        <AppText variant="bodySmall" color="#5F5B54" style={styles.statsText}>
          {petCount} pet{petCount === 1 ? '' : 's'}
        </AppText>
      </View>

      {showInviteSection ? (
        <>
          <View style={styles.codeBox}>
            <View style={styles.codeTextBlock}>
              <AppText variant="caption" weight="600" color="#6B7280" style={styles.codeLabel}>
                Invitation code
              </AppText>
              {joinCode ? (
                <AppText variant="h3" weight="800" color="#212121" style={styles.codeValue}>
                  {joinCode}
                </AppText>
              ) : (
                <AppText variant="bodySmall" color="#6B7280" style={styles.codeEmptyText}>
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
              <Ionicons name="share-outline" size={18} color="#2D9D6E" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.inviteBtn}
            onPress={onInvitePress ?? (() => {})}
            disabled={loadingInvite}
            activeOpacity={0.9}
          >
            <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
            <AppText variant="bodySmall" weight="700" color="#FFFFFF">
              Invite Member
            </AppText>
          </TouchableOpacity>
        </>
      ) : null}

      {!isPremium && onUpgradePress ? (
        <TouchableOpacity onPress={onUpgradePress} activeOpacity={0.7} style={styles.upgradeLink}>
          <AppText variant="caption" weight="600" color="#2D9D6E">
            Upgrade to invite family
          </AppText>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D6DDD4',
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
    marginBottom: Spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#D6DDD4',
  },
  codeTextBlock: {
    flex: 1,
  },
  codeLabel: {
    marginBottom: 2,
    fontSize: 11,
  },
  codeValue: {
    letterSpacing: 1.5,
    fontSize: 16,
    lineHeight: 20,
  },
  codeEmptyText: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  shareBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2D9D6E',
    borderRadius: 12,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    minHeight: 44,
  },
  upgradeLink: {
    alignSelf: 'center',
    marginTop: 12,
  },
});
