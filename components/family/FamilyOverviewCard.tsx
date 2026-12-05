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
  loadingInvite,
  showInviteSection = true,
  onInvitePress,
  onUpgradePress,
}: FamilyOverviewCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.infoCol}>
          <AppText
            variant="h3"
            weight="700"
            color="#212121"
            style={styles.familyName}
            ellipsizeMode="tail"
            numberOfLines={1}
          >
            {familyName}
          </AppText>
          <View style={styles.statsRow}>
            <Ionicons name="people-outline" size={13} color="#2D9D6E" style={{ marginRight: 4 }} />
            <AppText variant="caption" weight="600" color="#5F5B54" style={styles.statsText}>
              {memberCount} member{memberCount === 1 ? '' : 's'}
            </AppText>
            <AppText variant="caption" color="#B9AFA2" style={styles.separator}>
              •
            </AppText>
            <Ionicons name="paw-outline" size={13} color="#2D9D6E" style={{ marginRight: 4 }} />
            <AppText variant="caption" weight="600" color="#5F5B54" style={styles.statsText}>
              {petCount} pet{petCount === 1 ? '' : 's'}
            </AppText>
          </View>
        </View>

        {showInviteSection ? (
          <TouchableOpacity
            style={styles.invitePill}
            onPress={onInvitePress ?? (() => {})}
            disabled={loadingInvite}
            activeOpacity={0.85}
          >
            <Ionicons name="person-add-outline" size={14} color="#FFFFFF" />
            <AppText variant="caption" weight="700" color="#FFFFFF">
              Invite
            </AppText>
          </TouchableOpacity>
        ) : null}
      </View>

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
    paddingBottom: Spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D6DDD4',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  familyName: {
    fontSize: 19,
    lineHeight: 24,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statsText: {
    fontSize: 12,
  },
  separator: {
    marginHorizontal: 6,
  },
  invitePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  upgradeLink: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },
});
