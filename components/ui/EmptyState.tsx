import React from 'react';
import { ImageSourcePropType, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';
import { Spacing } from '@/constants/spacing';
import { Radius } from '@/constants/radius';
import { Palette } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { AppText } from './AppText';
import { MascotView, MascotSize } from './MascotView';
import { MascotKey } from '@/constants/mascots';

interface EmptyStateProps {
  /** Optional icon for fallback / legacy support */
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Contextual 3D Pet Mascot key or image source */
  mascot?: MascotKey | ImageSourcePropType;
  /** Size for the 3D pet mascot */
  mascotSize?: MascotSize;
  title: string;
  description: string;
  /** Legacy prop support — use buttonLabel instead */
  actionLabel?: string;
  onActionPress?: () => void;
  buttonLabel?: string;
  onButtonPress?: () => void;
  buttonVariant?: 'primary' | 'secondary' | 'success' | 'danger' | 'outline' | 'ghost';
  /** Compact mode for inline usage */
  compact?: boolean;
}

export function EmptyState({
  icon = 'calendar-check-outline',
  mascot,
  mascotSize,
  title,
  description,
  actionLabel,
  onActionPress,
  buttonLabel,
  onButtonPress,
  buttonVariant = 'success',
  compact = false,
}: EmptyStateProps) {
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';

  const resolvedLabel = buttonLabel ?? actionLabel;
  const resolvedPress = onButtonPress ?? onActionPress;

  const VARIANT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
    primary: { bg: Palette.primary.base, text: '#FFFFFF', border: Palette.primary.base },
    success: { bg: isPremium ? '#184F2E' : Palette.success, text: '#FFFFFF', border: isPremium ? '#184F2E' : Palette.success },
    secondary: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
    danger: { bg: Palette.error, text: '#FFFFFF', border: Palette.error },
    outline: { bg: 'transparent', text: Palette.primary.base, border: Palette.primary.base },
    ghost: { bg: 'transparent', text: '#64748B', border: 'transparent' },
  };

  const variantStyle = VARIANT_COLORS[buttonVariant] ?? VARIANT_COLORS.success;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {/* 3D Mascot Character or Legacy Icon */}
      {mascot ? (
        <View style={styles.mascotContainer}>
          <MascotView
            mascot={mascot}
            size={mascotSize ?? (compact ? 'compact' : 'standard')}
            floating
            showShadow
          />
        </View>
      ) : (
        <LinearGradient colors={['#E8F5ED', '#F0FAF4']} style={styles.iconCircle}>
          <MaterialCommunityIcons name={icon} size={32} color="#1E5838" />
        </LinearGradient>
      )}

      <AppText variant="h3" weight="800" color={Colors.text} style={styles.title}>
        {title}
      </AppText>
      <AppText variant="bodySmall" color={Colors.textMuted} align="center" style={styles.description}>
        {description}
      </AppText>

      {resolvedLabel && resolvedPress ? (
        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor: variantStyle.bg,
              borderColor: variantStyle.border,
              borderWidth: variantStyle.bg === 'transparent' ? 1.5 : 0,
            },
          ]}
          onPress={resolvedPress}
          activeOpacity={0.85}
        >
          <AppText
            variant="bodySmall"
            weight="700"
            color={variantStyle.text}
            style={styles.buttonText}
          >
            {resolvedLabel}
          </AppText>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: 'transparent',
  },
  containerCompact: {
    padding: Spacing.md,
  },
  mascotContainer: {
    marginBottom: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Platform.select({
      ios: {
        shadowColor: '#1E5838',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  title: {
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  description: {
    maxWidth: 290,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  button: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md - 2,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 150,
  },
  buttonText: {
    letterSpacing: 0.3,
  },
});
