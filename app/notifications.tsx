import React, { useCallback } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDebouncedRouter, useDebouncedCallback } from '@/hooks/useDebounce';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { AppText } from '@/components/ui/AppText';
import { AnimatedStackItem } from '@/components/ui/AnimatedStackItem';
import { MascotView } from '@/components/ui/MascotView';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { useNotifications } from '@/hooks/useNotifications';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';
import { SkeletonNotificationList } from '@/components/ui/skeletons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { getTaskDisplayName } from '@/src/utils/taskMappings';

function cleanNotificationText(str: string): string {
  if (!str) return '';
  return str
    .replace(/Feed Feeding/gi, 'Feeding')
    .replace(/Walk Walking/gi, 'Walking')
    .replace(/Walk Walk/gi, 'Walk')
    .replace(/feed feeding/gi, 'feeding')
    .replace(/walk walking/gi, 'walking')
    .replace(/walk walk/gi, 'walk')
    .replace(/\s*\.?\s*Tap To Open App And Log Activity\.?/gi, '')
    .trim();
}

function stripEmojis(str: string): string {
  if (!str) return '';
  return str
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '') // surrogate pairs (emojis)
    .replace(/[\u2600-\u27BF]/g, '')               // dingbats / symbols
    .replace(/[\uE000-\uF8FF]/g, '')               // private use areas
    .trim();
}

function cleanTaskLabel(label: string): string {
  if (!label) return '';
  let cleaned = label.replace(/\s+Time$/i, '');
  cleaned = cleaned.split(/[-â€”]/)[0].trim();
  return cleaned;
}

function getNotificationCategory(item: any): string {
  const t = (item.title || '').toLowerCase();
  const b = (item.body || '').toLowerCase();
  const type = (item.type || '').toLowerCase();

  // Check special event types first
  if (
    type === 'missed_task' ||
    t.includes('missed')
  ) {
    return 'missed_task';
  }
  if (
    type === 'family_activity' ||
    t.includes('care update') ||
    t.includes('walk started')
  ) {
    return 'family_activity';
  }

  if (
    type === 'feeding' || type === 'food' ||
    t.includes('feed') || b.includes('feed') ||
    t.includes('food') || b.includes('food') ||
    t.includes('meal') || b.includes('meal')
  ) {
    return 'feeding';
  }
  if (
    type === 'walk' || type === 'walks' ||
    t.includes('walk') || b.includes('walk')
  ) {
    return 'walk';
  }
  if (
    type === 'medicine' || type === 'med' ||
    t.includes('med') || b.includes('med') ||
    t.includes('pill') || b.includes('pill') ||
    t.includes('dose') || b.includes('dose') ||
    t.includes('tablet') || b.includes('tablet') ||
    t.includes('capsule') || b.includes('capsule') ||
    t.includes('give') || b.includes('give')
  ) {
    return 'medicine';
  }
  if (
    type === 'grooming' || type === 'groom' ||
    t.includes('groom') || b.includes('groom') ||
    t.includes('trim') || b.includes('trim') ||
    t.includes('bath') || b.includes('bath') ||
    t.includes('wash') || b.includes('wash') ||
    t.includes('brush') || b.includes('brush') ||
    t.includes('haircut') || b.includes('haircut') ||
    t.includes('nail') || b.includes('nail')
  ) {
    return 'grooming';
  }
  if (
    type === 'vaccination' || type === 'vaccine' || type === 'vaccin' ||
    t.includes('vaccin') || b.includes('vaccin') ||
    t.includes('dhpp') || b.includes('dhpp') ||
    t.includes('needle') || b.includes('needle') ||
    t.includes('shot') || b.includes('shot') ||
    t.includes('booster') || b.includes('booster') ||
    t.includes('injection') || b.includes('injection') ||
    t.includes('rabies') || b.includes('rabies')
  ) {
    return 'vaccination';
  }
  return 'general';
}

