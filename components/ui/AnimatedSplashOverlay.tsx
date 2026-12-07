import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PROGRESS_BAR_WIDTH = Math.min(SCREEN_WIDTH - 96, 220);

interface AnimatedSplashOverlayProps {
  /** Total time (ms) before the progress bar finishes and reveals the next screen. */
  durationMs?: number;
}

export function AnimatedSplashOverlay({
  durationMs = 3000,
}: AnimatedSplashOverlayProps) {
  const insets = useSafeAreaInsets();
  const [dismissed, setDismissed] = useState(false);

  const overlayOpacity = useSharedValue(1);
  const contentOpacity = useSharedValue(0);
  const contentTranslateY = useSharedValue(12);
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
    // Hand off from the static native splash screen smoothly
    void SplashScreen.hideAsync().catch(() => {});

    contentOpacity.value = withTiming(1, {
      duration: 420,
      easing: Easing.out(Easing.ease),
    });
    contentTranslateY.value = withTiming(0, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
    });

    progress.value = withTiming(
      1,
      {
        duration: durationMs,
        easing: Easing.inOut(Easing.cubic),
      },
      (finished) => {
        if (finished) {
          runOnJS(handleDismiss)();
        }
      },
    );
  }, [contentOpacity, contentTranslateY, durationMs, handleDismiss, progress]);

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
      {/* Soft ambient background accents */}
      <View style={styles.bgGlowTop} pointerEvents="none" />
      <View style={styles.bgGlowBottom} pointerEvents="none" />

      <Animated.View style={[styles.centerContent, contentStyle]}>
        {/* Lottie Pet Animation */}
        <View style={styles.lottieStage}>
          <View style={styles.lottieHalo} pointerEvents="none" />
          <LottieView
            source={require('@/assets/animations/splash_pet.json')}
            autoPlay
            loop
            style={{ width: lottieWidth, height: 220 }}
            resizeMode="contain"
          />
        </View>

        {/* Brand Identity */}
        <View style={styles.brandBlock}>
          <View style={styles.brandBadge}>
            <Ionicons name="paw" size={14} color="#2D9D6E" />
            <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.badgeText}>
              PET CARE COMPANION
            </AppText>
          </View>

          <AppText variant="h1" weight="800" color="#1B5E4A" style={styles.brandTitle}>
            PetHorizon
          </AppText>
          <AppText variant="bodySmall" weight="500" color="#6B6257" style={styles.brandSubtitle}>
            Track meals, health, walks & memories in one place.
          </AppText>
        </View>
      </Animated.View>

      {/* Bottom Progress Bar */}
      <View style={[styles.progressContainer, { bottom: Math.max(insets.bottom + 36, 48) }]}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressFillStyle]} />
        </View>
        <AppText variant="caption" weight="500" color="#8A8178" style={styles.loadingLabel}>
          Preparing your pet dashboard...
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FBF9F4',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  bgGlowTop: {
    position: 'absolute',
    top: -100,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(45, 157, 110, 0.07)',
  },
  bgGlowBottom: {
    position: 'absolute',
    bottom: -110,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(242, 184, 109, 0.10)',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginBottom: 40,
  },
  lottieStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    position: 'relative',
  },
  lottieHalo: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
  },
  brandBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  brandTitle: {
    fontSize: 34,
    letterSpacing: -0.6,
  },
  brandSubtitle: {
    textAlign: 'center',
    fontSize: 14,
  },
  progressContainer: {
    position: 'absolute',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    width: PROGRESS_BAR_WIDTH,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E8E2D6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#2D9D6E',
  },
  loadingLabel: {
    fontSize: 11.5,
  },
});
