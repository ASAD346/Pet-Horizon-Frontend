import { useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing } from '@/constants/theme';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isSmallPhone: boolean;
  isCompactHeight: boolean;
  isTablet: boolean;
  horizontalGutter: number;
  paddingLeft: number;
  paddingRight: number;
  tabletConstraintStyle: ViewStyle | undefined;
}

/**
 * Provides consistent horizontal gutters, safe-area inset handling,
 * compact-height detection, and tablet max-width constraints across screens.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallPhone = width < 375;
  const isCompactHeight = height < 720;
  const isTablet = width >= 768;

  const horizontalGutter = isSmallPhone ? Spacing.md : Spacing.lg;
  const paddingLeft = Math.max(insets.left, horizontalGutter);
  const paddingRight = Math.max(insets.right, horizontalGutter);

  const tabletConstraintStyle: ViewStyle | undefined = isTablet
    ? { maxWidth: 620, width: '100%', alignSelf: 'center' }
    : undefined;

  return {
    width,
    height,
    isSmallPhone,
    isCompactHeight,
    isTablet,
    horizontalGutter,
    paddingLeft,
    paddingRight,
    tabletConstraintStyle,
  };
}
