import React from 'react';
import {
  ImageSourcePropType,
  ImageStyle,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { MascotKey, getMascotSource } from '@/constants/mascots';

export type MascotSize = 'compact' | 'standard' | 'large' | number;

interface MascotViewProps {
  mascot: MascotKey | ImageSourcePropType;
  size?: MascotSize;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  /** @deprecated Mascots render flat — kept for API compatibility. */
  showShadow?: boolean;
  /** @deprecated Mascots do not animate — kept for API compatibility. */
  floating?: boolean;
}

const SIZE_PRESETS: Record<'compact' | 'standard' | 'large', number> = {
  compact: 88,
  standard: 120,
  large: 156,
};

export function MascotView({
  mascot,
  size = 'standard',
  onPress,
  style,
  imageStyle,
  accessibilityLabel = 'Pet mascot',
}: MascotViewProps) {
  const dimension = typeof size === 'number' ? size : SIZE_PRESETS[size] ?? SIZE_PRESETS.standard;

  const imageSource: ImageSourcePropType =
    typeof mascot === 'string' ? getMascotSource(mascot as MascotKey) : mascot;

  const content = (
    <Image
      source={imageSource}
      style={[{ width: dimension, height: dimension }, imageStyle]}
      contentFit="contain"
      cachePolicy="memory-disk"
    />
  );

  const containerStyle = [styles.container, { width: dimension, height: dimension }, style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={containerStyle}
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={containerStyle} accessible accessibilityLabel={accessibilityLabel}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});
