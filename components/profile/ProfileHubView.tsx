import React, { useCallback, useState, useRef } from 'react';
import {
  Alert,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
  Animated,
  Platform,
} from 'react-native';
import { type Href } from 'expo-router';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/ui/AppText';
import { useAuth } from '@/hooks/useAuth';
import { Radius, Spacing } from '@/constants/theme';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { getErrorMessage } from '@/lib/api/errors';
import { fetchUserProfile, deleteAccount } from '@/services/users/userApi';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import type { PremiumStatusResponse } from '@/types/premium';
import { PremiumUpgradeBanner } from './PremiumUpgradeBanner';
import { PremiumActiveCard } from './PremiumActiveCard';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import { ProfileMenuRow, ProfileMenuSection } from './ProfileMenuRow';
import { useTabBarLayout } from '@/hooks/useTabBarLayout';
import { useTabHeaderActions } from '@/hooks/useTabHeaderActions';
import { HeaderActionButtons } from '@/components/ui/HeaderActionButtons';
import { SkeletonProfileHub } from '@/components/ui/skeletons';
import { ProfileTheme } from './profileTheme';
import { useFocusReload, useStaleLoadScope } from '@/hooks/useStaleLoadScope';
import { useToast } from '@/hooks/useToast';
import { TermsAndConditionsSheet } from './TermsAndConditionsSheet';
import { PrivacyPolicySheet } from './PrivacyPolicySheet';
import { HelpSupportSheet } from './HelpSupportSheet';
import { FeedbackSheet } from './FeedbackSheet';
import { LocalizationSheet } from './LocalizationSheet';
import { NotificationSettingsSheet } from './NotificationSettingsSheet';
import { calculatePetAge, formatDate } from '@/lib/pet/birthdayUtils';
import { fetchAccessiblePets } from '@/lib/pet/fetchAccessiblePets';