const CATEGORY_STYLES: Record<string, { icon: string; color: string; bg: string; unreadBg: string }> = {
  feeding: { icon: 'restaurant-outline', color: '#D97706', bg: '#FEF3C7', unreadBg: '#FFFDF5' },
  walk: { icon: 'walk-outline', color: '#2563EB', bg: '#DBEAFE', unreadBg: '#F0F7FF' },
  medicine: { icon: 'medical-outline', color: '#9333EA', bg: '#F3E8FF', unreadBg: '#FAF5FF' },
  grooming: { icon: 'cut-outline', color: '#0D9488', bg: '#CCFBF1', unreadBg: '#F2FDFB' },
  vaccination: { icon: 'shield-checkmark-outline', color: '#DB2777', bg: '#FCE7F3', unreadBg: '#FFF5F9' },
  missed_task: { icon: 'alert-circle-outline', color: '#EA580C', bg: '#FFEDD5', unreadBg: '#FFF7ED' },
  family_activity: { icon: 'people-outline', color: '#0284C7', bg: '#E0F2FE', unreadBg: '#F0F9FF' },
  general: { icon: 'notifications-outline', color: '#4B5563', bg: '#F3F4F6', unreadBg: '#FAFAFA' },
};

function formatNotificationDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  
  const isPast = diffMs >= 0;
  const absDiffMs = Math.abs(diffMs);
  
  const diffMins = Math.floor(absDiffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  
  if (isPast) {
    if (diffMins < 1) {
      return 'Just now';
    }
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
  } else {
    if (diffMins < 1) {
      return 'Starting now';
    }
    if (diffMins < 60) {
      return `in ${diffMins}m`;
    }
    if (diffHours < 24) {
      return `in ${diffHours}h`;
    }
  }
  
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();
  
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isToday) {
    return `Today at ${timeStr}`;
  }
  if (isYesterday) {
    return `Yesterday at ${timeStr}`;
  }
  
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
}

interface GroupedNotifications {
  title: string;
  data: any[];
}

function groupNotifications(items: any[]): GroupedNotifications[] {
  const today: any[] = [];
  const yesterday: any[] = [];
  const earlier: any[] = [];
  
  const now = new Date();
  const todayStr = now.toDateString();
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yesterdayStr = yest.toDateString();
  
  items.forEach((item) => {
    if (!item.createdAt) {
      earlier.push(item);
      return;
    }
    const itemDate = new Date(item.createdAt);
    const itemDateStr = itemDate.toDateString();
    
    if (itemDateStr === todayStr) {
      today.push(item);
    } else if (itemDateStr === yesterdayStr) {
      yesterday.push(item);
    } else {
      earlier.push(item);
    }
  });
  
  const groups: GroupedNotifications[] = [];
  if (today.length > 0) {
    groups.push({ title: 'Today', data: today });
  }
  if (yesterday.length > 0) {
    groups.push({ title: 'Yesterday', data: yesterday });
  }
  if (earlier.length > 0) {
    groups.push({ title: 'Earlier', data: earlier });
  }
  return groups;
}

