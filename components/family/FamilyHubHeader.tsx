import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../ui/AppText';
import { HeaderActionButtons } from '../ui/HeaderActionButtons';
import { Spacing } from '../../constants/theme';

interface FamilyHubHeaderProps {
  notificationCount?: number;
  onNotificationsPress?: () => void;
  isPremium?: boolean;
  topInset?: number;
  onJournalPress?: () => void;
  showJournal?: boolean;
}

export function FamilyHubHeader({
  notificationCount = 0,
  onNotificationsPress,
  isPremium = false,
  topInset = 0,
  onJournalPress,
  showJournal = true,
}: FamilyHubHeaderProps) {
  const insets = useSafeAreaInsets();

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
              Family
            </AppText>
            <AppText variant="caption" weight="500" color="rgba(255,255,255,0.72)">
              Your care circle
            </AppText>
          </View>

          <HeaderActionButtons
            notificationCount={notificationCount}
            onNotificationsPress={onNotificationsPress}
            onJournalPress={onJournalPress}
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
});
