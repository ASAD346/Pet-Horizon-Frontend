import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../ui/AppText';
import { HeaderActionButtons } from '../ui/HeaderActionButtons';
import { Spacing } from '../../constants/theme';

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
        colors={['#1E4D35', '#1E4D35']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.gradient,
          {
            paddingTop: topInset + 14,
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
              color="#FFFFFF"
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
              <MaterialCommunityIcons name="calendar-today" size={11} color="rgba(255,255,255,0.62)" />
              <AppText variant="caption" weight="500" color="rgba(255,255,255,0.72)" style={styles.dateText}>
                {displayMonth}
              </AppText>
              <MaterialCommunityIcons name="chevron-down" size={13} color="rgba(255,255,255,0.62)" />
            </TouchableOpacity>
          </View>

          <HeaderActionButtons
            notificationCount={notificationCount}
            onJournalPress={onJournalPress}
            onNotificationsPress={onNotificationsPress}
            showJournal={showJournal}
            dark
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1E4D35',
  },
  gradient: {
    paddingBottom: 16,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textBlock: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  dateText: {
    fontSize: 12,
    lineHeight: 15,
  },
});