export default function NotificationsScreen() {
  const router = useDebouncedRouter();
  const { token } = useAuth();
  const { items, loading, hasLoaded, error, reload, markRead, markAllRead, remove } = useNotifications(token);
  const [refreshing, setRefreshing] = React.useState(false);
  const { showErrorToast } = useToast();

  const debouncedMarkAllRead = useDebouncedCallback(markAllRead, 800);

  React.useEffect(() => {
    if (error) {
      showErrorToast(error);
    }
  }, [error, showErrorToast]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload(true); // reload(force)
    setRefreshing(false);
  }, [reload]);

  const handleNotificationPress = useCallback(
    (item: any) => {
      void markRead(item._id);
      if (item?.relatedScheduleItemId || item?.petId) {
        router.navigate('/(tabs)/explore' as any);
      }
    },
    [markRead, router],
  );

  const renderRightActions = (id: string) => {
    const RightActions = () => (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => remove(id)}
        activeOpacity={0.8}
      >
        <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
        <AppText variant="caption" weight="800" color="#FFFFFF" style={{ marginTop: 2, fontSize: 10 }}>
          Delete
        </AppText>
      </TouchableOpacity>
    );
    RightActions.displayName = 'RightActions';
    return RightActions;
  };

  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';

  const gradientColors = ['#1E4D35', '#1E4D35'] as const;

  const screenBg = HomeTheme.background;
  const emptyCircleBg = isPremium ? 'rgba(212, 160, 23, 0.1)' : '#F3F4F6';
  const iconColor = isPremium ? '#D8C8A8' : '#9CA3AF';

  const unreadCount = items.filter(item => !item.isRead).length;
  const groupedData = React.useMemo(() => groupNotifications(items), [items]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={[styles.container, { backgroundColor: screenBg }]} edges={[]}>
      <StatusBar style="light" />
      <View style={styles.headerWrapper}>
        <View style={styles.curveClipper}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.headerGradient, { paddingTop: Math.max(insets.top, Spacing.sm) + 8 }]}
          >
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace('/(tabs)');
                  }
                }}
                style={styles.backButton}
              >
                <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              
              <View style={styles.titleContainer}>
                <AppText variant="h3" weight="800" color="#FFFFFF" style={styles.headerTitle}>
                  Notifications
                </AppText>
                {unreadCount > 0 && (
                  <AppText variant="caption" weight="600" color="rgba(255, 255, 255, 0.8)">
                    {unreadCount} unread alert{unreadCount !== 1 ? 's' : ''}
                  </AppText>
                )}
              </View>
              
              <TouchableOpacity onPress={debouncedMarkAllRead} hitSlop={12} style={styles.markAllReadBtn}>
                <AppText variant="bodySmall" weight="600" color="#F4EBDD">
                  Mark all read
                </AppText>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </View>

      {loading && !hasLoaded && items.length === 0 ? (
        <SkeletonNotificationList />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={HomeTheme.cardGreen} />
          }
        >
          {items.length === 0 ? (
            <View style={styles.emptyWrap}>
              <MascotView mascot="notifications" size="large" />
              <AppText variant="h3" weight="800" color={HomeTheme.text} style={styles.emptyTitle}>
                No Notifications Yet
              </AppText>
              <AppText variant="bodySmall" color={HomeTheme.textMuted} style={styles.emptyDesc}>
                {"We'll notify you here about upcoming schedules, activity updates, and reminders."}
              </AppText>
            </View>
          ) : (
            groupedData.map((group) => (
              <View key={group.title} style={styles.sectionContainer}>
                <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionHeader}>
                  {group.title}
                </AppText>
                
                {group.data.map((item, index) => {
                  const category = getNotificationCategory(item);
                  const config = CATEGORY_STYLES[category] || CATEGORY_STYLES.general;
                  const isUnread = !item.isRead;

                  let petName = '';
                  const cleanTitleInput = stripEmojis(item.title);
                  let displayTitle = cleanNotificationText(cleanTitleInput);
                  let displayBody = cleanNotificationText(stripEmojis(item.body || ''));

                  // Extract pet name and clean title
                  const titleMatch = cleanTitleInput.match(/^([A-Za-z0-9]+)'s\s+(.+?)\s+Time$/i);
                  if (titleMatch) {
                    petName = titleMatch[1];
                    displayTitle = titleMatch[2];
                  } else {
                    const altTitleMatch = cleanTitleInput.match(/^([A-Za-z0-9]+)'s\s+(.+)$/i);
                    if (altTitleMatch) {
                      petName = altTitleMatch[1];
                      displayTitle = altTitleMatch[2].replace(/\s+Time$/i, '');
                    }
                  }

                  // Core Task Title mapping
                  let coreTaskTitle = 'Care Reminder';
                  if (category === 'feeding') {
                    coreTaskTitle = 'Feeding Due';
                  } else if (category === 'walk') {
                    coreTaskTitle = 'Walk Reminder';
                  } else if (category === 'medicine') {
                    coreTaskTitle = 'Medicine Reminder';
                  } else if (category === 'grooming') {
                    coreTaskTitle = 'Grooming Appointment';
                  } else if (category === 'vaccination') {
                    coreTaskTitle = 'Vaccination Alert';
                  } else if (cleanTitleInput.toLowerCase().includes('birthday')) {
                    coreTaskTitle = 'Birthday Alert';
                  }

                  // Clean display title for conversational text usage
                  const taskName = cleanTaskLabel(displayTitle);

                  // Polished conversational body text
                  let conversationalBody = displayBody || '';
                  const pName = petName || 'your pet';

                  if (category === 'medicine') {
                    conversationalBody = `Time to give ${taskName} to ${pName}. Tap to view and manage.`;
                  } else if (category === 'feeding') {
                    if (taskName && !taskName.toLowerCase().includes('feed')) {
                      conversationalBody = `Time to feed ${pName} their ${taskName}. Tap to view and manage.`;
                    } else {
                      conversationalBody = `Time to feed ${pName}. Tap to view and manage.`;
                    }
                  } else if (category === 'walk') {
                    conversationalBody = `Time to take ${pName} for a walk. Tap to view and manage.`;
                  } else if (category === 'grooming') {
                    if (taskName && !taskName.toLowerCase().includes('grooming')) {
                      conversationalBody = `Time for ${pName}'s ${taskName} grooming session. Tap to view and manage.`;
                    } else {
                      conversationalBody = `Time for ${pName}'s grooming session. Tap to view and manage.`;
                    }
                  } else if (category === 'vaccination') {
                    conversationalBody = `Time for ${pName}'s ${taskName} vaccination. Tap to view and manage.`;
                  } else if (cleanTitleInput.toLowerCase().includes('birthday')) {
                    conversationalBody = `${pName}'s birthday is coming up! Tap to view and celebrate.`;
                  } else {
                    conversationalBody = displayBody
                      .replace(/is due for/gi, 'is ready for')
                      .replace(/Tap to log it\.?/gi, 'Tap to view and manage.')
                      .replace(/Tap to log the session\.?/gi, 'Tap to view and manage.')
                      .replace(/Tap to start tracking\.?/gi, 'Tap to view and manage.')
                      .replace(/Tap to log the meal\.?/gi, 'Tap to view and manage.');
                  }

                  return (
                    <AnimatedStackItem
                      key={item._id}
                      index={index}
                      direction="up"
                      staggerMs={45}
                      distance={20}
                      style={{ marginBottom: 8 }}
                    >
                      <Swipeable
                        renderRightActions={renderRightActions(item._id)}
                        friction={2}
                        rightThreshold={40}
                      >
                        <TouchableOpacity
                          style={[
                            styles.card,
                            isUnread && styles.unreadCard,
                          ]}
                          onPress={() => handleNotificationPress(item)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.iconContainer}>
                            <View style={[styles.iconWrapper, { backgroundColor: config.bg }]}>
                              <Ionicons name={config.icon as any} size={18} color={config.color} />
                            </View>
                          </View>
                          
                          <View style={styles.cardContent}>
                            <View style={styles.cardHeader}>
                              <View style={styles.titleRow}>
                                {petName ? (
                                  <View style={styles.petBadge}>
                                    <AppText variant="caption" weight="800" color="#475569" style={styles.petBadgeText}>
                                      {petName}
                                    </AppText>
                                  </View>
                                ) : null}
                                <AppText variant="bodySmall" weight="600" color="#2B2A28" style={styles.cardTitle} numberOfLines={1}>
                                  {coreTaskTitle}
                                </AppText>
                              </View>
                              <View style={styles.headerRight}>
                                {item.createdAt ? (
                                  <AppText variant="caption" color="#94A3B8" style={styles.timeText}>
                                    {formatNotificationDate(item.createdAt)}
                                  </AppText>
                                ) : null}
                                {isUnread && (
                                  <View style={[styles.unreadDot, { backgroundColor: config.color }]} />
                                )}
                              </View>
                            </View>
                            
                            {conversationalBody ? (
                              <AppText variant="caption" color={HomeTheme.textMuted} style={styles.body}>
                                {conversationalBody}
                              </AppText>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      </Swipeable>
                    </AnimatedStackItem>
                  );
                })}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  headerWrapper: {
    width: '100%',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: 'hidden',
  },
  curveClipper: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1E4D35',
  },
  headerGradient: {
    paddingBottom: 12,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: 'hidden',
    paddingHorizontal: Spacing.lg,
  },
  bgRing1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.04)',
    top: -60,
    right: -40,
  },
  bgRing2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.03)',
    bottom: -40,
    left: -20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    paddingBottom: 8,
    position: 'relative',
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  markAllReadBtn: {
    height: 40,
    justifyContent: 'center',
  },
  headerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  banner: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  loader: {
    marginTop: Spacing.xxl,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    flexGrow: 1,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: 80,
  },
  emptyCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    marginBottom: Spacing.xs,
    textAlign: 'center',
    fontSize: 16,
  },
  emptyDesc: {
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 240,
  },
  sectionContainer: {
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    fontSize: 12,
    letterSpacing: 0.2,
    marginLeft: 2,
    marginBottom: 4,
    marginTop: 6,
  },
  card: {
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 2,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  unreadCard: {
    backgroundColor: 'transparent',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  iconWrapper: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 8,
  },
  cardContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  petBadge: {
    backgroundColor: 'transparent',
    padding: 0,
  },
  petBadgeText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#8A8178',
    letterSpacing: 0.1,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  body: {
    fontSize: 12.5,
    lineHeight: 17,
    color: '#6B6257',
    marginBottom: 2,
  },
  timeText: {
    fontSize: 10,
    color: '#A39A8E',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteAction: {
    backgroundColor: '#D9534F',
    justifyContent: 'center',
    alignItems: 'center',
    width: 66,
    height: '100%',
    borderRadius: 12,
    marginLeft: 8,
  },
});
