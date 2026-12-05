import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../ui/AppText';
import { HeaderActionButtons } from '../ui/HeaderActionButtons';
import { Spacing } from '../../constants/theme';
import { Colors } from '../../constants/colors';
import { Image } from 'expo-image';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { useAuth } from '@/hooks/useAuth';
import { resolveMediaUrl } from '@/lib/mediaUrl';

interface HomeHeaderProps {
  userName?: string;
  dateLabel?: string;
  notificationCount?: number;
  onJournalPress?: () => void;
  onNotificationsPress?: () => void;
  onHealthCardPress?: () => void;
  showJournal?: boolean;
  showHealthCard?: boolean;
  topInset?: number;
  isPremium?: boolean;
}

function getGreeting(userName: string): string {
  const name = userName.trim();
  const displayName =
    !name || name.toLowerCase() === 'there' || name.toLowerCase() === 'friend' ? '' : `, ${name}`;

  const hour = new Date().getHours();
  const part =
    hour >= 5 && hour < 12
      ? 'Good morning'
      : hour >= 12 && hour < 17
        ? 'Good afternoon'
        : hour >= 17 && hour < 22
          ? 'Good evening'
          : 'Hello';

  return `${part}${displayName}`;
}

export function HomeHeader({
  userName = 'there',
  dateLabel = 'Today',
  notificationCount = 0,
  onJournalPress,
  onNotificationsPress,
  onHealthCardPress,
  showJournal = true,
  showHealthCard = true,
  topInset = 0,
}: HomeHeaderProps) {
  const { user } = useAuth();
  const router = useDebouncedRouter();
  const rawImage = user?.profileImage;
  const userImage = rawImage ? resolveMediaUrl(rawImage) : null;

  const greeting = getGreeting(userName);
  const insets = useSafeAreaInsets();

  const safeLeft = Math.max(insets.left, Spacing.lg);
  const safeRight = Math.max(insets.right, Spacing.lg);

  const userInitial = userName.trim().charAt(0).toUpperCase() || 'P';
  const lastAvatarPressRef = React.useRef<number>(0);
  const handleAvatarPress = () => {
    const now = Date.now();
    if (now - lastAvatarPressRef.current < 1500) return;
    lastAvatarPressRef.current = now;
    router.navigate('/profile');
  };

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
        <Pressable onPress={handleAvatarPress} style={styles.avatarOuter}>
          <View style={styles.avatarInner}>
            <AppText weight="700" style={styles.avatarText}>
              {userInitial}
            </AppText>
            {userImage ? (
              <Image
                source={{ uri: userImage }}
                style={[StyleSheet.absoluteFill, styles.avatarImage]}
                contentFit="cover"
                transition={150}
                cachePolicy="memory-disk"
              />
            ) : null}
          </View>
        </Pressable>

        <View style={styles.textBlock}>
          <AppText style={styles.greetingText} weight="700" color={Colors.headerTitle} numberOfLines={1}>
            {greeting}
          </AppText>
          <View style={styles.dateRow}>
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={11}
              color={Colors.headerSubtitle}
            />
            <AppText style={styles.dateText} weight="500" color={Colors.headerSubtitle}>
              {dateLabel}
            </AppText>
          </View>
        </View>

        <HeaderActionButtons
          notificationCount={notificationCount}
          onJournalPress={onJournalPress}
          onNotificationsPress={onNotificationsPress}
          onHealthCardPress={onHealthCardPress}
          showJournal={showJournal}
          showHealthCard={showHealthCard}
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
    gap: 11,
  },
  avatarOuter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.headerPillBg,
    borderWidth: 1,
    borderColor: 'rgba(30, 77, 53, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 15,
    lineHeight: 18,
    color: Colors.headerAccent,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  greetingText: {
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: 0.1,
  },
});
