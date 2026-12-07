import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { useQueryClient } from '@tanstack/react-query';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { AppText } from '@/components/ui/AppText';
import { useAuth } from '@/hooks/useAuth';
import { useAppSelector } from '@/redux/store';
import { selectActivePet } from '@/redux/reducer';
import { prefetchAllPetTabData } from '@/lib/query/prefetchQueries';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PROGRESS_BAR_WIDTH = Math.min(SCREEN_WIDTH - 96, 220);

const STATUS_MESSAGES = [
  'Waking up your pet companions...',
  'Syncing care schedules & reminders...',
  'Loading health cards & activity logs...',
  'Checking pet wallet & family updates...',
  "Everything is ready — let's go!",
];

interface AnimatedSplashOverlayProps {
  /** Total time (ms) before the progress bar finishes and reveals the next screen. */
  durationMs?: number;
}

export function AnimatedSplashOverlay({
  durationMs = 5500,
}: AnimatedSplashOverlayProps) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const activePet = useAppSelector(selectActivePet);

  const [dismissed, setDismissed] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);

  const overlayOpacity = useSharedValue(1);
  const contentOpacity = useSharedValue(0);
  const contentTranslateY = useSharedValue(10);
  const progress = useSharedValue(0);

  const handleDismiss = React.useCallback(() => {
    overlayOpacity.value = withTiming(
      0,
      { duration: 380, easing: Easing.out(Easing.ease) },
      (finished) => {
        if (finished) {
          runOnJS(setDismissed)(true);
        }
      },
    );
  }, [overlayOpacity]);

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => {});

    contentOpacity.value = withTiming(1, {
      duration: 400,
      easing: Easing.out(Easing.ease),
    });
    contentTranslateY.value = withTiming(0, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });

    progress.value = withTiming(
      1,
      {
        duration: durationMs,
        easing: Easing.linear,
      },
      (finished) => {
        if (finished) {
          runOnJS(handleDismiss)();
        }
      },
    );
  }, [contentOpacity, contentTranslateY, durationMs, handleDismiss, progress]);

  useEffect(() => {
    if (token && activePet?._id) {
      void prefetchAllPetTabData(queryClient, token, activePet);
    }
  }, [token, activePet, queryClient]);

  useEffect(() => {
    const stepMs = Math.max(800, Math.floor(durationMs / STATUS_MESSAGES.length));
    const interval = setInterval(() => {
      setStatusIndex((prev) => (prev < STATUS_MESSAGES.length - 1 ? prev + 1 : prev));
    }, stepMs);

    return () => clearInterval(interval);
  }, [durationMs]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentTranslateY.value }],
  }));

  const progressFillStyle = useAnimatedStyle(() => ({
    width: progress.value * PROGRESS_BAR_WIDTH,
  }));

  if (dismissed) {
    return null;
  }

  const lottieWidth = Math.min(SCREEN_WIDTH * 0.82, 320);

  return (
    <Animated.View style={[styles.container, overlayStyle]}>
      <Animated.View style={[styles.centerContent, contentStyle]}>
        {/* Lottie Pet Animation (clean, no card or halo) */}
        <View style={styles.lottieStage}>
          <LottieView
            source={require('@/assets/animations/splash_pet.json')}
            autoPlay
            loop
            style={{ width: lottieWidth, height: 220 }}
            resizeMode="contain"
          />
        </View>

        {/* Exact PetHorizon Wordmark matching Login screen */}
        <View style={styles.brandBlock}>
          <View style={styles.titleRow}>
            <AppText style={styles.brandPet}>Pet</AppText>
            <AppText style={styles.brandHorizon}>Horizon</AppText>
          </View>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.tagline}>
            Where every paw finds its path.
          </AppText>
        </View>
      </Animated.View>

      {/* Bottom Progress Bar + Rotating Status Lines */}
      <View style={[styles.progressContainer, { bottom: Math.max(insets.bottom + 40, 52) }]}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressFillStyle]} />
        </View>
        <AppText variant="caption" weight="600" color="#6B6257" style={styles.loadingLabel}>
          {STATUS_MESSAGES[statusIndex]}
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#EDF2EA',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginBottom: 48,
  },
  lottieStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandBlock: {
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandPet: {
    fontSize: 32,
    fontWeight: '300',
    color: '#2D9D6E',
    letterSpacing: -0.5,
  },
  brandHorizon: {
    fontSize: 32,
    fontWeight: '800',
    color: '#2B2A28',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13.5,
    marginTop: 6,
    color: '#8A8178',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  progressContainer: {
    position: 'absolute',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  progressTrack: {
    width: PROGRESS_BAR_WIDTH,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#D5E2D4',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#2D9D6E',
  },
  loadingLabel: {
    fontSize: 12.5,
    textAlign: 'center',
  },
});
