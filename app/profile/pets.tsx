import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { type Href } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { CustomButton } from '@/components/ui/AppButton';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import { ProfileScreenHeader } from '@/components/profile/ProfileScreenHeader';
import { ProfileTheme } from '@/components/profile/profileTheme';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/api/errors';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { activatePetSession } from '@/lib/pet/activatePetSession';
import { prefetchAllPetTabData } from '@/lib/query/prefetchQueries';
import { clearActivePetCache } from '@/lib/pet/activePetCache';
import { calculatePetAge } from '@/lib/pet/birthdayUtils';
import { fetchAccessiblePets } from '@/lib/pet/fetchAccessiblePets';
import { clearPetListCache, getPetListCache, setPetListCache } from '@/lib/pet/petListCache';
import { getStoredSharedPetIds } from '@/lib/pet/sharedPetIdsStorage';
import { canAddAnotherPet } from '@/lib/premium/canAddPet';
import { deletePet } from '@/services/pets/petApi';
import type { ApiPet } from '@/types/pet';
import { isPetOwner } from '@/lib/family/formatters';

export function checkIsPetOwner(
  pet: ApiPet,
  userId?: string | null,
  sharedPetIds: string[] = [],
): boolean {
  if (pet?._id && sharedPetIds.includes(pet._id)) {
    return false;
  }
  if ((pet as any)?.isShared === true || (pet as any)?.role === 'member' || (pet as any)?.isMember === true) {
    return false;
  }
  if ((pet as any)?.isOwner === true || (pet as any)?.role === 'owner') {
    return true;
  }

  const rawOwner =
    pet.ownerUserId ??
    (pet as any)?.ownerId ??
    (pet as any)?.owner ??
    (pet as any)?.userId ??
    (pet as any)?.createdBy;

  const rawOwnerId =
    rawOwner && typeof rawOwner === 'object'
      ? rawOwner._id ?? rawOwner.id
      : rawOwner;

  if (rawOwnerId && userId) {
    return String(rawOwnerId) === String(userId);
  }

  return true;
}

interface PetCardItemProps {
  pet: ApiPet;
  index: number;
  isActive: boolean;
  isBusy: boolean;
  isLocked?: boolean;
  currentUserId?: string;
  sharedPetIds?: string[];
  onSelectActive: (pet: ApiPet) => void;
  onUnlockPress?: () => void;
  onEdit: (pet: ApiPet) => void;
  onDelete: (pet: ApiPet) => void;
}