export function ProfileHubView() {
  const router = useDebouncedRouter();
  const insets = useSafeAreaInsets();
  
  // Custom Header Heights
  const MIN_HEADER_HEIGHT = 64 + insets.top;
  const MAX_HEADER_HEIGHT = 220 + insets.top;
  const SCROLL_DISTANCE = MAX_HEADER_HEIGHT - MIN_HEADER_HEIGHT;

  const { clearance: tabBarClearance } = useTabBarLayout();
  const { notificationCount, onNotificationsPress } = useTabHeaderActions();
  const { token, user, logout, setSession } = useAuth();
  const { showToast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [petsCount, setPetsCount] = useState<number | null>(null);
  const { premiumStatus, isPremium, refetch: refetchPremium } = usePremiumStatus();
  
  const [termsVisible, setTermsVisible] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [localizationVisible, setLocalizationVisible] = useState(false);
  const [notificationSettingsVisible, setNotificationSettingsVisible] = useState(false);
  const [logoutConfirmVisible, setLogoutConfirmVisible] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const resolvedProfileAvatar = user?.profileImage ? resolveMediaUrl(user.profileImage) : null;

  React.useEffect(() => {
    setAvatarFailed(false);
  }, [user?.profileImage]);

  const hasActivePremium =
    Boolean(isPremium) &&
    (!premiumStatus?.expiresAt || new Date(premiumStatus.expiresAt).getTime() > Date.now());

  const { shouldBlockUI, markLoaded, reset } = useStaleLoadScope(user?._id ?? null);

  const scrollY = useRef(new Animated.Value(0)).current;

  const reload = useCallback(async () => {
    if (!token || !user?._id) {
      reset();
      return;
    }

    const block = shouldBlockUI();
    if (block) setLoading(true);

    try {
      const [profile, , accessiblePets] = await Promise.all([
        fetchUserProfile(token, user._id),
        refetchPremium(),
        fetchAccessiblePets(token, user._id).catch(() => null),
      ]);
      if (accessiblePets) {
        setPetsCount(accessiblePets.length);
      }
      // Preserve activePetId — the /users/:id endpoint doesn't return it,
      // so naively overwriting the session would clear it and trigger
      // the ContextGuard reconciliation screen on every profile visit.
      await setSession({ token, user: { ...profile, activePetId: user.activePetId } });
      markLoaded();
    } catch (error) {
      if (block) {
        showToast(getErrorMessage(error), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [token, user?._id, user?.activePetId, setSession, shouldBlockUI, markLoaded, reset, refetchPremium, showToast]);

  useFocusReload(reload, Boolean(token && user?._id));

  React.useEffect(() => {
    if (token && user?._id) {
      void reload();
    }
  }, [token, user?._id, reload]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const handleLogout = useCallback(() => {
    setLogoutConfirmVisible(true);
  }, []);

  const handleDeletePress = useCallback(() => {
    setDeleteConfirmVisible(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!token || !user?._id) return;
    setDeleting(true);
    try {
      await deleteAccount(token, user._id);
      setDeleteConfirmVisible(false);
      await logout();
      router.replace('/auth/login');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setDeleting(false);
    }
  }, [token, user?._id, logout, router, showToast]);

  const displayName = user?.fullName?.trim() || user?.email?.split('@')[0] || 'User';
  const userInitial = (displayName || 'P').trim().charAt(0).toUpperCase() || 'P';

  // Flat sage-to-background header gradient (melts into #EDF2EA).
  const gradientColors = ['#D9EDE2', '#EDF2EA'] as const;

  // Animation Mappings
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE],
    outputRange: [0, -SCROLL_DISTANCE],
    extrapolate: 'clamp',
  });

  const largeDetailsOpacity = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE * 0.5],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const largeDetailsScale = scrollY.interpolate({
    inputRange: [-100, 0, SCROLL_DISTANCE * 0.5],
    outputRange: [1.1, 1, 0.9],
    extrapolate: 'clamp',
  });

  const miniProfileOpacity = scrollY.interpolate({
    inputRange: [SCROLL_DISTANCE * 0.6, SCROLL_DISTANCE],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const largeTitleOpacity = scrollY.interpolate({
    inputRange: [0, SCROLL_DISTANCE * 0.4],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      {/* Sticky Collapsible Animated Header Container */}
      <Animated.View
        style={[
          styles.headerWrapper,
          {
            height: MAX_HEADER_HEIGHT,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <View style={styles.curveClipper}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.headerGradient, { height: MAX_HEADER_HEIGHT, paddingTop: insets.top }]}
          >

            {/* Large Profile Content (Avatar, Name, Email) */}
            <Animated.View
              style={[
                styles.largeProfileContent,
                {
                  opacity: largeDetailsOpacity,
                  transform: [{ scale: largeDetailsScale }],
                },
              ]}
            >
              <View style={styles.avatarOuterRing}>
                {resolvedProfileAvatar && !avatarFailed ? (
                  <Image
                    source={{ uri: resolvedProfileAvatar }}
                    style={styles.largeAvatar}
                    contentFit="cover"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <View style={[styles.largeAvatar, styles.avatarFallbackLarge]}>
                    <AppText variant="h1" weight="700" color="#FFFFFF" style={styles.avatarInitialLarge}>
                      {userInitial}
                    </AppText>
                  </View>
                )}
              </View>
              
              <View style={styles.nameRow}>
                <AppText variant="h2" weight="700" color="#212121" style={styles.largeName}>
                  {displayName}
                </AppText>
              </View>

              <AppText variant="bodySmall" color="#616161">
                {user?.email ?? ''}
              </AppText>
            </Animated.View>

            {/* Bottom Bar: remains pinned at the bottom when translated up */}
            <View style={styles.bottomBar}>
              {/* Expanded State title */}
              <Animated.View style={[styles.expandedTitleContainer, { opacity: largeTitleOpacity }]}>
                <AppText variant="h3" weight="700" color="#212121" style={styles.pageTitle}>
                  My Profile
                </AppText>
              </Animated.View>

              {/* Collapsed State mini-profile */}
              <Animated.View
                style={[
                  styles.miniProfile,
                  {
                    opacity: miniProfileOpacity,
                    transform: [
                      {
                        translateY: scrollY.interpolate({
                          inputRange: [SCROLL_DISTANCE * 0.6, SCROLL_DISTANCE],
                          outputRange: [10, 0],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              >
                {resolvedProfileAvatar && !avatarFailed ? (
                  <Image
                    source={{ uri: resolvedProfileAvatar }}
                    style={styles.miniAvatar}
                    contentFit="cover"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <View style={[styles.miniAvatar, styles.avatarFallbackMini]}>
                    <AppText variant="caption" weight="700" color="#FFFFFF">
                      {userInitial}
                    </AppText>
                  </View>
                )}
                <AppText variant="body" weight="700" color="#212121" numberOfLines={1} style={styles.miniName}>
                  {displayName}
                </AppText>
              </Animated.View>
            </View>
          </LinearGradient>
        </View>
      </Animated.View>

      {/* Static Top Right Actions Overlay */}
      <View style={[styles.staticActions, { top: insets.top + 10, right: Math.max(insets.right, Spacing.lg) }]}>
        <HeaderActionButtons
          notificationCount={notificationCount}
          onNotificationsPress={onNotificationsPress}
          showJournal={false}
          plain
          dark={false}
        />
      </View>

      <Animated.ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: MAX_HEADER_HEIGHT + 14,
            paddingBottom: tabBarClearance,
          },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={reload}
            tintColor="#2D9D6E"
            progressViewOffset={MAX_HEADER_HEIGHT}
          />
        }
      >
        {/* Subscription Section (only shown when subscription is active) */}
        {hasActivePremium ? (
          <PremiumActiveCard
            planName={premiumStatus?.plan ?? undefined}
            expiresAt={premiumStatus?.expiresAt ?? undefined}
            autoRenew={premiumStatus?.autoRenew}
          />
        ) : null}

        <ProfileMenuSection title="Account & security">
          <ProfileMenuRow
            icon="person-outline"
            title="Profile Information"
            subtitle="Name, email, password, and photo"
            onPress={() => router.navigate('/profile/edit' as Href)}
          />
          <ProfileMenuRow
            icon="paw-outline"
            title="Manage Pets"
            subtitle={
              petsCount !== null
                ? `${petsCount} ${petsCount === 1 ? 'pet' : 'pets'} registered • Switch, edit & add`
                : 'Switch, edit, and add companion profiles'
            }
            onPress={() => router.navigate('/profile/pets' as Href)}
          />
          <ProfileMenuRow
            icon="globe-outline"
            title="Localization Settings"
            subtitle="Timezone, currency & regional settings"
            onPress={() => setLocalizationVisible(true)}
          />
          <ProfileMenuRow
            icon="notifications-outline"
            title="Notifications & Reminders"
            subtitle="Push alerts, reminders & family updates"
            onPress={() => router.navigate('/profile/notifications' as Href)}
          />
          <ProfileMenuRow
            icon="card-outline"
            title="Billing & Subscription"
            subtitle="Invoices, payment method, cancel"
            onPress={() => router.navigate('/profile/billing' as Href)}
          />
        </ProfileMenuSection>

        <ProfileMenuSection title="Legal & support">
          <ProfileMenuRow
            icon="document-text-outline"
            title="Terms & Conditions"
            subtitle="Read our usage agreement"
            onPress={() => setTermsVisible(true)}
          />
          <ProfileMenuRow
            icon="shield-checkmark-outline"
            title="Privacy Policy"
            subtitle="How we protect your data"
            onPress={() => setPrivacyVisible(true)}
          />
          <ProfileMenuRow
            icon="help-circle-outline"
            title="Help & Support"
            subtitle="FAQs and contact info"
            onPress={() => setHelpVisible(true)}
          />
          <ProfileMenuRow
            icon="log-out-outline"
            title="Sign Out"
            subtitle="Log out of your active session"
            onPress={handleLogout}
            iconColor="#FBBC05"
            iconBg="rgba(251, 188, 5, 0.08)"
          />
        </ProfileMenuSection>
      </Animated.ScrollView>

      {/* Legal & Support sheets */}
      <TermsAndConditionsSheet visible={termsVisible} onClose={() => setTermsVisible(false)} />
      <PrivacyPolicySheet visible={privacyVisible} onClose={() => setPrivacyVisible(false)} />
      <HelpSupportSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
      <FeedbackSheet visible={feedbackVisible} onClose={() => setFeedbackVisible(false)} token={token} />
      <LocalizationSheet visible={localizationVisible} onClose={() => setLocalizationVisible(false)} />
      <NotificationSettingsSheet visible={notificationSettingsVisible} onClose={() => setNotificationSettingsVisible(false)} />

      {/* Confirmation Modals */}
      <AppConfirmModal
        visible={logoutConfirmVisible}
        title="Log out"
        message="Are you sure you want to log out of your account?"
        confirmLabel="Log out"
        cancelLabel="Cancel"
        variant="warning"
        mascot="modal_signout"
        onConfirm={async () => {
          setLogoutConfirmVisible(false);
          await logout();
          router.replace('/auth/login');
        }}
        onCancel={() => setLogoutConfirmVisible(false)}
      />

      <AppConfirmModal
        visible={deleteConfirmVisible}
        title="Delete Account"
        message="Are you sure you want to permanently delete your account? This action cannot be undone and all your pet profiles, schedules, and data will be lost forever."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteConfirmVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ProfileTheme.background,
  },
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  curveClipper: {
    flex: 1,
    overflow: 'hidden',
  },
  headerGradient: {
    justifyContent: 'space-between',
    paddingBottom: 0,
  },
  largeProfileContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingTop: 10,
    zIndex: 2,
  },
  bgRing1: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    top: -60,
    right: -60,
  },
  bgRing2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    bottom: -40,
    left: -30,
  },
  bgRing3: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    top: 40,
    left: 80,
  },
  avatarOuterRing: {
    padding: 2,
    borderRadius: Radius.full,
    marginBottom: Spacing.sm,
  },
  largeAvatar: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
  },
  avatarFallbackLarge: {
    backgroundColor: '#2D9D6E',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialLarge: {
    fontSize: 26,
    lineHeight: 32,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  largeName: {
    fontSize: 20,
    lineHeight: 26,
    color: '#212121',
  },
  bottomBar: {
    height: 64,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    position: 'relative',
    zIndex: 3,
  },
  staticActions: {
    position: 'absolute',
    right: Spacing.lg,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 12,
  },
  expandedTitleContainer: {
    position: 'absolute',
    left: Spacing.lg,
    bottom: 20,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
  },
  miniProfile: {
    position: 'absolute',
    left: Spacing.lg,
    right: 80,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 110, 0.22)',
  },
  avatarFallbackMini: {
    backgroundColor: '#2D9D6E',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniName: {
    color: '#212121',
    fontSize: 16,
  },
  miniCrown: {
    marginLeft: -2,
  },
  bottomDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    width: '100%',
  },
  scroll: {},
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 24,
    marginTop: 8,
    paddingVertical: 14,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 24,
    marginTop: 8,
    marginBottom: 24,
    paddingVertical: 14,
  },
});
