import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface AnimatedSplashOverlayProps {
  /** Keep pinned on screen with a Continue button for visual review; set false for 3s auto-dismiss. */
  pinForPreview?: boolean;
  durationMs?: number;
}

export function AnimatedSplashOverlay({
  pinForPreview = false,
  durationMs = 3000,
}: AnimatedSplashOverlayProps) {
  const [dismissed, setDismissed] = useState(false);

  // Container fade-out
  const overlayOpacity = useSharedValue(1);
  const contentScale = useSharedValue(0.94);

  // Puppy bounce & tilt
  const pupY = useSharedValue(0);
  const pupTilt = useSharedValue(-3);

  // Kitten bounce & tilt
  const catY = useSharedValue(0);
  const catTilt = useSharedValue(3);

  // Bunny hop
  const bunnyY = useSharedValue(0);

  // Toy ball arc between puppy and kitten
  const ballX = useSharedValue(-34);
  const ballY = useSharedValue(0);
  const ballRotate = useSharedValue(0);

  // Floating hearts & sparkles
  const heart1Y = useSharedValue(0);
  const heart1Opacity = useSharedValue(0);
  const heart2Y = useSharedValue(0);
  const heart2Opacity = useSharedValue(0);
  const sparkleScale = useSharedValue(0.8);

  // Loading paw dots
  const dot1Opacity = useSharedValue(0.3);
  const dot2Opacity = useSharedValue(0.3);
  const dot3Opacity = useSharedValue(0.3);

  const handleDismiss = React.useCallback(() => {
    overlayOpacity.value = withTiming(
      0,
      { duration: 350, easing: Easing.out(Easing.ease) },
      (finished) => {
        if (finished) {
          runOnJS(setDismissed)(true);
        }
      },
    );
  }, [overlayOpacity]);

  useEffect(() => {
    // Hand off from native static splash screen seamlessly
    void SplashScreen.hideAsync().catch(() => {});

    contentScale.value = withTiming(1, {
      duration: 450,
      easing: Easing.out(Easing.back(1.2)),
    });

    pupY.value = withRepeat(
      withSequence(
        withTiming(-11, { duration: 460, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 460, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: 300 }),
      ),
      -1,
      false,
    );

    pupTilt.value = withRepeat(
      withSequence(
        withTiming(4.5, { duration: 580, easing: Easing.inOut(Easing.ease) }),
        withTiming(-4.5, { duration: 580, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    catY.value = withDelay(
      280,
      withRepeat(
        withSequence(
          withTiming(-12, { duration: 440, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 440, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 340 }),
        ),
        -1,
        false,
      ),
    );

    catTilt.value = withRepeat(
      withSequence(
        withTiming(-4.5, { duration: 620, easing: Easing.inOut(Easing.ease) }),
        withTiming(4.5, { duration: 620, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    bunnyY.value = withDelay(
      140,
      withRepeat(
        withSequence(
          withTiming(-14, { duration: 400, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.bounce }),
          withTiming(0, { duration: 520 }),
        ),
        -1,
        false,
      ),
    );

    ballX.value = withRepeat(
      withSequence(
        withTiming(34, { duration: 1050, easing: Easing.inOut(Easing.ease) }),
        withTiming(-34, { duration: 1050, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );

    ballY.value = withRepeat(
      withSequence(
        withTiming(-32, { duration: 525, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 525, easing: Easing.in(Easing.quad) }),
        withTiming(-28, { duration: 525, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 525, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      false,
    );

    ballRotate.value = withRepeat(
      withTiming(360, { duration: 2100, easing: Easing.linear }),
      -1,
      false,
    );

    heart1Y.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(-24, { duration: 1500, easing: Easing.out(Easing.ease) }),
      ),
      -1,
      false,
    );
    heart1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 350 }),
        withTiming(0.95, { duration: 650 }),
        withTiming(0, { duration: 500 }),
      ),
      -1,
      false,
    );

    heart2Y.value = withDelay(
      700,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(-22, { duration: 1600, easing: Easing.out(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    heart2Opacity.value = withDelay(
      700,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 350 }),
          withTiming(0.9, { duration: 750 }),
          withTiming(0, { duration: 500 }),
        ),
        -1,
        false,
      ),
    );

    sparkleScale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.82, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    dot1Opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 350 }),
        withTiming(0.3, { duration: 700 }),
      ),
      -1,
      false,
    );
    dot2Opacity.value = withDelay(
      220,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 350 }),
          withTiming(0.3, { duration: 700 }),
        ),
        -1,
        false,
      ),
    );
    dot3Opacity.value = withDelay(
      440,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 350 }),
          withTiming(0.3, { duration: 700 }),
        ),
        -1,
        false,
      ),
    );
  }, [
    ballRotate,
    ballX,
    ballY,
    bunnyY,
    catTilt,
    catY,
    contentScale,
    dot1Opacity,
    dot2Opacity,
    dot3Opacity,
    heart1Opacity,
    heart1Y,
    heart2Opacity,
    heart2Y,
    pupTilt,
    pupY,
    sparkleScale,
  ]);

  useEffect(() => {
    if (pinForPreview) return undefined;
    const timer = setTimeout(() => {
      handleDismiss();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [pinForPreview, durationMs, handleDismiss]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: contentScale.value }],
  }));

  const pupStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pupY.value }, { rotate: `${pupTilt.value}deg` }],
  }));

  const catStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: catY.value }, { rotate: `${catTilt.value}deg` }],
  }));

  const bunnyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bunnyY.value }],
  }));

  const ballStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: ballX.value },
      { translateY: ballY.value },
      { rotate: `${ballRotate.value}deg` },
    ],
  }));

  const heart1Style = useAnimatedStyle(() => ({
    opacity: heart1Opacity.value,
    transform: [{ translateY: heart1Y.value }],
  }));

  const heart2Style = useAnimatedStyle(() => ({
    opacity: heart2Opacity.value,
    transform: [{ translateY: heart2Y.value }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkleScale.value }],
  }));

  const dot1Style = useAnimatedStyle(() => ({ opacity: dot1Opacity.value }));
  const dot2Style = useAnimatedStyle(() => ({ opacity: dot2Opacity.value }));
  const dot3Style = useAnimatedStyle(() => ({ opacity: dot3Opacity.value }));

  if (dismissed) {
    return null;
  }

  const stageWidth = Math.min(SCREEN_WIDTH - 40, 320);

  return (
    <Animated.View style={[styles.container, overlayStyle]}>
      {/* Soft decorative background blobs */}
      <View style={styles.bgCircleTop} pointerEvents="none" />
      <View style={styles.bgCircleBottom} pointerEvents="none" />

      <Animated.View style={[styles.centerContent, contentStyle]}>
        {/* Cartoon Pet Play Stage */}
        <View style={[styles.stage, { width: stageWidth }]}>
          {/* Grassy meadow hill */}
          <View style={styles.meadowArc} />

          {/* Floating Hearts & Sparkles */}
          <Animated.View style={[styles.heartLeft, heart1Style]}>
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                d="M12 21s-7-4.4-9.2-8.4C1.2 9.6 2.8 5.8 6.4 5.2c2-.3 4 .6 5.6 2.3 1.6-1.7 3.6-2.6 5.6-2.3 3.6.6 5.2 4.4 3.6 7.4C19 16.6 12 21 12 21z"
                fill="#EF6F6C"
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.heartRight, heart2Style]}>
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                d="M12 21s-7-4.4-9.2-8.4C1.2 9.6 2.8 5.8 6.4 5.2c2-.3 4 .6 5.6 2.3 1.6-1.7 3.6-2.6 5.6-2.3 3.6.6 5.2 4.4 3.6 7.4C19 16.6 12 21 12 21z"
                fill="#F59E0B"
              />
            </Svg>
          </Animated.View>

          <Animated.View style={[styles.sparkleTop, sparkleStyle]}>
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z"
                fill="#FBBF24"
              />
            </Svg>
          </Animated.View>

          {/* Left Pet: Golden Cartoon Puppy */}
          <Animated.View style={[styles.pupWrap, pupStyle]}>
            <Svg width={86} height={86} viewBox="0 0 80 80">
              {/* Wagging tail */}
              <Path d="M16 54 Q6 44 12 36" stroke="#D99B52" strokeWidth={6} strokeLinecap="round" fill="none" />
              {/* Body */}
              <Ellipse cx={38} cy={56} rx={19} ry={16} fill="#F2B86D" />
              <Ellipse cx={38} cy={58} rx={11} ry={10} fill="#FDE6C4" />
              {/* Collar */}
              <Rect x={26} y={44} width={24} height={5} rx={2.5} fill="#2D9D6E" />
              <Circle cx={38} cy={50} r={2.5} fill="#F59E0B" />
              {/* Floppy ears */}
              <Ellipse cx={18} cy={32} rx={7} ry={13} fill="#C97E34" transform="rotate(-14 18 32)" />
              <Ellipse cx={58} cy={32} rx={7} ry={13} fill="#C97E34" transform="rotate(14 58 32)" />
              {/* Head */}
              <Circle cx={38} cy={30} r={18} fill="#F2B86D" />
              {/* Cheeks */}
              <Circle cx={26} cy={34} r={3.5} fill="#F5989D" opacity={0.65} />
              <Circle cx={50} cy={34} r={3.5} fill="#F5989D" opacity={0.65} />
              {/* Eyes */}
              <Circle cx={31} cy={27} r={3.2} fill="#2B2A28" />
              <Circle cx={45} cy={27} r={3.2} fill="#2B2A28" />
              <Circle cx={32} cy={26} r={1.1} fill="#FFFFFF" />
              <Circle cx={46} cy={26} r={1.1} fill="#FFFFFF" />
              {/* Snout & smile */}
              <Ellipse cx={38} cy={34} rx={7} ry={5} fill="#FDE6C4" />
              <Ellipse cx={38} cy={32} rx={3.5} ry={2.4} fill="#3F2E21" />
              <Path d="M35 36 Q38 39 41 36" stroke="#3F2E21" strokeWidth={1.8} strokeLinecap="round" fill="none" />
              {/* Paws */}
              <Ellipse cx={29} cy={70} rx={5.5} ry={4} fill="#FDE6C4" />
              <Ellipse cx={47} cy={70} rx={5.5} ry={4} fill="#FDE6C4" />
            </Svg>
          </Animated.View>

          {/* Center Pet: Cream Bunny */}
          <Animated.View style={[styles.bunnyWrap, bunnyStyle]}>
            <Svg width={68} height={82} viewBox="0 0 64 76">
              {/* Ears */}
              <Ellipse cx={23} cy={17} rx={5.5} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} transform="rotate(-10 23 17)" />
              <Ellipse cx={41} cy={17} rx={5.5} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} transform="rotate(10 41 17)" />
              <Ellipse cx={23} cy={18} rx={2.5} ry={9} fill="#F9B4C0" transform="rotate(-10 23 18)" />
              <Ellipse cx={41} cy={18} rx={2.5} ry={9} fill="#F9B4C0" transform="rotate(10 41 18)" />
              {/* Body */}
              <Ellipse cx={32} cy={55} rx={15} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} />
              {/* Head */}
              <Circle cx={32} cy={36} r={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} />
              {/* Eyes */}
              <Circle cx={27} cy={34} r={2.6} fill="#2B2A28" />
              <Circle cx={37} cy={34} r={2.6} fill="#2B2A28" />
              <Circle cx={27.8} cy={33.2} r={0.9} fill="#FFFFFF" />
              <Circle cx={37.8} cy={33.2} r={0.9} fill="#FFFFFF" />
              {/* Nose & blush */}
              <Ellipse cx={32} cy={38} rx={2.2} ry={1.6} fill="#F48FB1" />
              <Circle cx={23} cy={38} r={2.6} fill="#F9B4C0" opacity={0.65} />
              <Circle cx={41} cy={38} r={2.6} fill="#F9B4C0" opacity={0.65} />
              {/* Feet */}
              <Ellipse cx={24} cy={68} rx={5} ry={3.4} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.4} />
              <Ellipse cx={40} cy={68} rx={5} ry={3.4} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.4} />
            </Svg>
          </Animated.View>

          {/* Right Pet: Orange Tabby Kitten */}
          <Animated.View style={[styles.catWrap, catStyle]}>
            <Svg width={82} height={84} viewBox="0 0 76 78">
              {/* Curled tail */}
              <Path d="M58 58 Q68 48 63 38" stroke="#E5843A" strokeWidth={5.5} strokeLinecap="round" fill="none" />
              {/* Body */}
              <Ellipse cx={38} cy={55} rx={17} ry={15} fill="#F59E56" />
              <Ellipse cx={38} cy={57} rx={10} ry={9} fill="#FFF3E0" />
              {/* Pointed Ears */}
              <Path d="M21 26 L18 10 L32 19 Z" fill="#F59E56" />
              <Path d="M55 26 L58 10 L44 19 Z" fill="#F59E56" />
              <Path d="M22 23 L20 14 L29 19 Z" fill="#F9B4C0" />
              <Path d="M54 23 L56 14 L47 19 Z" fill="#F9B4C0" />
              {/* Head */}
              <Circle cx={38} cy={31} r={17} fill="#F59E56" />
              {/* Forehead stripes */}
              <Path d="M38 15 L38 20 M33 16 L34 20 M43 16 L42 20" stroke="#D96B27" strokeWidth={2} strokeLinecap="round" />
              {/* Eyes */}
              <Circle cx={31} cy={30} r={3.1} fill="#2B2A28" />
              <Circle cx={45} cy={30} r={3.1} fill="#2B2A28" />
              <Circle cx={32} cy={29} r={1.1} fill="#FFFFFF" />
              <Circle cx={46} cy={29} r={1.1} fill="#FFFFFF" />
              {/* Nose & whiskers */}
              <Path d="M36 35 L40 35 L38 37.5 Z" fill="#F48FB1" />
              <Path d="M18 33 L26 34 M18 37 L26 36 M58 33 L50 34 M58 37 L50 36" stroke="#C96426" strokeWidth={1.2} strokeLinecap="round" />
              {/* Paws */}
              <Ellipse cx={30} cy={68} rx={5} ry={3.8} fill="#FFF3E0" />
              <Ellipse cx={46} cy={68} rx={5} ry={3.8} fill="#FFF3E0" />
            </Svg>
          </Animated.View>

          {/* Bouncing Toy Ball */}
          <Animated.View style={[styles.ballWrap, ballStyle]}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Circle cx={12} cy={12} r={10} fill="#2D9D6E" />
              <Path d="M12 2 A10 10 0 0 1 22 12 L12 12 Z" fill="#F59E0B" />
              <Path d="M2 12 A10 10 0 0 1 12 22 L12 12 Z" fill="#EF6F6C" />
              <Circle cx={12} cy={12} r={10} stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
            </Svg>
          </Animated.View>
        </View>

        {/* Brand Wordmark & Tagline */}
        <View style={styles.brandBlock}>
          <AppText variant="h1" weight="800" color="#1B5E4A" style={styles.brandTitle}>
            PetHorizon
          </AppText>
          <AppText variant="bodySmall" weight="500" color="#6B6257" style={styles.brandSubtitle}>
            Every paw, every moment, cared for.
          </AppText>

          {!pinForPreview ? (
            <View style={styles.dotsRow}>
              <Animated.View style={[styles.dot, dot1Style]} />
              <Animated.View style={[styles.dot, dot2Style]} />
              <Animated.View style={[styles.dot, dot3Style]} />
            </View>
          ) : null}
        </View>
      </Animated.View>

      {pinForPreview ? (
        <View style={styles.previewFooter}>
          <TouchableOpacity
            style={styles.continueBtn}
            onPress={handleDismiss}
            activeOpacity={0.85}
          >
            <AppText variant="bodySmall" weight="700" color="#FFFFFF">
              Continue to App
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F7F3EB',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    elevation: 99999,
  },
  bgCircleTop: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
  },
  bgCircleBottom: {
    position: 'absolute',
    bottom: -90,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(242, 184, 109, 0.12)',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  stage: {
    height: 170,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    marginBottom: 24,
  },
  meadowArc: {
    position: 'absolute',
    bottom: 6,
    left: 12,
    right: 12,
    height: 26,
    borderRadius: 18,
    backgroundColor: '#DCEFE3',
  },
  pupWrap: {
    position: 'absolute',
    left: 20,
    bottom: 12,
  },
  bunnyWrap: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
  },
  catWrap: {
    position: 'absolute',
    right: 20,
    bottom: 12,
  },
  ballWrap: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
  },
  heartLeft: {
    position: 'absolute',
    left: 58,
    top: 28,
  },
  heartRight: {
    position: 'absolute',
    right: 54,
    top: 24,
  },
  sparkleTop: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 32,
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2D9D6E',
  },
  previewFooter: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
  },
  continueBtn: {
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
});