function PetCardItem({
  pet,
  index,
  isActive,
  isBusy,
  isLocked = false,
  currentUserId,
  sharedPetIds = [],
  onSelectActive,
  onUnlockPress,
  onEdit,
  onDelete,
}: PetCardItemProps) {
  const [imageError, setImageError] = useState(false);
  const isOwner = checkIsPetOwner(pet, currentUserId, sharedPetIds);
  const age = calculatePetAge(pet.birthday);

  const rawImg = pet.image || (pet as any).photoUrl || (pet as any).imageUrl || (pet as any).avatar;
  const resolvedUri = resolveMediaUrl(rawImg);
  const showRealImage = Boolean(resolvedUri && !imageError);

  // Staggered Entrance Animation
  const animValue = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: 1,
      duration: 300,
      delay: Math.min(index * 50, 250),
      useNativeDriver: true,
    }).start();
  }, [animValue, index]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.985,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });

  const genderIcon =
    pet.gender?.toLowerCase() === 'female'
      ? 'gender-female'
      : pet.gender?.toLowerCase() === 'male'
      ? 'gender-male'
      : 'gender-male-female';

  return (
    <Animated.View
      style={[
        styles.petCardWrapper,
        {
          opacity: animValue,
          transform: [{ translateY }, { scale: scaleAnim }],
        },
      ]}
    >
      <View style={[styles.petCard, isActive ? styles.petCardActive : styles.petCardInactive]}>
        {/* Top Right Badges: Role (Owner / Member) or Locked */}
        <View style={styles.topRightBadges}>
          {isLocked ? (
            <View style={styles.lockedRoleBadge}>
              <Ionicons name="lock-closed" size={10} color="#6B6257" />
              <AppText variant="caption" weight="600" color="#6B6257" style={styles.roleBadgeText}>
                Pro · Locked
              </AppText>
            </View>
          ) : isOwner ? (
            <View style={styles.ownerRoleBadge}>
              <Ionicons name="shield-checkmark" size={10} color="#8A8178" />
              <AppText variant="caption" weight="500" color="#8A8178" style={styles.roleBadgeText}>
                Owner
              </AppText>
            </View>
          ) : (
            <View style={styles.sharedRoleBadge}>
              <Ionicons name="people" size={10} color="#8A8178" />
              <AppText variant="caption" weight="500" color="#8A8178" style={styles.roleBadgeText}>
                Member
              </AppText>
            </View>
          )}
        </View>

        {/* Card Header & Content */}
        <TouchableOpacity
          style={[styles.cardHeaderArea, isLocked && styles.cardHeaderLocked]}
          onPress={() => (isLocked ? onUnlockPress?.() : onSelectActive(pet))}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={!isLocked && (isActive || isBusy)}
          activeOpacity={0.88}
        >
          {/* Circular Pet Avatar */}
          <View style={styles.avatarContainer}>
            {showRealImage ? (
              <Image
                key={resolvedUri}
                recyclingKey={pet._id}
                source={{ uri: resolvedUri }}
                style={[
                  styles.avatar,
                  { borderColor: isActive ? '#2D9D6E' : 'transparent' },
                ]}
                contentFit="cover"
                cachePolicy="disk"
                transition={150}
                onError={() => setImageError(true)}
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  styles.placeholderAvatar,
                  {
                    backgroundColor: '#2D9D6E',
                    borderColor: isActive ? '#1B5E4A' : 'transparent',
                  },
                ]}
              >
                <AppText variant="h3" weight="700" color="#FFFFFF">
                  {(pet.name || 'P').trim().charAt(0).toUpperCase() || 'P'}
                </AppText>
              </View>
            )}
          </View>

          {/* Pet Details */}
          <View style={styles.petDetailsCol}>
            <View style={styles.nameHeaderRow}>
              <AppText
                variant="h3"
                weight="700"
                color="#2B2A28"
                numberOfLines={1}
                style={styles.petNameText}
              >
                {pet.name}
              </AppText>
            </View>

            <AppText variant="bodySmall" color="#8A8178" numberOfLines={1} style={styles.speciesBreedText}>
              {pet.species ? pet.species.charAt(0).toUpperCase() + pet.species.slice(1).toLowerCase() : 'Pet'}
              {pet.breed ? ` • ${pet.breed}` : ''}
            </AppText>

            {/* Info Text Meta Row */}
            <View style={styles.metaRow}>
              {pet.gender && (
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name={genderIcon as any} size={12} color="#64748B" />
                  <AppText variant="caption" color="#475569" weight="600" style={styles.metaText}>
                    {pet.gender}
                  </AppText>
                </View>
              )}

              {pet.gender && age !== 'Not set' && (
                <AppText variant="caption" color="#CBD5E1">
                  •
                </AppText>
              )}

              {age !== 'Not set' && (
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={11} color="#64748B" />
                  <AppText variant="caption" color="#475569" weight="600" style={styles.metaText}>
                    {age}
                  </AppText>
                </View>
              )}

              {((pet.gender && age === 'Not set') || age !== 'Not set') && pet.weight != null && (
                <AppText variant="caption" color="#CBD5E1">
                  •
                </AppText>
              )}

              {pet.weight != null && (
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="scale-bathroom" size={11} color="#64748B" />
                  <AppText variant="caption" color="#475569" weight="600" style={styles.metaText}>
                    {pet.weight} {pet.weightUnit || 'kg'}
                  </AppText>
                </View>
              )}
            </View>
          </View>

          {isLocked ? (
            <BlurView intensity={24} tint="light" style={styles.lockedBlurOverlay} pointerEvents="none">
              <View style={styles.lockedOverlayTint} />
            </BlurView>
          ) : null}
        </TouchableOpacity>

        {/* Card Footer Actions */}
        <View style={styles.cardFooter}>
          {isLocked ? (
            <TouchableOpacity
              style={styles.unlockFooterBtn}
              onPress={onUnlockPress}
              activeOpacity={0.75}
            >
              <Ionicons name="lock-closed" size={13} color="#2D9D6E" />
              <AppText variant="caption" weight="700" color="#2D9D6E">
                Upgrade to Unlock
              </AppText>
            </TouchableOpacity>
          ) : (
            <>
              {/* Left Action: Set as Active if not active */}
              <View style={styles.footerLeft}>
                {!isActive ? (
                  <TouchableOpacity
                    style={styles.setActiveBtn}
                    onPress={() => onSelectActive(pet)}
                    disabled={isBusy}
                    activeOpacity={0.75}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color="#2D9D6E" />
                    ) : (
                      <>
                        <Ionicons name="swap-horizontal" size={14} color="#2D9D6E" />
                        <AppText variant="caption" weight="600" color="#2D9D6E">
                          Set as Active
                        </AppText>
                      </>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={styles.activeStatusHint}>
                    <Ionicons name="checkmark-circle" size={16} color="#2D9D6E" />
                    <AppText variant="caption" weight="600" color="#2D9D6E">
                      Currently Selected
                    </AppText>
                  </View>
                )}
              </View>

              {/* Right Action: Edit & Delete Buttons */}
              <View style={styles.footerRight}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => onEdit(pet)}
                  hitSlop={6}
                  activeOpacity={0.75}
                >
                  <Ionicons name="create-outline" size={14} color="#8A8178" />
                  <AppText variant="caption" weight="500" color="#8A8178" style={{ marginLeft: 4 }}>
                    Edit
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => onDelete(pet)}
                  hitSlop={6}
                  activeOpacity={0.75}
                >
                  <Ionicons name="trash-outline" size={14} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

