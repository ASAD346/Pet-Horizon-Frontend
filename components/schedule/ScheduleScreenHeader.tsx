import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../ui/AppText';
import { HeaderActionButtons } from '../ui/HeaderActionButtons';
import { Spacing } from '../../constants/theme';
import { Colors } from '../../constants/colors';

interface ScheduleScreenHeaderProps {
  notificationCount?: number;
  onNotificationsPress?: () => void;
  isPremium?: boolean;
  topInset?: number;
  onJournalPress?: () => void;
  showJournal?: boolean;
}

export function ScheduleScreenHeader({
  notificationCount = 0,
  onNotificationsPress,
  topInset = 0,
  onJournalPress,
  showJournal = true,
}: ScheduleScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const safeLeft = Math.max(insets.left, Spacing.lg);
  const safeRight = Math.max(insets.right, Spacing.lg);

  return (
    <LinearGradient
      colors={Colors.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.wrapper,
        { paddingTop: topInset + 10, paddingLeft: safeLeft, paddingRight: safeRight },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <AppText style={styles.title} weight="700" color={Colors.headerTitle}>
            Care Schedules
          </AppText>
          <AppText style={styles.subtitle} weight="500" color={Colors.headerSubtitle}>
            Daily routine
          </AppText>
        </View>

        <HeaderActionButtons
          notificationCount={notificationCount}
          onNotificationsPress={onNotificationsPress}
          onJournalPress={onJournalPress}
          showJournal={showJournal}
          plain
          dark={false}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    gap: 12,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11.5,
    lineHeight: 15,
  },
});
