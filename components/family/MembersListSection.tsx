import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { SkeletonList } from '@/components/ui/skeletons';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';
import type { FamilyMemberDisplay } from '@/types/family';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { mapModuleNameToLabel } from '@/lib/family/formatters';

interface MembersListSectionProps {
  members: FamilyMemberDisplay[];
  loading?: boolean;
  manageableIds?: string[];
  onMemberSettingsPress?: (memberId: string) => void;
  isPremium?: boolean;
  isOwner?: boolean;
  hostName?: string | null;
  currentUserId?: string | null;
  onInfoPress?: () => void;
  allowedModules?: string[];
}

function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function MemberAvatar({ name, color, pictureUrl }: { name: string; color: string; pictureUrl?: string }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const resolvedUrl = pictureUrl ? resolveMediaUrl(pictureUrl) : null;
  const fillBg = color && color !== '#FFFFFF' && color !== 'transparent' ? color : '#2D9D6E';

  if (resolvedUrl && !imgFailed) {
    return (
      <View style={[styles.avatarOuter, { borderColor: fillBg, backgroundColor: fillBg }]}>
        <Image
          source={{ uri: resolvedUrl }}
          style={styles.avatarImage}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          onError={() => setImgFailed(true)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.avatarOuter, { borderColor: fillBg }]}>
      <View style={[styles.avatarInner, { backgroundColor: fillBg }]}>
        <AppText variant="bodySmall" weight="700" color="#FFFFFF">
          {getInitials(name)}
        </AppText>
      </View>
    </View>
  );
}

export function MembersListSection({
  members,
  loading,
  manageableIds = [],
  onMemberSettingsPress,
  isPremium = false,
  isOwner = true,
  hostName = null,
  currentUserId = null,
  onInfoPress,
  allowedModules = [],
}: MembersListSectionProps) {
  const activeCount = members.length;

  const themeGreen = '#2D9D6E';

  return (
    <View style={styles.section}>
      {members.length === 0 ? (
        <View style={styles.emptyMembersCard}>
          <MascotView mascot="family" size="compact" />
          <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.emptyMembersTitle}>
            No members yet
          </AppText>
          <AppText variant="caption" color="#8A8178" style={styles.emptyMembersDesc}>
            {"Invite family members or caregivers to help manage your pet's daily routine."}
          </AppText>
        </View>
      ) : (
        members.map((member) => {
          const canManage = manageableIds.includes(member.id);
          const isPressable = canManage;
          const CardContainer = isPressable ? TouchableOpacity : View;

          const lowercaseAllowed = (member.allowedModules ?? []).map(m => m.toLowerCase().trim());
          const uniqueModules = [...new Set(lowercaseAllowed)];
          
          const normalizedModules = uniqueModules.map(m => {
            if (m === 'walk') return 'walks';
            if (m === 'food') return 'feeding';
            return m;
          });
          
          const uniqueNormalized = [...new Set(normalizedModules)];

          const printableModules = uniqueNormalized.filter(
            (m) => m !== 'journal' && m !== 'expenses' && m !== 'expense'
          );

          return (
            <CardContainer
              key={member.id}
              style={styles.memberCard}
              activeOpacity={isPressable ? 0.85 : 1}
              onPress={isPressable ? () => onMemberSettingsPress?.(member.id) : undefined}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MemberAvatar name={member.name} color={member.avatarColor} pictureUrl={member.profilePicture} />
                
                <View style={styles.memberInfo}>
                  <AppText variant="body" weight="700" color="#2B2A28">
                    {member.name}
                  </AppText>
                  
                  {member.subtitle && !/^admin\b/i.test(member.subtitle.trim()) ? (
                    <AppText variant="caption" weight="500" color="#8A8178" numberOfLines={1}>
                      {member.subtitle}
                    </AppText>
                  ) : member.isAdmin ? (
                    <AppText variant="caption" weight="500" color="#8A8178" numberOfLines={1}>
                      Pet Owner
                    </AppText>
                  ) : null}

                  {member.hostBadge ? (
                    <View style={styles.hostBadgeRow}>
                      <Ionicons name="link-outline" size={10} color={themeGreen} style={{ marginRight: 3 }} />
                      <AppText variant="caption" weight="800" color={themeGreen} style={styles.hostBadgeText}>
                        {member.hostBadge}
                      </AppText>
                    </View>
                  ) : null}
                </View>

                 <View style={styles.rightActionRow}>
                  {member.isAdmin ? (
                    <View style={styles.roleInline}>
                      <Ionicons name="shield-checkmark" size={11} color="#2D9D6E" />
                      <AppText variant="caption" weight="600" color="#2D9D6E" style={styles.roleText}>
                        Admin
                      </AppText>
                    </View>
                  ) : (
                    <View style={styles.roleInline}>
                      <Ionicons name="person-outline" size={11} color="#8A8178" />
                      <AppText variant="caption" weight="500" color="#8A8178" style={styles.roleText}>
                        Member
                      </AppText>
                    </View>
                  )}

                  {canManage ? (
                    <TouchableOpacity
                      style={styles.settingsBtn}
                      activeOpacity={0.7}
                      accessibilityLabel="Member settings"
                      onPress={() => onMemberSettingsPress?.(member.id)}
                    >
                      <Ionicons name="settings-outline" size={16} color="#8A8178" />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>



            </CardContainer>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 22,
  },
  activeBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  memberCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  avatarOuter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  avatarInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
    paddingRight: Spacing.xs,
  },
  rightActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  roleBadgeNormal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  roleInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  roleText: {
    fontSize: 10,
  },
  settingsBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  emptyMembersCard: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
  },
  emptyMembersTitle: {
    marginTop: 4,
  },
  emptyMembersDesc: {
    textAlign: 'center',
    lineHeight: 17,
    maxWidth: 250,
    marginTop: 2,
  },
  guestBannerContainer: {
    marginBottom: Spacing.md,
  },
  guestInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF8EE',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(92, 179, 93, 0.2)',
  },
  guestInfoText: {
    flex: 1,
    lineHeight: 15,
  },
  myAccessContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: -Spacing.xs,
    marginBottom: Spacing.sm,
  },
  myAccessTitle: {
    fontSize: 10,
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  chipsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  accessChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  chipAllowed: {
    backgroundColor: '#D9F2E6',
    borderColor: '#C8E6C9',
  },
  chipDenied: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  infoIconBtn: {
    padding: 2,
  },
  accessDetailsSection: {
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: Spacing.sm,
  },
  miniChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  miniChip: {
    backgroundColor: '#D9F2E6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  miniChipReadOnly: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hostBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  hostBadgeText: {
    fontSize: 9,
  },

});
