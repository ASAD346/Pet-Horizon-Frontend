import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDebouncedCallback, useDebouncedRouter } from '@/hooks/useDebounce';

interface ProfileScreenHeaderProps {
  title: string;
  onBack?: () => void;
  rightLabel?: string;
  onRightPress?: () => void;
  rightDisabled?: boolean;
}

const GREEN = '#1E4D35';
const GREEN_MUTED = 'rgba(46,125,50,0.12)';

export function ProfileScreenHeader({
  title,
  onBack,
  rightLabel,
  onRightPress,
  rightDisabled,
}: ProfileScreenHeaderProps) {
  const router = useDebouncedRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const debouncedBack = useDebouncedCallback(handleBack, 350);
  const debouncedRightPress = useDebouncedCallback(onRightPress, 600);

  return (
    <LinearGradient
      colors={Colors.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, Spacing.sm) + 6 },
      ]}
    >
      <Pressable onPress={debouncedBack} hitSlop={12} style={styles.backBtn}>
        <Ionicons name="chevron-back" size={16} color={Colors.headerAccent} />
      </Pressable>

      <AppText variant="h3" weight="700" color={Colors.headerTitle} style={styles.title} numberOfLines={1}>
        {title}
      </AppText>

      {rightLabel ? (
        <Pressable
          onPress={debouncedRightPress}
          disabled={rightDisabled}
          style={[styles.rightBtn, rightDisabled && styles.rightBtnDisabled]}
        >
          <AppText
            variant="bodySmall"
            weight="700"
            color={rightDisabled ? '#B9AFA2' : Colors.headerAccent}
          >
            {rightLabel}
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.placeholder} />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.headerPillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    marginHorizontal: Spacing.sm,
  },
  placeholder: {
    width: 40,
  },
  rightBtn: {
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  rightBtnDisabled: {
    opacity: 0.6,
  },
});
