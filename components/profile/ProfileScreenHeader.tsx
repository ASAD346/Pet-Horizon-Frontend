import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDebouncedCallback, useDebouncedRouter } from '@/hooks/useDebounce';

interface ProfileScreenHeaderProps {
  title: string;
  onBack?: () => void;
  rightLabel?: string;
  onRightPress?: () => void;
  rightDisabled?: boolean;
}

const GREEN = '#2E7D32';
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
    <View style={styles.container}>
      <Pressable onPress={debouncedBack} hitSlop={12} style={styles.backBtn}>
        <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
      </Pressable>

      <AppText variant="h3" weight="700" color="#FFFFFF" style={styles.title} numberOfLines={1}>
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
            weight="600"
            color={rightDisabled ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
          >
            {rightLabel}
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: '#1E4D35',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  backBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.16)',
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
