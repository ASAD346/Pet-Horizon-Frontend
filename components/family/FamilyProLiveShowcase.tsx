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
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';

interface FamilyProLiveShowcaseProps {
  onPress: () => void;
}

export function FamilyProLiveShowcase({ onPress }: FamilyProLiveShowcaseProps) {
  const pupY = useSharedValue(0);
  const pupTilt = useSharedValue(-2);
  const catY = useSharedValue(0);
  const catTilt = useSharedValue(2);
  const bunnyY = useSharedValue(0);
  const ballX = useSharedValue(-26);
  const ballY = useSharedValue(0);
  const ballRotate = useSharedValue(0);
  const heart1Y = useSharedValue(0);
  const heart1Opacity = useSharedValue(0);
  const heart2Y = useSharedValue(0);
  const heart2Opacity = useSharedValue(0);

  useEffect(() => {
    pupY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 480, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 480, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: 350 }),
      ),
      -1,
      false,
    );

    pupTilt.value = withRepeat(
      withSequence(
        withTiming(4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(-4, { duration: 600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    catY.value = withDelay(
      320,
      withRepeat(
        withSequence(
          withTiming(-9, { duration: 460, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 460, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 380 }),
        ),
        -1,
        false,
      ),
    );

    catTilt.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 650, easing: Easing.inOut(Easing.ease) }),
        withTiming(4, { duration: 650, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );

    bunnyY.value = withDelay(
      150,
      withRepeat(
        withSequence(
          withTiming(-11, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.bounce }),
          withTiming(0, { duration: 600 }),
        ),
        -1,
        false,
      ),
    );

    ballX.value = withRepeat(
      withSequence(
        withTiming(26, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(-26, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );

    ballY.value = withRepeat(
      withSequence(
        withTiming(-24, { duration: 500, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 500, easing: Easing.in(Easing.quad) }),
        withTiming(-20, { duration: 500, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 500, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      false,
    );

    ballRotate.value = withRepeat(
      withTiming(360, { duration: 2000, easing: Easing.linear }),
      -1,
      false,
    );

    heart1Y.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(-18, { duration: 1400, easing: Easing.out(Easing.ease) }),
      ),
      -1,
      false,
    );
    heart1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: 300 }),
        withTiming(0.9, { duration: 600 }),
        withTiming(0, { duration: 500 }),
      ),
      -1,
      false,
    );

    heart2Y.value = withDelay(
      650,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(-16, { duration: 1500, easing: Easing.out(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
    heart2Opacity.value = withDelay(
      650,
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 300 }),
          withTiming(0.85, { duration: 700 }),
          withTiming(0, { duration: 500 }),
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
    heart1Opacity,
    heart1Y,
    heart2Opacity,
    heart2Y,
    pupTilt,
    pupY,
  ]);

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

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.wrap}>
      <View style={styles.stage}>
        <Svg width={300} height={124} viewBox="0 0 300 124" style={styles.backdropSvg}>
          <Ellipse cx={150} cy={108} rx={128} ry={12} fill="#DCEFE3" />
        </Svg>

        {/* Floating Hearts */}
        <Animated.View style={[styles.heart1, heart1Style]}>
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Path
              d="M12 21s-7-4.4-9.2-8.4C1.2 9.6 2.8 5.8 6.4 5.2c2-.3 4 .6 5.6 2.3 1.6-1.7 3.6-2.6 5.6-2.3 3.6.6 5.2 4.4 3.6 7.4C19 16.6 12 21 12 21z"
              fill="#EF6F6C"
            />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.heart2, heart2Style]}>
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path
              d="M12 21s-7-4.4-9.2-8.4C1.2 9.6 2.8 5.8 6.4 5.2c2-.3 4 .6 5.6 2.3 1.6-1.7 3.6-2.6 5.6-2.3 3.6.6 5.2 4.4 3.6 7.4C19 16.6 12 21 12 21z"
              fill="#F59E0B"
            />
          </Svg>
        </Animated.View>

        {/* Center Pet: Bunny */}
        <Animated.View style={[styles.bunnyWrap, bunnyStyle]}>
          <Svg width={56} height={68} viewBox="0 0 64 76">
            <Ellipse cx={23} cy={17} rx={5.5} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} transform="rotate(-10 23 17)" />
            <Ellipse cx={41} cy={17} rx={5.5} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} transform="rotate(10 41 17)" />
            <Ellipse cx={23} cy={18} rx={2.5} ry={9} fill="#F9B4C0" transform="rotate(-10 23 18)" />
            <Ellipse cx={41} cy={18} rx={2.5} ry={9} fill="#F9B4C0" transform="rotate(10 41 18)" />
            <Ellipse cx={32} cy={55} rx={15} ry={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} />
            <Circle cx={32} cy={36} r={14} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.5} />
            <Circle cx={27} cy={34} r={2.5} fill="#2B2A28" />
            <Circle cx={37} cy={34} r={2.5} fill="#2B2A28" />
            <Ellipse cx={32} cy={38} rx={2.2} ry={1.6} fill="#F48FB1" />
            <Ellipse cx={24} cy={68} rx={5} ry={3.4} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.4} />
            <Ellipse cx={40} cy={68} rx={5} ry={3.4} fill="#FFFDF9" stroke="#E2D5C3" strokeWidth={1.4} />
          </Svg>
        </Animated.View>

        {/* Left Pet: Puppy */}
        <Animated.View style={[styles.pupWrap, pupStyle]}>
          <Svg width={74} height={74} viewBox="0 0 80 80">
            <Path d="M16 54 Q6 44 12 36" stroke="#D99B52" strokeWidth={6} strokeLinecap="round" fill="none" />
            <Ellipse cx={38} cy={56} rx={19} ry={16} fill="#F2B86D" />
            <Ellipse cx={38} cy={58} rx={11} ry={10} fill="#FDE6C4" />
            <Rect x={26} y={44} width={24} height={5} rx={2.5} fill="#2D9D6E" />
            <Ellipse cx={18} cy={32} rx={7} ry={13} fill="#C97E34" transform="rotate(-14 18 32)" />
            <Ellipse cx={58} cy={32} rx={7} ry={13} fill="#C97E34" transform="rotate(14 58 32)" />
            <Circle cx={38} cy={30} r={18} fill="#F2B86D" />
            <Circle cx={31} cy={27} r={3} fill="#2B2A28" />
            <Circle cx={45} cy={27} r={3} fill="#2B2A28" />
            <Ellipse cx={38} cy={34} rx={7} ry={5} fill="#FDE6C4" />
            <Ellipse cx={38} cy={32} rx={3.5} ry={2.4} fill="#3F2E21" />
            <Path d="M35 36 Q38 39 41 36" stroke="#3F2E21" strokeWidth={1.8} strokeLinecap="round" fill="none" />
            <Ellipse cx={29} cy={70} rx={5.5} ry={4} fill="#FDE6C4" />
            <Ellipse cx={47} cy={70} rx={5.5} ry={4} fill="#FDE6C4" />
          </Svg>
        </Animated.View>

        {/* Right Pet: Kitten */}
        <Animated.View style={[styles.catWrap, catStyle]}>
          <Svg width={70} height={72} viewBox="0 0 82 78">
            <Path d="M62 58 Q72 48 67 38" stroke="#E5843A" strokeWidth={5.5} strokeLinecap="round" fill="none" />
            <Ellipse cx={41} cy={55} rx={17} ry={15} fill="#FCA96D" stroke="#D97B3E" strokeWidth={1.5} />
            <Rect x={32} y={42} width={20} height={4.5} rx={2.2} fill="#3B82F6" />
            <Path d="M26 24 L23 8 L36 17 Z" fill="#FCA96D" stroke="#D97B3E" strokeWidth={1.5} strokeLinejoin="round" />
            <Path d="M56 24 L59 8 L46 17 Z" fill="#FCA96D" stroke="#D97B3E" strokeWidth={1.5} strokeLinejoin="round" />
            <Circle cx={41} cy={29} r={16} fill="#FCA96D" stroke="#D97B3E" strokeWidth={1.5} />
            <Circle cx={35} cy={27} r={2.3} fill="#2B2A28" />
            <Circle cx={47} cy={27} r={2.3} fill="#2B2A28" />
            <Path d="M39 31 L43 31 L41 33.5 Z" fill="#F26B6B" />
            <Path d="M38 35 Q41 38 44 35" stroke="#6B3E20" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <Ellipse cx={34} cy={69} rx={5} ry={3.2} fill="#FFF3E0" stroke="#D97B3E" strokeWidth={1.2} />
            <Ellipse cx={50} cy={69} rx={5} ry={3.2} fill="#FFF3E0" stroke="#D97B3E" strokeWidth={1.2} />
          </Svg>
        </Animated.View>

        {/* Bouncing Toy Ball */}
        <Animated.View style={[styles.ballWrap, ballStyle]}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Circle cx={12} cy={12} r={10.5} fill="#F26B6B" stroke="#C94A4A" strokeWidth={1.5} />
            <Path d="M5 7 Q12 12 19 7" stroke="#FFFDF9" strokeWidth={2} fill="none" strokeLinecap="round" />
            <Path d="M5 17 Q12 12 19 17" stroke="#FFFDF9" strokeWidth={2} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>

      <View style={styles.textBlock}>
        <View style={styles.pill}>
          <Ionicons name="people" size={12} color="#2D9D6E" />
          <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.pillText}>
            Care Circle
          </AppText>
        </View>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.title}>
          Care for your pets together
        </AppText>
        <AppText variant="caption" weight="500" color="#5B7A65" style={styles.caption}>
          Tap to invite family, assign chores & sync live →
        </AppText>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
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
  textBlock: {
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  pillText: {
    fontSize: 10.5,
  },
  title: {
    fontSize: 14,
  },
  caption: {
    fontSize: 11.5,
    textAlign: 'center',
  },
});