export default function ManagePetsScreen() {
  const router = useDebouncedRouter();
  const dispatch = useAppDispatch();
  const { token, user, setSession } = useAuth();
  const { isPremium } = usePremiumStatus();
  const { showSuccessToast, showErrorToast } = useToast();
  const queryClient = useQueryClient();

  const scopeKey = token && user?._id ? `${token}:${user._id}` : token;
  const initialCache = getPetListCache(scopeKey);

  const [pets, setPets] = useState<ApiPet[]>(() => initialCache ?? []);
  const [sharedPetIds, setSharedPetIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(() => !initialCache || initialCache.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [switchingId, setSwitchingId] = useState<string | null>(null);

  // Modals state
  const [deleteTargetPet, setDeleteTargetPet] = useState<ApiPet | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activePetId = user?.activePetId ?? null;

  const loadPets = useCallback(
    async (isSilent = false) => {
      if (!token) return;
      if (!isSilent && pets.length === 0) {
        setLoading(true);
      }
      try {
        const [data, storedShared] = await Promise.all([
          fetchAccessiblePets(token, user?._id),
          getStoredSharedPetIds(user?._id),
        ]);
        setPets(data);
        setSharedPetIds(storedShared);
        if (scopeKey) {
          setPetListCache(scopeKey, data);
        }
      } catch (err) {
        if (!isSilent) {
          showErrorToast(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [token, user?._id, scopeKey, pets.length, showErrorToast],
  );

  useEffect(() => {
    // If cached data exists, fetch quietly in background; otherwise load with spinner
    const hasCache = initialCache && initialCache.length > 0;
    void loadPets(Boolean(hasCache));
  }, [loadPets]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPets(true);
    setRefreshing(false);
  }, [loadPets]);

  const handleAddPet = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ownedCount = pets.filter(
      (p) => !p.ownerUserId || !user?._id || p.ownerUserId === user._id,
    ).length;
    const allowed = canAddAnotherPet(ownedCount, isPremium);
    if (!allowed) {
      dispatch(showUpgradePromptAction({ feature: 'pets' }));
      return;
    }
    router.navigate({ pathname: '/pet/register', params: { mode: 'add' } } as any);
  }, [pets, user?._id, isPremium, router, dispatch]);

  const handleSelectActive = useCallback(
    async (pet: ApiPet) => {
      if (!token || pet._id === activePetId || switchingId) return;
      if (pet.isLockedByPlan) {
        dispatch(showUpgradePromptAction({ feature: 'pets' }));
        return;
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setSwitchingId(pet._id);
      void prefetchAllPetTabData(queryClient, token, pet);
      try {
        await activatePetSession({
          token,
          petId: pet._id,
          user: user ?? null,
          setSession,
          nextPet: pet,
        });
        showSuccessToast(`${pet.name} is now your active pet!`);
      } catch (err) {
        showErrorToast(getErrorMessage(err));
      } finally {
        setSwitchingId(null);
      }
    },
    [token, activePetId, switchingId, user, setSession, showSuccessToast, showErrorToast, queryClient, dispatch],
  );

  const handleEditPet = useCallback(
    (pet: ApiPet) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.navigate({
        pathname: '/pet/register',
        params: { mode: 'edit', petId: pet._id },
      } as any);
    },
    [router],
  );

  const handleDeletePress = useCallback((pet: ApiPet) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDeleteTargetPet(pet);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!token || !deleteTargetPet) return;
    setDeleting(true);
    try {
      await deletePet(token, deleteTargetPet._id);
      showSuccessToast(`${deleteTargetPet.name} was removed.`);

      const remainingPets = pets.filter((p) => p._id !== deleteTargetPet._id);
      setPets(remainingPets);
      if (scopeKey) {
        setPetListCache(scopeKey, remainingPets);
      } else {
        clearPetListCache();
      }

      // If active pet was deleted, switch to the first remaining pet if available
      if (deleteTargetPet._id === activePetId) {
        if (remainingPets.length > 0) {
          const fallback = remainingPets[0];
          await activatePetSession({
            token,
            petId: fallback._id,
            user: user ?? null,
            setSession,
            nextPet: fallback,
          });
        } else {
          clearActivePetCache();
          if (user) {
            await setSession({ token, user: { ...user, activePetId: undefined } });
          }
        }
      }

      void queryClient.invalidateQueries();
      setDeleteTargetPet(null);
    } catch (err) {
      showErrorToast(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }, [token, deleteTargetPet, pets, scopeKey, activePetId, user, setSession, queryClient, showSuccessToast, showErrorToast]);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* Header */}
      <ProfileScreenHeader
        title="Manage Pets"
        onBack={() => router.back()}
        rightLabel="+ Add"
        onRightPress={handleAddPet}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={ProfileTheme.green}
          />
        }
      >
        {/* Section Header */}
        <View style={styles.sectionHeaderRow}>
          <AppText variant="body" weight="700" color="#2B2A28" style={styles.sectionTitle}>
            Your Pets ({pets.length})
          </AppText>
          <AppText variant="caption" color="#8A8178">
            Tap a pet to switch profile
          </AppText>
        </View>

        {/* Pet List */}
        {pets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons name="paw" size={32} color="#2D9D6E" />
            </View>
            <AppText variant="h3" weight="700" color="#2B2A28" style={styles.emptyTitle}>
              No Pets Registered
            </AppText>
            <AppText variant="bodySmall" color="#8A8178" style={styles.emptyText}>
              Add your first pet companion to unlock health records, meal schedules, and smart tracking.
            </AppText>
            <CustomButton
              title="Register Your First Pet"
              onPress={handleAddPet}
              style={styles.emptyBtn}
            />
          </View>
        ) : (
          <View style={styles.petsList}>
            {(() => {
              let ownedSeen = 0;
              return pets.map((pet, index) => {
                const isOwned = checkIsPetOwner(pet, user?._id, sharedPetIds);
                const isExtraOwnedLocked = isOwned && !isPremium && ownedSeen > 0;
                if (isOwned) ownedSeen += 1;
                const isLocked = Boolean(pet.isLockedByPlan) || isExtraOwnedLocked;

                return (
                  <PetCardItem
                    key={pet._id}
                    pet={pet}
                    index={index}
                    isActive={pet._id === activePetId}
                    isBusy={switchingId === pet._id}
                    isLocked={isLocked}
                    currentUserId={user?._id}
                    sharedPetIds={sharedPetIds}
                    onSelectActive={handleSelectActive}
                    onUnlockPress={() => dispatch(showUpgradePromptAction({ feature: 'pets' }))}
                    onEdit={handleEditPet}
                    onDelete={handleDeletePress}
                  />
                );
              });
            })()}
          </View>
        )}
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <AppConfirmModal
        visible={Boolean(deleteTargetPet)}
        title={`Delete ${deleteTargetPet?.name || 'Pet'}?`}
        message={`Are you sure you want to delete ${deleteTargetPet?.name || 'this pet'}? All schedules, expenses, and health logs associated with this pet will be permanently removed.`}
        confirmLabel="Delete Pet"
        cancelLabel="Keep Pet"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetPet(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: ProfileTheme.background,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
    paddingTop: Spacing.sm,
  },
  heroCard: {
    borderRadius: 18,
    padding: Spacing.lg,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: Spacing.lg,
  },
  heroRing1: {
    display: 'none',
  },
  heroRing2: {
    display: 'none',
  },
  heroWatermark: {
    display: 'none',
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 1,
  },
  heroTextContainer: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  heroTag: {
    display: 'none',
  },
  heroTagText: {
    fontSize: 10,
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 20,
    marginBottom: 2,
  },
  heroSubtitle: {
    lineHeight: 16,
  },
  heroAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDF9',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(43, 42, 40, 0.10)',
  },
  sectionTitle: {
    fontSize: 16,
  },
  compactAddPetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  loadingContainer: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    backgroundColor: 'transparent',
    padding: Spacing.xl,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    marginBottom: Spacing.xs,
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  emptyBtn: {
    width: '100%',
    borderRadius: 8,
  },
  petsList: {
    gap: 0,
  },
  petCardWrapper: {
    width: '100%',
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  petCard: {
    backgroundColor: 'transparent',
    paddingVertical: Spacing.sm + 2,
    position: 'relative',
  },
  petCardActive: {
    backgroundColor: 'transparent',
  },
  petCardInactive: {
    backgroundColor: 'transparent',
  },
  topRightBadges: {
    position: 'absolute',
    top: Spacing.sm + 2,
    right: Spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    zIndex: 2,
  },
  ownerRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  sharedRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  roleBadgeText: {
    fontSize: 10,
  },
  cardHeaderArea: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderLocked: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  lockedBlurOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 12,
    overflow: 'hidden',
  },
  lockedOverlayTint: {
    flex: 1,
    backgroundColor: 'rgba(255, 253, 249, 0.35)',
  },
  lockedRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(107, 98, 87, 0.12)',
  },
  unlockFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  avatarContainer: {
    marginRight: Spacing.md,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F1E9DC',
    borderWidth: 2,
  },
  placeholderAvatar: {
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petDetailsCol: {
    flex: 1,
    paddingRight: 74, // room for top right role badge
  },
  nameHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  petNameText: {
    fontSize: 18,
    letterSpacing: -0.2,
  },
  speciesBreedText: {
    marginTop: 2,
    marginBottom: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E1D7C7',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  setActiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 0,
    paddingVertical: 4,
  },
  activeStatusHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  deleteBtn: {
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
});


