import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';

interface FamilyProLiveShowcaseProps {
  onPress: () => void;
}

export function FamilyProLiveShowcase({ onPress }: FamilyProLiveShowcaseProps) {
  // Puppy bounce & tail wag
  const pupY = useSharedValue(0);
  const pupTilt = useSharedValue(-2);
  // Kitten bounce & tilt
  const catY = useSharedValue(0);
  const catTilt = useSharedValue(2);
  // Bunny hop
  const bunnyY = useSharedValue(0);
  // Toy ball arc between puppy and kitten
  const ballX = useSharedValue(-26);
  const ballY = useSharedValue(0);
  const ballRotate = useSharedValue(0);
  // Floating hearts
  const heart1Y = useSharedValue(0);
  const heart1Opacity = useSharedValue(0);
  const heart2Y = useSharedValue(0);
  const heart2Opacity = useSharedValue(0);

  useEffect(() => {
    pupY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 480, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 480, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: 350 })
      ),
      -1,
      false
    );

    pupTilt.value = withRepeat(
      withSequence(
        withTiming(4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(-4, { duration: 600, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    catY.value = withDelay(
      320,
      withRepeat(
        withSequence(
          withTiming(-9, { duration: 460, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 460, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 380 })
        ),
        -1,
        false
      )
    );

    catTilt.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 650, easing: Easing.inOut(Easing.ease) }),
        withTiming(4, { duration: 650, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    bunnyY.value = withDelay(
      150,
      withRepeat(
        withSequence(
          withTiming(-11, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.bounce }),
          withTiming(0, { duration: 600 })
        ),
        -1,
        false
      )
    );

    ballX.value = withRepeat(
      withSequence(
        withTiming(26, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(-26, { duration: 1100, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    ballY.value = withRepeat(
      withSequence(
        withTiming(-24, { duration: 550, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 550, easing: Easing.in(Easing.quad) })
      ),
      -1,
      false
    );

    ballRotate.value = withRepeat(
      withTiming(360, { duration: 2200, easing: Easing.linear }),
      -1,
      false
    );

    heart1Y.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(-24, { duration: 1800, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
    heart1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 350 }),
        withTiming(0.95, { duration: 850 }),
        withTiming(0, { duration: 600 })
      ),
      -1,
      false
    );

    heart2Y.value = withDelay(
      900,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(-22, { duration: 1800, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      )
    );
    heart2Opacity.value = withDelay(
      900,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 350 }),
          withTiming(0.9, { duration: 850 }),
          withTiming(0, { duration: 600 })
        ),
        -1,
        false
      )
    );
  }, [pupY, pupTilt, catY, catTilt, bunnyY, ballX, ballY, ballRotate, heart1Y, heart1Opacity, heart2Y, heart2Opacity]);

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
    transform: [{ translateY: heart1Y.value }],
    opacity: heart1Opacity.value,
  }));

  const heart2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: heart2Y.value }],
    opacity: heart2Opacity.value,
  }));

  return (
    <TouchableOpacity style={styles.wrap} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.stage}>
        {/* Soft warm sun & clouds */}
        <Svg width={300} height={124} viewBox="0 0 300 124" style={styles.backdropSvg}>
          <Circle cx="246" cy="24" r="14" fill="#FDE68A" opacity="0.85" />
          <Circle cx="246" cy="24" r="20" fill="#FEF3C7" opacity="0.45" />
          <Ellipse cx="58" cy="26" rx="18" ry="8" fill="#FFFFFF" opacity="0.7" />
          <Ellipse cx="72" cy="23" rx="12" ry="7" fill="#FFFFFF" opacity="0.7" />
          <Ellipse cx="150" cy="112" rx="138" ry="12" fill="#D5E5D0" />
          <Ellipse cx="150" cy="109" rx="112" ry="8" fill="#C6DEC0" />
        </Svg>

        {/* Floating Hearts */}
        <Animated.View style={[styles.heart1, heart1Style]}>
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="#F26B6B"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.heart2, heart2Style]}>
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="#2D9D6E"
            />
          </Svg>
        </Animated.View>

        {/* Center-back Cartoon Bunny */}
        <Animated.View style={[styles.bunnyWrap, bunnyStyle]}>
          <Svg width={56} height={68} viewBox="0 0 64 78">
            {/* Ears */}
            <Ellipse cx="23" cy="18" rx="6" ry="15" transform="rotate(-8 23 18)" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.5" />
            <Ellipse cx="23" cy="19" rx="3" ry="10" transform="rotate(-8 23 19)" fill="#F9B8C4" />
            <Ellipse cx="41" cy="18" rx="6" ry="15" transform="rotate(8 41 18)" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.5" />
            <Ellipse cx="41" cy="19" rx="3" ry="10" transform="rotate(8 41 19)" fill="#F9B8C4" />
            {/* Body */}
            <Ellipse cx="32" cy="58" rx="15" ry="14" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.5" />
            {/* Head */}
            <Circle cx="32" cy="39" r="15" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.5" />
            {/* Cheeks */}
            <Circle cx="23" cy="42" r="3" fill="#F9B8C4" opacity="0.65" />
            <Circle cx="41" cy="42" r="3" fill="#F9B8C4" opacity="0.65" />
            {/* Eyes */}
            <Circle cx="26.5" cy="37" r="2.2" fill="#2B2A28" />
            <Circle cx="37.5" cy="37" r="2.2" fill="#2B2A28" />
            <Circle cx="27.2" cy="36.3" r="0.7" fill="#FFFFFF" />
            <Circle cx="38.2" cy="36.3" r="0.7" fill="#FFFFFF" />
            {/* Nose & Smile */}
            <Ellipse cx="32" cy="41" rx="2.4" ry="1.8" fill="#F28B9F" />
            <Path d="M29 44 Q32 47 35 44" stroke="#6B5B4E" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            {/* Paws */}
            <Ellipse cx="25" cy="68" rx="4.5" ry="3" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.2" />
            <Ellipse cx="39" cy="68" rx="4.5" ry="3" fill="#FFF6EA" stroke="#E0CBB5" strokeWidth="1.2" />
          </Svg>
        </Animated.View>

        {/* Left Cartoon Puppy */}
        <Animated.View style={[styles.pupWrap, pupStyle]}>
          <Svg width={78} height={78} viewBox="0 0 84 84">
            {/* Wagging Tail */}
            <Path d="M18 58 Q6 48 12 38" stroke="#D99B52" strokeWidth="6" fill="none" strokeLinecap="round" />
            {/* Body */}
            <Ellipse cx="38" cy="58" rx="19" ry="16" fill="#F4B86B" stroke="#C98A3E" strokeWidth="1.5" />
            {/* Collar */}
            <Rect x="27" y="43" width="22" height="5" rx="2.5" fill="#2D9D6E" />
            <Circle cx="38" cy="49" r="2.5" fill="#FBBF24" />
            {/* Floppy Ears */}
            <Ellipse cx="22" cy="31" rx="7" ry="13" transform="rotate(18 22 31)" fill="#C98A3E" />
            <Ellipse cx="56" cy="31" rx="7" ry="13" transform="rotate(-18 56 31)" fill="#C98A3E" />
            {/* Head */}
            <Circle cx="39" cy="30" r="17" fill="#F4B86B" stroke="#C98A3E" strokeWidth="1.5" />
            {/* Snout */}
            <Ellipse cx="39" cy="35" rx="8" ry="6" fill="#FFF3E0" />
            {/* Eyes */}
            <Circle cx="33" cy="27" r="2.4" fill="#2B2A28" />
            <Circle cx="45" cy="27" r="2.4" fill="#2B2A28" />
            <Circle cx="33.8" cy="26.2" r="0.8" fill="#FFFFFF" />
            <Circle cx="45.8" cy="26.2" r="0.8" fill="#FFFFFF" />
            {/* Nose & Happy Tongue */}
            <Ellipse cx="39" cy="33" rx="3.2" ry="2.2" fill="#2B2A28" />
            <Path d="M36 37 Q39 42 42 37" fill="#F26B6B" />
            {/* Paws */}
            <Ellipse cx="29" cy="72" rx="5.5" ry="3.5" fill="#FFF3E0" stroke="#C98A3E" strokeWidth="1.2" />
            <Ellipse cx="48" cy="72" rx="5.5" ry="3.5" fill="#FFF3E0" stroke="#C98A3E" strokeWidth="1.2" />
          </Svg>
        </Animated.View>

        {/* Right Cartoon Kitten */}
        <Animated.View style={[styles.catWrap, catStyle]}>
          <Svg width={74} height={74} viewBox="0 0 80 80">
            {/* Curved Tail */}
            <Path d="M58 58 Q72 48 66 36" stroke="#E07A3F" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            {/* Body */}
            <Ellipse cx="42" cy="56" rx="17" ry="15" fill="#FCA96D" stroke="#D97B3E" strokeWidth="1.5" />
            {/* Collar */}
            <Rect x="32" y="42" width="20" height="4.5" rx="2.2" fill="#3B82F6" />
            {/* Pointy Ears */}
            <Path d="M26 24 L23 8 L36 17 Z" fill="#FCA96D" stroke="#D97B3E" strokeWidth="1.5" strokeLinejoin="round" />
            <Path d="M26.5 20 L25 12 L33 17 Z" fill="#F9B8C4" />
            <Path d="M56 24 L59 8 L46 17 Z" fill="#FCA96D" stroke="#D97B3E" strokeWidth="1.5" strokeLinejoin="round" />
            <Path d="M55.5 20 L57 12 L49 17 Z" fill="#F9B8C4" />
            {/* Head */}
            <Circle cx="41" cy="29" r="16" fill="#FCA96D" stroke="#D97B3E" strokeWidth="1.5" />
            {/* Whiskers */}
            <Path d="M21 29 L29 30 M21 33 L29 33 M61 29 L53 30 M61 33 L53 33" stroke="#8C532B" strokeWidth="1.2" strokeLinecap="round" />
            {/* Happy Eyes */}
            <Circle cx="35" cy="27" r="2.3" fill="#2B2A28" />
            <Circle cx="47" cy="27" r="2.3" fill="#2B2A28" />
            <Circle cx="35.7" cy="26.2" r="0.8" fill="#FFFFFF" />
            <Circle cx="47.7" cy="26.2" r="0.8" fill="#FFFFFF" />
            {/* Nose & Smile */}
            <Path d="M39 31 L43 31 L41 33.5 Z" fill="#F26B6B" />
            <Path d="M38 35 Q41 38 44 35" stroke="#6B3E20" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            {/* Paws */}
            <Ellipse cx="34" cy="69" rx="5" ry="3.2" fill="#FFF3E0" stroke="#D97B3E" strokeWidth="1.2" />
            <Ellipse cx="50" cy="69" rx="5" ry="3.2" fill="#FFF3E0" stroke="#D97B3E" strokeWidth="1.2" />
          </Svg>
        </Animated.View>

        {/* Bouncing Toy Ball */}
        <Animated.View style={[styles.ballWrap, ballStyle]}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="10.5" fill="#F26B6B" stroke="#C94A4A" strokeWidth="1.5" />
            <Path d="M5 7 Q12 12 19 7" stroke="#FFFDF9" strokeWidth="2" fill="none" strokeLinecap="round" />
            <Path d="M5 17 Q12 12 19 17" stroke="#FFFDF9" strokeWidth="2" fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>

      <AppText variant="caption" weight="600" color="#5B7A65" style={styles.caption}>
        Tap to see how your family cares together →
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E1D7C7',
    marginTop: 4,
  },
  stage: {
    width: 300,
    height: 124,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  backdropSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bunnyWrap: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
  },
  pupWrap: {
    position: 'absolute',
    left: 26,
    bottom: 8,
  },
  catWrap: {
    position: 'absolute',
    right: 26,
    bottom: 9,
  },
  ballWrap: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
  },
  heart1: {
    position: 'absolute',
    left: 88,
    top: 22,
  },
  heart2: {
    position: 'absolute',
    right: 88,
    top: 26,
  },
  caption: {
    marginTop: 2,
    fontSize: 11.5,
  },
});
