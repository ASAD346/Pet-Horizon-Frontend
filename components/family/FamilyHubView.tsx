import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  View,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthInfoBanner } from '@/components/auth/AuthInfoBanner';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { useToast } from '@/hooks/useToast';
import { FamilyHubHeader } from './FamilyHubHeader';
import { FamilyOverviewCard } from '@/components/family/FamilyOverviewCard';
import { InviteFamilySheet } from '@/components/family/InviteFamilySheet';
import { CareTeamSheet } from '@/components/family/CareTeamSheet';
import { MemberPermissionsSheet } from '@/components/family/MemberPermissionsSheet';
import { MembersListSection } from '@/components/family/MembersListSection';
import { FamilyTasksHub } from '@/components/family/delegation';
import { HomeTheme, Spacing, Radius, Palette } from '@/constants/theme';
import { SkeletonFamilyHub } from '@/components/ui/skeletons';
import { useStaleLoadScope } from '@/hooks/useStaleLoadScope';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { usePetMembers } from '@/hooks/usePetMembers';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import { usePetContext } from '@/hooks/usePetContext';
import { usePets } from '@/hooks/usePets';
import { LogJournalSheet } from '@/components/journal';
import { QrScannerModal } from '@/components/family/QrScannerModal';
import { AcceptInviteModal } from '@/components/family/AcceptInviteModal';
import { generatePetInvite } from '@/services/family/familyApi';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import {
  buildFamilyMembersList,
  buildGuestMemberDisplay,
  formatJoinCode,
  isPetOwner,
  mapModuleNameToLabel,
} from '@/lib/family/formatters';
import {
  buildInviteShareMessage,
  resolveInviteAppLink,
  resolveInviteWebLink,
} from '@/lib/family/inviteLinks';
import { getErrorMessage } from '@/lib/api/errors';
import { fetchPetPermissions } from '@/services/schedules/feedingApi';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { useTabHeaderActions } from '@/hooks/useTabHeaderActions';
import type { FamilyMemberDisplay, GenerateInviteResponse, PetMemberRow } from '@/types/family';
import { useRouter } from 'expo-router';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';

