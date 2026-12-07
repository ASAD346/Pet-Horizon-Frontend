import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';

interface FamilyProLiveShowcaseProps {
  onPress: () => void;
}

export function FamilyProLiveShowcase({ onPress }: FamilyProLiveShowcaseProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.wrap}
    >
      <View style={styles.stage}>
        <View style={styles.halo} pointerEvents="none" />
        <LottieView
          source={require('@/assets/animations/family_care.json')}
          autoPlay
          loop
          style={styles.lottie}
          resizeMode="contain"
        />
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
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E1D7C7',
    marginTop: 4,
  },
  stage: {
    width: 190,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  halo: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
  },
  lottie: {
    width: 176,
    height: 140,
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
