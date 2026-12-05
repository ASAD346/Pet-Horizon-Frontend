import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../ui/AppText';
import { HeaderActionButtons } from '../ui/HeaderActionButtons';
import { Spacing } from '../../constants/theme';
import { Colors } from '../../constants/colors';

interface ExpenseTrackerHeaderProps {
  notificationCount?: number;
  onJournalPress?: () => void;
  onNotificationsPress?: () => void;
  showJournal?: boolean;
  isPremium?: boolean;
  topInset?: number;
  selectedMonthLabel?: string;
  onDatePress?: () => void;
}

export function ExpenseTrackerHeader({
  notificationCount = 0,
  onJournalPress,
  onNotificationsPress,
  showJournal = true,
  topInset = 0,
  selectedMonthLabel,
  onDatePress,
}: ExpenseTrackerHeaderProps) {
  const insets = useSafeAreaInsets();
  const currentMonthYear = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const displayMonth = selectedMonthLabel || currentMonthYear;

  const safeLeft = Math.max(insets.left, Spacing.lg);
  const safeRight = Math.max(insets.right, Spacing.lg);

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={Colors.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          styles.gradient,
          {
            paddingTop: topInset + 10,
            paddingLeft: safeLeft,
            paddingRight: safeRight,
          },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.textBlock}>
            <AppText
              variant="h2"
              weight="700"
              color={Colors.headerTitle}
              style={styles.title}
              numberOfLines={1}
            >
              Expenses
            </AppText>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onDatePress}
              style={styles.monthRow}
            >
              <MaterialCommunityIcons name="calendar-today" size={11} color={Colors.headerSubtitle} />
              <AppText variant="caption" weight="500" color={Colors.headerSubtitle} style={styles.dateText}>
                {displayMonth}
              </AppText>
              <MaterialCommunityIcons name="chevron-down" size={13} color={Colors.headerSubtitle} />
            </TouchableOpacity>
          </View>

          <HeaderActionButtons
            notificationCount={notificationCount}
            onJournalPress={onJournalPress}
            onNotificationsPress={onNotificationsPress}
            showJournal={showJournal}
            plain
            dark={false}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  gradient: {
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 42,
    gap: 12,
  },
  textBlock: {
    flex: 1,
    gap: 2,
    paddingRight: Spacing.sm,
  },
  title: {
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  dateText: {
    fontSize: 11.5,
    lineHeight: 15,
  },
});