export function FamilyHubView() {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { clearance: tabBarClearance } = useTabBarLayout();
  const { tabletConstraintStyle } = useResponsiveLayout();
  const { notificationCount, onNotificationsPress } = useTabHeaderActions();
  const { token, user } = useAuth();
  const { activePetId } = usePetContext();
  const { pet, loading: petLoading, reload: reloadPet } = useActivePet(token);
  // isOwner: whether the user is the admin of the *currently viewed* pet (may be a shared pet)
  const isOwner = isPetOwner(pet?.ownerUserId, user?._id);
  const { members, setMembers, loading: membersLoading, error: membersError, reload: reloadMembers } =
    usePetMembers(token, activePetId ?? pet?._id ?? null, true);

  // Load ALL pets to determine if user owns at least one pet themselves
  const { pets: allPets } = usePets(token, activePetId ?? null, user?._id);
  // userHasOwnedPet: true when the user is the registered owner of at least one pet
  const userHasOwnedPet = allPets.some((p) => isPetOwner(p.ownerUserId, user?._id));
  const { showToast, showErrorToast } = useToast();

  useEffect(() => {
    if (membersError) {
      showErrorToast(membersError);
    }
  }, [membersError, showErrorToast]);

  const { canViewJournal, ownerName, allowedModules = [] } = usePetPermissions(token, pet, user?._id);
  const [journalVisible, setJournalVisible] = useState(false);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [scannedToken, setScannedToken] = useState<string | null>(null);
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);

  const [inviteSheetVisible, setInviteSheetVisible] = useState(false);
  const [careTeamSheetVisible, setCareTeamSheetVisible] = useState(false);
  const [invite, setInvite] = useState<GenerateInviteResponse | null>(null);
  const [guestMembers, setGuestMembers] = useState<FamilyMemberDisplay[]>([]);
  const [guestLoading, setGuestLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [permissionsVisible, setPermissionsVisible] = useState(false);
  const [selectedMember, setSelectedMember] = useState<PetMemberRow | null>(null);
  const [activeTab, setActiveTab] = useState<'team' | 'chores'>('team');
  const guestScopeKey =
    token && pet?._id && !isOwner ? `${token}:${pet._id}:guest` : null;
  const { shouldBlockUI: shouldBlockGuestUI, markLoaded: markGuestLoaded, reset: resetGuestScope } =
    useStaleLoadScope(guestScopeKey);

  const { isPremium, refetch: refetchPremium } = usePremiumStatus();

  const manageableMemberIds = useMemo(
    () => members.map((member) => member.userId._id),
    [members],
  );

  // canInvite: user can invite to the *active* pet only if they own it and are premium
  const canInvite = Boolean(pet?._id && token && isOwner && isPremium);

  // canManageFamilyGlobally: premium subscriber's global right to manage their own family circle.
  // This is intentionally decoupled from isOwner of the currently-viewed pet, so that a premium
  // user who is browsing a shared pet (as a caregiver) still sees their own family management UI.
  const canManageFamilyGlobally = isPremium && userHasOwnedPet;

  const userName = user?.fullName?.split(' ')[0] ?? user?.email?.split('@')[0] ?? null;
  const familyName = isOwner
    ? (userName ? `${userName}'s Family` : 'Your Family')
    : (ownerName ? `${ownerName}'s Family` : 'Shared Family');
  const displayMembers = useMemo(() => {
    if (!user || !pet) return [];
    const ownerUser = isOwner
      ? user
      : ({
          _id: pet.ownerUserId || '',
          fullName: ownerName || 'Owner',
          email: '',
          profileImage: undefined,
        } as any);
    return buildFamilyMembersList(ownerUser, members);
  }, [user, pet, members, isOwner, ownerName]);

  const [guestPermissions, setGuestPermissions] = useState<any | null>(null);

  const loadGuestAccess = useCallback(async () => {
    if (!token || !pet?._id || pet._id === 'fallback-pet-id-123' || isOwner || !user) {
      resetGuestScope();
      setGuestMembers([]);
      setGuestPermissions(null);
      return;
    }

    const block = shouldBlockGuestUI();
    if (block) setGuestLoading(true);

    try {
      const perms = await fetchPetPermissions(token, pet._id);
      setGuestPermissions(perms);
      setGuestMembers([
        buildGuestMemberDisplay(
          user,
          perms.allowedModules ?? [],
          perms.accessLevel,
          perms.ownerName || ownerName,
        ),
      ]);
      markGuestLoaded();
    } catch {
      if (block) {
        setGuestMembers([
          buildGuestMemberDisplay(user, [], 'readonly', ownerName),
        ]);
      }
    } finally {
      setGuestLoading(false);
    }
  }, [token, pet?._id, isOwner, user, shouldBlockGuestUI, markGuestLoaded, resetGuestScope, ownerName]);

  useEffect(() => {
    loadGuestAccess();

    // Poll guest access permissions every 5 seconds to keep view in sync
    const intervalId = setInterval(() => {
      void loadGuestAccess();
    }, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [loadGuestAccess]);

  useEffect(() => {
    const loadDefaultInvite = async () => {
      if (!token || !pet?._id || pet._id === 'fallback-pet-id-123' || !isOwner || !isPremium) return;
      try {
        const data = await generatePetInvite(token, {
          petId: pet._id,
          accessLevel: 'edit',
          allowedModules: ['feeding', 'walks', 'medicine', 'grooming', 'vaccination', 'journal', 'expenses'],
        });
        setInvite(data);
      } catch {
        // Silently ignore
      }
    };
    loadDefaultInvite();
  }, [token, pet?._id, isOwner, isPremium]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (token) {
        await refetchPremium();
      }
    } catch {
      // ignore
    }
    await Promise.all([reloadPet(), reloadMembers(true, true), loadGuestAccess()]);
    setRefreshing(false);
  }, [token, reloadPet, reloadMembers, loadGuestAccess, refetchPremium]);

  const handleInvitePress = useCallback(() => {
    setInviteSheetVisible(true);
  }, []);

  const handleShareCode = useCallback(async () => {
    if (!isPremium) {
      dispatch(showUpgradePromptAction({ feature: 'family' }));
      return;
    }
    if (!invite) return;
    const webLink = resolveInviteWebLink(invite);
    const appLink = resolveInviteAppLink(invite);
    try {
      await Share.share({ message: buildInviteShareMessage(invite, webLink, appLink) });
    } catch {
      // User dismissed share sheet.
    }
  }, [isPremium, invite, dispatch]);

  const joinCode = invite ? formatJoinCode(invite.inviteToken) : null;

  return (
    <View style={styles.container}>
      <FamilyHubHeader
        notificationCount={notificationCount}
        onNotificationsPress={onNotificationsPress}
        onJournalPress={canViewJournal ? () => setJournalVisible(true) : undefined}
        showJournal={canViewJournal}
        isPremium={isPremium}
        topInset={insets.top}
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, tabletConstraintStyle, { paddingBottom: tabBarClearance }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={HomeTheme.cardGreen}
          />
        }
      >

        {!petLoading && !pet ? (
          <View style={styles.bannerWrap}>
            <AuthInfoBanner message="Add a pet from the Home tab to set up your Family Hub and invite caregivers." />
          </View>
        ) : null}

        {pet && !isOwner && !canManageFamilyGlobally ? (
          <View style={styles.bannerWrap}>
            <AuthInfoBanner message="Only the pet owner can invite members and manage family access." />
          </View>
        ) : null}

        {pet && !isOwner && canManageFamilyGlobally ? (
          <View style={styles.bannerWrap}>
            <AuthInfoBanner message="You are viewing a shared pet. Switch to your own pet to invite caregivers and manage your family circle." />
          </View>
        ) : null}

        {pet ? (
          <>
            <FamilyOverviewCard
              familyName={familyName}
              memberCount={displayMembers.length}
              petCount={1}
              isPremium={isPremium}
              joinCode={joinCode}
              loadingInvite={false}
              canInvite={canInvite}
              showInviteSection={isOwner}
              onShareCode={handleShareCode}
              onInvitePress={handleInvitePress}
              onUpgradePress={() => dispatch(showUpgradePromptAction({ feature: 'family' }))}
            />

            {/* Compact Care Team bar — opens CareTeamSheet to view & manage all members */}
            <TouchableOpacity
              style={styles.careTeamRow}
              onPress={() => setCareTeamSheetVisible(true)}
              activeOpacity={0.75}
            >
              <View style={styles.avatarStack}>
                {displayMembers.slice(0, 4).map((m, idx) => {
                  const initial = (m.name || 'P').trim().slice(0, 1).toUpperCase();
                  const bg = m.avatarColor && m.avatarColor !== '#FFFFFF' ? m.avatarColor : '#2D9D6E';
                  return (
                    <View
                      key={m.id}
                      style={[
                        styles.miniAvatar,
                        { backgroundColor: bg, marginLeft: idx === 0 ? 0 : -10, zIndex: 10 - idx },
                      ]}
                    >
                      <AppText variant="caption" weight="700" color="#FFFFFF" style={styles.miniAvatarText}>
                        {initial}
                      </AppText>
                    </View>
                  );
                })}
                {displayMembers.length > 4 ? (
                  <View style={[styles.miniAvatar, styles.miniAvatarMore, { marginLeft: -10 }]}>
                    <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.miniAvatarText}>
                      +{displayMembers.length - 4}
                    </AppText>
                  </View>
                ) : null}
              </View>

              <View style={styles.careTeamInfo}>
                <AppText variant="bodySmall" weight="700" color="#2B2A28">
                  Care Team
                </AppText>
                <AppText variant="caption" color="#8A8178" numberOfLines={1}>
                  {displayMembers.length === 1
                    ? `${displayMembers[0].name} · Tap to view`
                    : `${displayMembers.length} members · Tap to manage`}
                </AppText>
              </View>

              <View style={styles.managePill}>
                <AppText variant="caption" weight="600" color="#2D9D6E">
                  Manage
                </AppText>
                <Ionicons name="chevron-forward" size={14} color="#2D9D6E" />
              </View>
            </TouchableOpacity>

            {/* Daily Chores directly on the Family screen */}
            {!isPremium ? (
              <View style={styles.proTeaserWrap}>
                <MascotView mascot="family_chores" size={108} />

                <AppText variant="h3" weight="800" color="#2B2A28" style={styles.proTeaserTitle}>
                  Share the Care with Your Circle
                </AppText>
                <AppText variant="bodySmall" color="#6B6257" style={styles.proTeaserSubtitle}>
                  Your connected care team is saved. Upgrade to Premium to assign chores, swap duties, and track every walk & meal live.
                </AppText>

                {/* Blurred Live Preview of Daily Chores */}
                <TouchableOpacity
                  style={styles.teaserPreviewWrap}
                  onPress={() => router.push('/profile/premium' as any)}
                  activeOpacity={0.85}
                >
                  <View style={styles.teaserPreviewRows} pointerEvents="none">
                    <View style={styles.teaserRow}>
                      <View style={[styles.teaserDot, { backgroundColor: '#FFF3E0' }]}>
                        <Ionicons name="paw-outline" size={14} color="#E65100" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText variant="bodySmall" weight="600" color="#2B2A28">
                          Morning Walk · 08:00 AM
                        </AppText>
                        <AppText variant="caption" color="#2F6B4F">
                          Assigned: Caretaker
                        </AppText>
                      </View>
                      <AppText variant="caption" weight="700" color="#2F6B4F">
                        ✓ Done
                      </AppText>
                    </View>
                    <View style={[styles.teaserRow, { borderBottomWidth: 0 }]}>
                      <View style={[styles.teaserDot, { backgroundColor: '#FFEBEE' }]}>
                        <Ionicons name="restaurant-outline" size={14} color="#D32F2F" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText variant="bodySmall" weight="600" color="#2B2A28">
                          Evening Feeding · 07:00 PM
                        </AppText>
                        <AppText variant="caption" color="#8A8178">
                          Tap to claim or swap
                        </AppText>
                      </View>
                      <AppText variant="caption" weight="600" color="#8A8178">
                        Swap
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.teaserPreviewOverlay}>
                    <View style={styles.teaserLockPill}>
                      <Ionicons name="lock-closed" size={13} color="#2F6B4F" />
                      <AppText variant="caption" weight="700" color="#2F6B4F">
                        Live Daily Chores · Pro Feature
                      </AppText>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* 3 Crisp Flat Value Highlights */}
                <View style={styles.teaserBullets}>
                  {[
                    { icon: 'swap-horizontal-outline' as const, text: 'Assign & swap walks, meals, and meds in one tap' },
                    { icon: 'notifications-outline' as const, text: 'Real-time updates when someone completes a task' },
                    { icon: 'shield-checkmark-outline' as const, text: 'Custom Health, Budget & Journal permissions per member' },
                  ].map((item) => (
                    <View key={item.text} style={styles.teaserBulletRow}>
                      <Ionicons name={item.icon} size={16} color="#2D9D6E" />
                      <AppText variant="caption" weight="500" color="#5F5B54" style={{ flex: 1, lineHeight: 17 }}>
                        {item.text}
                      </AppText>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.teaserCtaBtn}
                  onPress={() => router.push('/profile/premium' as any)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                  <AppText variant="bodySmall" weight="700" color="#FFFFFF">
                    Unlock Family Sharing
                  </AppText>
                </TouchableOpacity>
              </View>
            ) : (
              <FamilyTasksHub
                token={token}
                petId={activePetId ?? pet?._id ?? null}
                currentUserId={user?._id}
                isOwner={isOwner}
                isPremium={isPremium}
                familyName={familyName}
                memberCount={displayMembers.length}
                onUpgradePress={() => router.push('/profile/billing')}
                onInvitePress={handleInvitePress}
              />
            )}
          </>
        ) : null}
      </ScrollView>

      <CareTeamSheet
        visible={careTeamSheetVisible}
        onClose={() => setCareTeamSheetVisible(false)}
        members={displayMembers}
        loading={membersLoading || guestLoading}
        manageableIds={isOwner ? manageableMemberIds : []}
        isPremium={isPremium}
        isOwner={isOwner}
        hostName={ownerName}
        currentUserId={user?._id}
        onMemberSettingsPress={(memberId) => {
          const found = members.find(
            (m) => String(m.userId?._id || (m as any).id || (m as any)._id) === String(memberId)
          );
          if (found) {
            setSelectedMember(found);
            setPermissionsVisible(true);
          }
        }}
      />

      <InviteFamilySheet
        visible={inviteSheetVisible}
        onClose={() => setInviteSheetVisible(false)}
        petId={activePetId}
        token={token}
        isPremium={isPremium}
        onInviteGenerated={(generated) => {
          setInvite(generated);
        }}
        onScanQrPress={() => {
          setInviteSheetVisible(false);
          setQrScannerVisible(true);
        }}
        onUpgradePress={() => dispatch(showUpgradePromptAction({ feature: 'family' }))}
      />

      <MemberPermissionsSheet
        visible={permissionsVisible}
        member={selectedMember}
        petId={activePetId}
        token={token}
        isPremium={isPremium}
        isReadOnly={!isOwner}
        onClose={() => {
          setPermissionsVisible(false);
          setSelectedMember(null);
        }}
        onUpdated={(updatedOrDeletedMember) => {
          if (typeof updatedOrDeletedMember === 'string') {
            setMembers((prev) => prev.filter((m) => (m.userId?._id || (m as any).id) !== updatedOrDeletedMember));
            void reloadMembers(true);
          } else if (updatedOrDeletedMember && typeof updatedOrDeletedMember === 'object') {
            setMembers((prev) =>
              prev.map((m) =>
                m.userId._id === updatedOrDeletedMember.userId._id
                  ? updatedOrDeletedMember
                  : m
              )
            );
            void reloadMembers(true);
          } else {
            void reloadMembers(true);
          }
        }}
      />

      <LogJournalSheet
        visible={journalVisible}
        onClose={() => setJournalVisible(false)}
      />

      <QrScannerModal
        visible={qrScannerVisible}
        onClose={() => setQrScannerVisible(false)}
        onScanSuccess={(scannedToken) => {
          setQrScannerVisible(false);
          setScannedToken(scannedToken);
          setAcceptModalVisible(true);
        }}
      />

      <AcceptInviteModal
        visible={acceptModalVisible}
        inviteToken={scannedToken}
        onClose={() => {
          setAcceptModalVisible(false);
          setScannedToken(null);
        }}
        onSuccess={() => {
          // On success, reload members lists in-place
          if (reloadMembers) void reloadMembers(true);
          if (reloadPet) void reloadPet();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  scrollContent: {
    paddingTop: Spacing.sm,
  },
  bannerWrap: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  skeletonWrap: {
    paddingHorizontal: Spacing.lg,
  },
  joinFamilyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    marginHorizontal: Spacing.lg,
    marginTop: 0,
    marginBottom: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
    gap: Spacing.sm,
  },
  joinIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinTextContainer: {
    flex: 1,
    gap: 2,
  },
  myAccessContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: Spacing.sm,
  },
  myAccessTitle: {
    fontSize: 11,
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
  sectionHeader: {
    paddingHorizontal: Spacing.lg,
    marginTop: 0,
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 22,
  },
  topSegmentContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(45, 157, 110, 0.09)',
    padding: 4,
    gap: 4,
    borderRadius: 14,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  topSegmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    borderRadius: 11,
  },
  topSegmentActive: {
    backgroundColor: '#FFFFFF',
  },
  proSmallBadge: {
    backgroundColor: '#FFFDF0',
    borderWidth: 1,
    borderColor: '#FFE082',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  careTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(43, 42, 40, 0.10)',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#EDF2EA',
  },
  miniAvatarMore: {
    backgroundColor: 'rgba(45, 157, 110, 0.14)',
  },
  miniAvatarText: {
    fontSize: 12,
    lineHeight: 15,
  },
  careTeamInfo: {
    flex: 1,
    gap: 1,
  },
  managePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  proTeaserWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  proTeaserTitle: {
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: -0.2,
  },
  proTeaserSubtitle: {
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 4,
    maxWidth: 320,
  },
  teaserPreviewWrap: {
    width: '100%',
    position: 'relative',
    marginTop: Spacing.md,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D8CDBC',
  },
  teaserPreviewRows: {
    opacity: 0.35,
    paddingHorizontal: 12,
  },
  teaserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  teaserDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teaserPreviewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(237, 242, 234, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teaserLockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 253, 249, 0.92)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D8CDBC',
  },
  teaserBullets: {
    width: '100%',
    gap: 8,
    marginTop: Spacing.md,
    paddingHorizontal: 4,
  },
  teaserBulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  teaserCtaBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2D9D6E',
    paddingVertical: 13,
    borderRadius: 16,
    marginTop: Spacing.lg,
  },
});
