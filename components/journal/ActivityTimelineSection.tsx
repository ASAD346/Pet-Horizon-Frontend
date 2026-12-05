import React, { useMemo } from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, ScrollView, type RefreshControlProps } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { AppText } from '../ui/AppText';
import { JournalTheme, Radius, Spacing } from '../../constants/theme';
import type { JournalCategory, TimelineEvent } from './journalData';
import { getCategoryStyle } from './journalData';
import { useAuth } from '@/hooks/useAuth';
import { AnimatedStackItem } from '../ui/AnimatedStackItem';

interface ActivityTimelineSectionProps {
  events: TimelineEvent[];
  categoryFilter: JournalCategory;
  onEventPress?: (eventId: string) => void;
  scrollable?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

function filterEvents(events: TimelineEvent[], filter: JournalCategory) {
  if (filter === 'all') return events;
  return events.filter((e) => e.category === filter);
}

function TimelineRow({
  event,
  isLast,
  onPress,
}: {
  event: TimelineEvent;
  isLast: boolean;
  onPress?: (eventId: string) => void;
}) {
  const completed = event.status === 'completed';
  const skipped = event.status === 'skipped';
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  
  const brandColor = isPremium ? '#2D9D6E' : '#2D9D6E';
  const brandBg = isPremium ? 'rgba(212, 160, 23, 0.08)' : 'rgba(46, 125, 50, 0.06)';

  const cardBorderColor = isPremium
    ? 'rgba(212, 160, 23, 0.35)'  // Gold border for premium
    : 'rgba(46, 125, 50, 0.12)';  // Soft green border for free

  const catStyle = getCategoryStyle(event.category);
  let dotColor = catStyle.color;

  if (skipped) {
    dotColor = '#EF4444';
  } else if (event.status === 'missed') {
    dotColor = '#9CA3AF';
  }

  let badgeBg = '#FEF3C7';
  let badgeText = '#D97706';
  let badgeLabel = 'SCHEDULED';

  if (completed) {
    badgeBg = '#DCFCE7';
    badgeText = '#16A34A';
    badgeLabel = 'COMPLETED';
  } else if (skipped) {
    badgeBg = '#FEE2E2';
    badgeText = '#EF4444';
    badgeLabel = 'SKIPPED';
  } else if (event.status === 'missed') {
    badgeBg = '#F3F4F6';
    badgeText = '#4B5563';
    badgeLabel = 'MISSED';
  }

  return (
    <View style={styles.row}>
      {/* Time column */}
      <AppText variant="caption" weight="700" color="#9CA3AF" style={styles.time}>
        {event.time}
      </AppText>

      {/* Timeline line and outer ring */}
      <View style={styles.timelineCol}>
        <View style={[styles.timelineNode, { backgroundColor: catStyle.bg, borderColor: dotColor }]}>
          <MaterialCommunityIcons name={event.materialIcon} size={15} color={dotColor} />
        </View>
        {!isLast ? <View style={styles.line} /> : null}
      </View>

      {/* Modern, minimalist border-only card */}
      <TouchableOpacity
        style={styles.card}
        activeOpacity={onPress ? 0.85 : 1}
        disabled={!onPress}
        onPress={() => onPress?.(event.id)}
      >
        <View style={styles.cardText}>
          <AppText variant="caption" weight="700" color="#1F2937" style={{ fontSize: 13, lineHeight: 17 }}>
            {event.title.replace(/\s*\(\d+\s*min\)/gi, '')}
          </AppText>
          {event.category === 'walk' && event.durationLabel ? (
            <AppText variant="caption" weight="600" color="#2D9D6E" style={{ marginTop: 1, fontSize: 11 }}>
              Walk Duration: {event.durationLabel}
            </AppText>
          ) : null}
          {event.notes && event.notes.trim() !== '' && event.notes.toLowerCase() !== event.title.toLowerCase() ? (
            <AppText variant="caption" color="#4B5563" style={{ marginTop: 1, fontSize: 11, lineHeight: 15 }}>
              {event.notes.replace(/\s*\(\d+\s*min\)/gi, '')}
            </AppText>
          ) : null}
          <AppText variant="caption" color={'#8A8178'} style={{ marginTop: 2, fontSize: 10.5, letterSpacing: 0.1, fontWeight: '500' }}>
            {event.category}
          </AppText>
        </View>
        
        {/* Right side status indicator */}
        <View style={styles.statusBadge}>
          <AppText variant="caption" weight="600" color={badgeText} style={styles.statusText}>
            {badgeLabel.toLowerCase()}
          </AppText>
        </View>
      </TouchableOpacity>
    </View>
  );
}

export function ActivityTimelineSection({
  events,
  categoryFilter,
  onEventPress,
  scrollable = false,
  refreshControl,
}: ActivityTimelineSectionProps) {
  const filtered = useMemo(() => {
    const rawFiltered = filterEvents(events, categoryFilter);
    const seen = new Set<string>();
    return rawFiltered.filter((event) => {
      const key =
        event.id ||
        `${event.time || ''}-${event.title || ''}-${event.status || ''}-${event.category || ''}-${event.notes || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [events, categoryFilter]);

  const listBody =
    filtered.length === 0 ? (
      <View style={styles.empty}>
        <AppText variant="bodySmall" color="#9CA3AF" style={{ textAlign: 'center', lineHeight: 18 }}>
          No activities logged for this day. Completed items will automatically sync in this feed.
        </AppText>
      </View>
    ) : (
      filtered.map((event, index) => (
        <AnimatedStackItem
          key={`${event.id}-${filtered.length}`}
          index={index}
          direction="up"
          staggerMs={45}
          distance={18}
        >
          <TimelineRow
            event={event}
            isLast={index === filtered.length - 1}
            onPress={onEventPress}
          />
        </AnimatedStackItem>
      ))
    );

  const useScrollableContainer = scrollable && filtered.length > 0;

  return (
    <View style={useScrollableContainer ? styles.sectionScrollable : styles.section}>
      <View style={styles.header}>
        <AppText variant="body" weight="700" color="#2B2A28" style={styles.headerTitle}>
          Activity Timeline
        </AppText>
        <AppText variant="caption" weight="500" color="#8A8178">
          {filtered.length} {filtered.length === 1 ? 'Event' : 'Events'}
        </AppText>
      </View>

      {useScrollableContainer ? (
        <ScrollView
          style={styles.timelineScroll}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          refreshControl={refreshControl}
        >
          {listBody}
        </ScrollView>
      ) : (
        <View style={styles.list}>{listBody}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.lg,
  },
  sectionScrollable: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
    marginBottom: Spacing.sm,
  },
  timelineScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    paddingHorizontal: 2,
  },
  headerTitle: {
    fontSize: 16,
  },
  list: {
    gap: Spacing.sm,
  },
  empty: {
    backgroundColor: 'transparent',
    paddingVertical: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  time: {
    width: 54,
    paddingTop: 8,
    fontSize: 10.5,
    textAlign: 'right',
    paddingRight: 8,
    color: '#A39A8E',
  },
  timelineCol: {
    width: 28,
    alignItems: 'center',
    marginRight: 6,
    alignSelf: 'stretch',
  },
  timelineNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    zIndex: 2,
  },
  line: {
    position: 'absolute',
    top: 16,
    bottom: -24,
    width: 1,
    backgroundColor: '#DFD5C5',
    left: 13,
    zIndex: 1,
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 6,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  cardText: {
    flex: 1,
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    backgroundColor: 'transparent',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
