import React, { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { usePetHealthCard } from '@/hooks/usePetHealthCard';
import { Radius, Spacing } from '@/constants/theme';
import {
  HealthPassportCard,
  HealthTimelineSection,
  ShowVetModal,
  EditVitalsModal,
  type HealthCategory,
} from '@/components/health-card';
import type { HealthCardPet } from '@/services/pets/healthCardApi';

export default function PetHealthCardScreen() {
  const router = useDebouncedRouter();
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const dispatch = useAppDispatch();
  const { pet: activePet } = useActivePet(token);
  const { isPremium } = usePremiumStatus();

  const handleShowVetPress = useCallback(() => {
    if (!isPremium) {
      dispatch(
        showUpgradePromptAction({
          feature: 'general',
          title: 'Unlock Vet Summary Mode',
          message:
            'Share a complete vet-ready health summary and full medical timeline with PetHorizon Premium.',
        })
      );
      return;
    }
    setShowVetModalVisible(true);
  }, [isPremium, dispatch]);

  const handleUpgradeTimelinePress = useCallback(() => {
    dispatch(
      showUpgradePromptAction({
        feature: 'general',
        title: 'Unlock Full Health Timeline',
        message:
          'Free accounts include your latest 3 health records. Upgrade to PetHorizon Premium for full medical history and Vet Summary Mode.',
      })
    );
  }, [dispatch]);

  const [showVetModalVisible, setShowVetModalVisible] = useState(false);
  const [editVitalsVisible, setEditVitalsVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<HealthCategory>('all');
  const [selectedMonth, setSelectedMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const effectivePetId = activePet?._id ?? user?.activePetId;

  // Always fetch 'all' once so filter tabs switch instantaneously and counts never reset to 0
  const { data: healthData, refetch } = usePetHealthCard(
    token,
    effectivePetId,
    'all'
  );
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const handlePullRefresh = useCallback(async () => {
    setManualRefreshing(true);
    try {
      await refetch();
    } finally {
      setManualRefreshing(false);
    }
  }, [refetch]);

  const fullTimeline = useMemo(() => healthData?.timeline ?? [], [healthData?.timeline]);

  const monthlyTimeline = useMemo(() => {
    const targetYear = selectedMonth.getFullYear();
    const targetMonth = selectedMonth.getMonth();
    return fullTimeline.filter((item) => {
      const d = new Date(item.date);
      if (Number.isNaN(d.getTime())) return false;
      return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });
  }, [fullTimeline, selectedMonth]);

  const stableCategoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: monthlyTimeline.length,
      vaccination: 0,
      medicine: 0,
      grooming: 0,
    };
    for (const item of monthlyTimeline) {
      if (item.category === 'vaccination') counts.vaccination += 1;
      else if (item.category === 'medicine') counts.medicine += 1;
      else if (item.category === 'grooming') counts.grooming += 1;
    }
    return counts;
  }, [monthlyTimeline]);

  // Monthly selection handled via Month/Year dropdown in HealthTimelineSection

  // Robust fallback: if server query hasn't finished or is loading, use activePet immediately so screen is NEVER blank
  const effectivePet: HealthCardPet | null = useMemo(() => {
    if (healthData?.pet) return healthData.pet;
    if (activePet) {
      return {
        id: activePet._id,
        name: activePet.name,
        species: activePet.species || '',
        breed: activePet.breed || '',
        gender: activePet.gender || '',
        age: activePet.age ?? null,
        birthday: activePet.birthday ? String(activePet.birthday) : null,
        weight: activePet.weight ?? null,
        weightUnit: activePet.weightUnit || 'kg',
        color: activePet.color || '',
        medicalNotes: activePet.medicalNotes || '',
        allergies: activePet.allergies || '',
        vetClinic: activePet.vetClinic || '',
        emergencyContact: activePet.emergencyContact || '',
        bloodGroup: activePet.bloodGroup || '',
        image: activePet.image || null,
      };
    }
    return null;
  }, [healthData?.pet, activePet]);

  const effectiveStats = useMemo(() => {
    if (healthData?.summaryStats) return healthData.summaryStats;
    return {
      vaccineStatus: {
        status: 'not_recorded' as const,
        label: 'No Vaccine Record',
      },
      activeMedsCount: 0,
      lastGroomedDate: null,
    };
  }, [healthData?.summaryStats]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  }, [router]);

  // Flat sage-to-background header gradient (melts into #EDF2EA)
  const gradientColors = ['#D9EDE2', '#EDF2EA'] as const;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* TOP HEADER: Flat sage-to-background gradient bar */}
      <View style={styles.headerWrapper}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.headerGradient, { paddingTop: Math.max(insets.top, Spacing.sm) + 2 }]}
        >
          <View style={styles.headerRow}>
            {/* Back Button */}
            <TouchableOpacity
              onPress={handleBack}
              style={styles.backButton}
              hitSlop={12}
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={16} color="#2D9D6E" />
            </TouchableOpacity>

            {/* Center: Title & Subtitle */}
            <View style={styles.headerTitleContainer}>
              <AppText variant="h3" weight="700" color="#212121" numberOfLines={1}>
                {effectivePet?.name ? `${effectivePet.name}'s Health Passport` : 'Pet Health Passport'}
              </AppText>
              <AppText variant="caption" weight="600" color="#616161">
                Clinical Reference & Care Log
              </AppText>
            </View>

            {/* Right Action: Show Vet Mode Button */}
            <TouchableOpacity
              onPress={handleShowVetPress}
              style={styles.rightActionBtn}
              hitSlop={12}
              accessibilityLabel="Show vet summary view"
            >
              <Ionicons name={isPremium ? 'medkit' : 'lock-closed'} size={16} color={isPremium ? '#2D9D6E' : '#8A8178'} />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* MAIN SCREEN BODY */}
      {!effectivePet ? (
        <View style={styles.emptyContainer}>
          <MascotView mascot="directions" size="large" />
          <AppText variant="h3" weight="700" color="#2B2A28" style={{ marginTop: Spacing.sm }}>
            No Pet Registered
          </AppText>
          <AppText variant="caption" color="#64748B" style={styles.emptyText}>
            Register your pet companion to view their digital health passport, vaccines, and medical history.
          </AppText>
          <TouchableOpacity
            style={styles.emptyRegisterBtn}
            onPress={() => router.push('/pet/register')}
            activeOpacity={0.85}
          >
            <AppText variant="bodySmall" weight="800" color="#FFFFFF">
              Register a Pet
            </AppText>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.scroll, styles.scrollContent]}>
          {/* 1. Health Passport Card */}
          <HealthPassportCard
            pet={effectivePet}
            stats={effectiveStats}
            isPremium={isPremium}
            onShowVet={handleShowVetPress}
            onEditVitals={() => setEditVitalsVisible(true)}
          />

          {/* 2. Chronological Medical History Timeline */}
          <HealthTimelineSection
            timeline={monthlyTimeline}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categoryCounts={stableCategoryCounts}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            petName={effectivePet.name}
            isPremium={isPremium}
            onUpgradePress={handleUpgradeTimelinePress}
            scrollable
            contentBottomPadding={Math.max(insets.bottom, Spacing.lg) + 12}
            refreshControl={
              <RefreshControl
                refreshing={manualRefreshing}
                onRefresh={handlePullRefresh}
                tintColor="#2D9D6E"
              />
            }
          />
        </View>
      )}

      {/* FULLSCREEN VET SUMMARY MODAL */}
      {effectivePet && (
        <ShowVetModal
          visible={showVetModalVisible}
          onClose={() => setShowVetModalVisible(false)}
          pet={effectivePet}
          timeline={fullTimeline}
        />
      )}

      {/* EDIT MEDICAL DETAILS MODAL */}
      {effectivePet && (
        <EditVitalsModal
          visible={editVitalsVisible}
          onClose={() => setEditVitalsVisible(false)}
          pet={effectivePet}
          token={token}
          onSuccess={() => void refetch()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  headerWrapper: {
    width: '100%',
    zIndex: 10,
  },
  headerGradient: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 50,
    position: 'relative',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  headerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: 0,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    lineHeight: 18,
  },
  emptyRegisterBtn: {
    marginTop: Spacing.lg,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: Spacing.xl,
    paddingVertical: 12,
    borderRadius: 14,
  },
});
