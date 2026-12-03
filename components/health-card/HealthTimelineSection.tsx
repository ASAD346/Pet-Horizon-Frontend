import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { Radius, Spacing } from '@/constants/theme';
import type { HealthTimelineEvent } from '@/services/pets/healthCardApi';

export type HealthCategory = 'all' | 'vaccination' | 'medicine' | 'grooming';

interface HealthTimelineSectionProps {
  timeline: HealthTimelineEvent[];
  selectedCategory: HealthCategory;
  onSelectCategory: (category: HealthCategory) => void;
  categoryCounts?: Record<string, number>;
  petName?: string;
}

const CATEGORY_CHIPS: { id: HealthCategory; label: string; icon: string }[] = [
  { id: 'all', label: 'All Records', icon: 'format-list-bulleted' },
  { id: 'vaccination', label: 'Vaccines', icon: 'needle' },
  { id: 'medicine', label: 'Medicines', icon: 'pill' },
  { id: 'grooming', label: 'Grooming', icon: 'content-cut' },
];

function getCategoryConfig(category: string) {
  switch (category) {
    case 'vaccination':
      return {
        icon: 'needle',
        color: '#673AB7',
        bg: '#EDE7F6',
        label: 'Vaccine',
      };
    case 'medicine':
      return {
        icon: 'pill',
        color: '#0D47A1',
        bg: '#E3F2FD',
        label: 'Medicine',
      };
    case 'grooming':
      return {
        icon: 'content-cut',
        color: '#8E24AA',
        bg: '#F3E5F5',
        label: 'Grooming',
      };
    default:
      return {
        icon: 'medical-bag',
        color: '#475569',
        bg: '#F1F5F9',
        label: 'Care Log',
      };
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'completed':
      return { bg: '#F0FDF4', text: '#15803D', label: 'Completed' };
    case 'overdue':
      return { bg: '#FEF2F2', text: '#B91C1C', label: 'Overdue' };
    case 'active':
      return { bg: '#EFF6FF', text: '#1D4ED8', label: 'Active Course' };
    default:
      return { bg: '#FFFBEB', text: '#B45309', label: 'Scheduled' };
  }
}

export function HealthTimelineSection({
  timeline,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  petName = 'your pet',
}: HealthTimelineSectionProps) {
  const filteredEvents = React.useMemo(() => {
    if (selectedCategory === 'all') return timeline;
    return timeline.filter((e) => e.category === selectedCategory);
  }, [timeline, selectedCategory]);

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <AppText variant="h3" weight="700" color="#2B2A28">
          Clinical Care & History
        </AppText>
        <AppText variant="caption" weight="500" color="#8A8178">
          {filteredEvents.length} {filteredEvents.length === 1 ? 'record' : 'records'}
        </AppText>
      </View>

      {/* Filter Chips Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = selectedCategory === chip.id;
          const count = categoryCounts ? categoryCounts[chip.id] : undefined;

          return (
            <TouchableOpacity
              key={chip.id}
              style={[styles.chip, isSelected && styles.chipActive]}
              onPress={() => onSelectCategory(chip.id)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={chip.icon as any}
                size={14}
                color={isSelected ? '#1E4D35' : '#8A8178'}
              />
              <AppText
                variant="caption"
                weight={isSelected ? '700' : '500'}
                color={isSelected ? '#1E4D35' : '#8A8178'}
                style={styles.chipText}
              >
                {chip.label}
                {count !== undefined && count > 0 ? ` (${count})` : ''}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Timeline Event Feed */}
      {filteredEvents.length === 0 ? (
        <View style={styles.emptyCard}>
          <MascotView mascot="journal" size="medium" />
          <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.emptyTitle}>
            No Clinical Records Found
          </AppText>
          <AppText variant="caption" color="#8A8178" style={styles.emptySubtitle}>
            Vaccination logs, active prescriptions, and veterinary consults for {petName} will appear here chronologically.
          </AppText>
        </View>
      ) : (
        <View style={styles.timelineList}>
          {filteredEvents.map((item, index) => {
            const cfg = getCategoryConfig(item.category);
            const sStyle = getStatusStyle(item.status);
            const dateObj = new Date(item.date);
            const dateStr = !isNaN(dateObj.getTime())
              ? dateObj.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recent';

            return (
              <View key={item.id || index} style={styles.timelineItem}>
                {/* Left Connector Line & Icon Node */}
                <View style={styles.leftColumn}>
                  <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
                    <MaterialCommunityIcons name={cfg.icon as any} size={15} color={cfg.color} />
                  </View>
                  {index < filteredEvents.length - 1 && <View style={styles.verticalLine} />}
                </View>

                {/* Right Event Card */}
                <View style={styles.cardContent}>
                  <View style={styles.cardHeader}>
                    <View style={styles.titleArea}>
                      <AppText variant="bodySmall" weight="700" color="#2B2A28" numberOfLines={1}>
                        {item.title}
                      </AppText>
                      <AppText variant="caption" color="#8A8178" style={styles.dateLabel}>
                        {dateStr}
                      </AppText>
                    </View>

                    <View style={styles.statusBadge}>
                      <AppText variant="caption" weight="600" color={sStyle.text}>
                        {sStyle.label.toLowerCase()}
                      </AppText>
                    </View>
                  </View>

                  {/* Dose / Administration info */}
                  {item.dose && (
                    <View style={styles.detailRow}>
                      <MaterialCommunityIcons name="information-outline" size={12} color="#0D47A1" />
                      <AppText variant="caption" weight="700" color="#0D47A1" style={styles.detailText}>
                        Dose: {item.dose}
                      </AppText>
                    </View>
                  )}

                  {/* Notes / Description */}
                  {item.notes ? (
                    <AppText variant="caption" color="#6B6257" style={styles.notesText} numberOfLines={2}>
                      {item.notes}
                    </AppText>
                  ) : item.description ? (
                    <AppText variant="caption" color="#6B6257" style={styles.notesText} numberOfLines={2}>
                      {item.description}
                    </AppText>
                  ) : null}

                  {/* Administered by */}
                  {item.administeredBy && (
                    <AppText variant="caption" color="#A39A8E" style={styles.adminText}>
                      Recorded by: {item.administeredBy}
                    </AppText>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  countBadge: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  chipsScroll: {
    gap: 4,
    paddingBottom: Spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'transparent',
    gap: 6,
  },
  chipActive: {
    backgroundColor: 'rgba(30, 77, 53, 0.10)',
  },
  chipText: {
    fontSize: 12,
  },
  timelineList: {
    marginTop: Spacing.xs,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  leftColumn: {
    alignItems: 'center',
    width: 32,
    marginRight: Spacing.sm,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalLine: {
    flex: 1,
    width: 1,
    backgroundColor: '#DFD5C5',
    marginTop: 4,
  },
  cardContent: {
    flex: 1,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 2,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  titleArea: {
    flex: 1,
    marginRight: Spacing.xs,
  },
  dateLabel: {
    fontSize: 11,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    backgroundColor: 'transparent',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  detailText: {
    fontSize: 11,
  },
  notesText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
  },
  adminText: {
    fontSize: 10,
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: 'transparent',
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: Spacing.md,
  },
});
