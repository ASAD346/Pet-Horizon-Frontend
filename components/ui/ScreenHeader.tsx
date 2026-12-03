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
  const isBranded = variant === 'branded';

  const debouncedBack = useDebouncedCallback(onBack, 450);
  const debouncedRightPress = useDebouncedCallback(onRightPress, 600);

  const renderContent = () => (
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
            color={isBranded ? '#FFFDF9' : '#1E4D35'}
          />
        </TouchableOpacity>
      ) : null}

      <AppText
        variant="h3"
        weight="700"
        color={isBranded ? '#FFFDF9' : '#2B2A28'}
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
            color={rightDisabled ? '#B9AFA2' : isBranded ? '#FFFDF9' : '#1E4D35'}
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
          dark={isBranded}
        />
      )}
    </View>
  );

  if (isBranded) {
    return (
      <LinearGradient
        colors={['#1E4D35', '#1E4D35'] as const}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, Spacing.sm) },
          styles.branded,
        ]}
      >
        {renderContent()}
      </LinearGradient>
    );
  }

  return (
    <View style={styles.whiteBorder}>
      <View
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, Spacing.sm) },
          styles.white,
        ]}
      >
        {renderContent()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  branded: {},
  white: {
    backgroundColor: '#EDF2EA',
  },
  whiteBorder: {
    backgroundColor: '#EDF2EA',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    gap: Spacing.sm,
  },
  backButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.16)',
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
