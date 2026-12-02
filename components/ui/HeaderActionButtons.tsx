import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebounce';

interface HeaderActionButtonsProps {
  notificationCount?: number;
  onJournalPress?: () => void;
  onNotificationsPress?: () => void;
  onHealthCardPress?: () => void;
  onQrScanPress?: () => void;
  showJournal?: boolean;
  showHealthCard?: boolean;
  /** When true, renders icon buttons as dark-themed (white icons on navy) */
  dark?: boolean;
  /** Borderless, background-free icons (for light editorial headers) */
  plain?: boolean;
}

export function HeaderActionButtons({
  notificationCount = 0,
  onJournalPress,
  onNotificationsPress,
  onHealthCardPress,
  onQrScanPress,
  showJournal = true,
  showHealthCard = true,
  dark = false,
  plain = false,
}: HeaderActionButtonsProps) {
  const badgeLabel = notificationCount > 99 ? '99+' : String(notificationCount);
  const btnStyle = plain ? styles.iconBtnPlain : dark ? styles.iconBtnDark : styles.iconBtnLight;
  const iconColor = plain
    ? dark
      ? '#FFFFFF'
      : '#3B352F'
    : dark
      ? '#FFFFFF'
      : HomeTheme.text;

  // Solid glyphs read better on the deep-green header than thin outlines.
  const journalIcon = plain ? 'notebook' : 'notebook-outline';
  const healthIcon = plain ? 'card-account-details' : 'card-account-details-outline';
  const bellIcon = plain ? 'notifications' : 'notifications-outline';
  const qrIcon = plain ? 'qr-code' : 'qr-code-outline';
  const actionIconSize = plain ? 21 : 20;

  const lastPressTimeRef = React.useRef<number>(0);
  const [isLocked, setIsLocked] = useState(false);

  const handlePress = (cb?: () => void) => {
    if (!cb) return;
    const now = Date.now();
    // Synchronously block rapid taps (under 1500ms)
    if (now - lastPressTimeRef.current < 1500) {
      return;
    }
    lastPressTimeRef.current = now;
    setIsLocked(true);
    try {
      cb();
    } finally {
      setTimeout(() => {
        setIsLocked(false);
      }, 1500);
    }
  };

  return (
    <View style={[styles.actions, plain && styles.actionsPlain]} pointerEvents={isLocked ? 'none' : 'auto'}>
      {onQrScanPress ? (
        <TouchableOpacity
          style={[styles.iconBtn, btnStyle]}
          activeOpacity={0.75}
          onPress={() => handlePress(onQrScanPress)}
          disabled={isLocked}
          accessibilityLabel="Scan invite QR code"
        >
          <Ionicons name={qrIcon as any} size={plain ? 19 : 18} color={iconColor} />
        </TouchableOpacity>
      ) : null}

      {showJournal && onJournalPress ? (
        <TouchableOpacity
          style={[styles.iconBtn, btnStyle]}
          activeOpacity={0.75}
          onPress={() => handlePress(onJournalPress)}
          disabled={isLocked}
          accessibilityLabel="Open pet journal"
        >
          <MaterialCommunityIcons name={journalIcon as any} size={actionIconSize} color={iconColor} />
        </TouchableOpacity>
      ) : null}

      {showHealthCard && onHealthCardPress ? (
        <TouchableOpacity
          style={[styles.iconBtn, btnStyle]}
          activeOpacity={0.75}
          onPress={() => handlePress(onHealthCardPress)}
          disabled={isLocked}
          accessibilityLabel="Open pet health card"
        >
          <MaterialCommunityIcons name={healthIcon as any} size={actionIconSize} color={iconColor} />
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        style={[styles.iconBtn, btnStyle]}
        activeOpacity={0.75}
        onPress={() => handlePress(onNotificationsPress)}
        accessibilityLabel="Open notifications"
        disabled={!onNotificationsPress || isLocked}
      >
        <Ionicons name={bellIcon as any} size={actionIconSize} color={iconColor} />
        {notificationCount > 0 ? (
          plain ? (
            <View style={styles.dot} />
          ) : (
            <View style={styles.badge}>
              <AppText variant="caption" weight="700" color={HomeTheme.white} style={styles.badgeText}>
                {badgeLabel}
              </AppText>
            </View>
          )
        ) : null}
      </TouchableOpacity>
    </View>
  );
}

const baseIconBtn = {
  width: 40,
  height: 40,
  borderRadius: 20,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  actionsPlain: {
    gap: 2,
  },
  iconBtn: {
    ...baseIconBtn,
  },
  iconBtnPlain: {
    backgroundColor: 'transparent',
  },
  // Light mode: white card with border
  iconBtnLight: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EFEFEF',
    ...Platform.select({
      ios: {
        shadowColor: '#2D7A2D',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      android: { elevation: 3 },
    }),
  },
  // Dark mode: translucent white on navy
  iconBtnDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#F0B45A',
  },
  badge: {
    position: 'absolute',
    top: 5,
    right: 5,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#E53935',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 8,
    lineHeight: 10,
  },
});
