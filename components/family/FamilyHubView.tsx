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
import { useToast } from '@/hooks/useToast';
import { FamilyHubHeader } from './FamilyHubHeader';
import { FamilyOverviewCard } from '@/components/family/FamilyOverviewCard';
import { InviteFamilySheet } from '@/components/family/InviteFamilySheet';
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
    if (!isPremium) {
      dispatch(showUpgradePromptAction({ feature: 'family' }));
      return;
    }
    setInviteSheetVisible(true);
  }, [isPremium, dispatch]);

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
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarClearance }]}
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

            {!isPremium && (isOwner || userHasOwnedPet) ? (
              <View style={styles.bannerWrap}>
                <AuthInfoBanner message="Upgrade to Premium to generate invite links and add family members to care for your pet." />
              </View>
            ) : null}

            <MembersListSection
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

            {/* Daily Chores when a team exists (2+ members), or Family Sharing highlights when solo */}
            {displayMembers.length > 1 ? (
              <FamilyTasksHub
                token={token}
                petId={activePetId ?? pet?._id ?? null}
                currentUserId={user?._id}
                isOwner={isOwner}
                isPremium={isPremium}
                familyName={familyName}
                onUpgradePress={() => router.push('/profile/billing')}
              />
            ) : (
              <View style={styles.featuresSection}>
                <View style={styles.featuresHeaderRow}>
                  <AppText variant="body" weight="700" color="#2B2A28" style={styles.featuresTitle}>
                    Family Sharing
                  </AppText>
                  <View style={styles.premiumPill}>
                    <View style={styles.activeDot} />
                    <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.premiumPillText}>
                      {isPremium ? 'Active' : 'Pro'}
                    </AppText>
                  </View>
                </View>

                <View style={styles.featureRow}>
                  <View style={styles.featureIconCircle}>
                    <Ionicons name="checkmark-done-outline" size={18} color="#2D9D6E" />
                  </View>
                  <View style={styles.featureTextWrap}>
                    <AppText variant="bodySmall" weight="700" color="#2B2A28">
                      Delegate Daily Chores
                    </AppText>
                    <AppText variant="caption" color="#8A8178" style={styles.featureDesc}>
                      {`Assign walks, feedings, and meds for ${pet?.name || 'your pet'} to family or sitters.`}
                    </AppText>
                  </View>
                </View>

                <View style={styles.featureRow}>
                  <View style={styles.featureIconCircle}>
                    <Ionicons name="sync-outline" size={18} color="#2D9D6E" />
                  </View>
                  <View style={styles.featureTextWrap}>
                    <AppText variant="bodySmall" weight="700" color="#2B2A28">
                      Live Care Sync
                    </AppText>
                    <AppText variant="caption" color="#8A8178" style={styles.featureDesc}>
                      Everyone sees completed routines, notes, and schedules in real time.
                    </AppText>
                  </View>
                </View>

                <View style={[styles.featureRow, styles.featureRowLast]}>
                  <View style={styles.featureIconCircle}>
                    <Ionicons name="shield-checkmark-outline" size={18} color="#2D9D6E" />
                  </View>
                  <View style={styles.featureTextWrap}>
                    <AppText variant="bodySmall" weight="700" color="#2B2A28">
                      Custom Access & QR Invites
                    </AppText>
                    <AppText variant="caption" color="#8A8178" style={styles.featureDesc}>
                      Control what each member can view or edit, and invite in seconds.
                    </AppText>
                  </View>
                </View>

                {isOwner ? (
                  <TouchableOpacity
                    style={styles.scanJoinRow}
                    onPress={() => setQrScannerVisible(true)}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="scan-outline" size={17} color="#2D9D6E" />
                    <AppText variant="bodySmall" weight="600" color="#2D9D6E" style={styles.scanJoinText}>
                      Have an invite? Scan QR to join a family
                    </AppText>
                    <Ionicons name="chevron-forward" size={16} color="#B9AFA2" />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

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
  featuresSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  featuresHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  featuresTitle: {
    fontSize: 16,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2D9D6E',
  },
  premiumPillText: {
    fontSize: 11,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(43, 42, 40, 0.10)',
  },
  featureRowLast: {
    borderBottomWidth: 0,
  },
  featureIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextWrap: {
    flex: 1,
    gap: 2,
  },
  featureDesc: {
    lineHeight: 17,
  },
  scanJoinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(43, 42, 40, 0.10)',
  },
  scanJoinText: {
    flex: 1,
  },
});
