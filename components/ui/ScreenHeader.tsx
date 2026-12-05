import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { HeaderActionButtons } from './HeaderActionButtons';
import { Colors } from '@/constants/colors';
import { Spacing } from '@/constants/spacing';
import { Radius } from '@/constants/radius';
import { useDebouncedCallback } from '@/hooks/useDebounce';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

interface ScreenHeaderProps {
  title: string;
  variant?: 'branded' | 'white';
  onBack?: () => void;
  rightLabel?: string;
  onRightPress?: () => void;
  rightDisabled?: boolean;
  notificationCount?: number;
  onNotificationsPress?: () => void;
  onJournalPress?: () => void;
  showJournal?: boolean;
}

export function ScreenHeader({
  title,
  variant = 'white',
  onBack,
  rightLabel,
  onRightPress,
  rightDisabled,
  notificationCount = 0,
  onNotificationsPress,
  onJournalPress,
  showJournal = true,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useResponsiveLayout();

  const debouncedBack = useDebouncedCallback(onBack, 450);
  const debouncedRightPress = useDebouncedCallback(onRightPress, 600);

  return (
    <LinearGradient
      colors={Colors.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, Spacing.sm), paddingLeft, paddingRight },
      ]}
    >
      <View style={styles.row}>
        {onBack ? (
          <TouchableOpacity
            onPress={debouncedBack}
            style={styles.backButton}
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={Colors.headerAccent}
            />
          </TouchableOpacity>
        ) : null}

        <AppText
          variant="h3"
          weight="700"
          color={Colors.headerTitle}
          style={styles.title}
          numberOfLines={1}
        >
          {title}
        </AppText>

        {rightLabel && onRightPress ? (
          <TouchableOpacity
            onPress={debouncedRightPress}
            disabled={rightDisabled}
            style={styles.rightButton}
          >
            <AppText
              variant="body"
              weight="800"
              color={rightDisabled ? '#B9AFA2' : Colors.headerAccent}
            >
              {rightLabel}
            </AppText>
          </TouchableOpacity>
        ) : (
          <HeaderActionButtons
            notificationCount={notificationCount}
            onJournalPress={onJournalPress}
            onNotificationsPress={onNotificationsPress}
            showJournal={showJournal}
            plain
            dark={false}
          />
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    gap: Spacing.sm,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.headerPillBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -Spacing.xs,
  },
  title: {
    flex: 1,
    fontSize: 20,
    lineHeight: 26,
  },
  rightButton: {
    minWidth: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
