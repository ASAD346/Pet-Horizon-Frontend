import React from 'react';
import { Modal, Pressable, View, StyleSheet, TouchableOpacity, ScrollView, type RefreshControlProps } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { Radius, Spacing } from '@/constants/theme';
import type { HealthTimelineEvent } from '@/services/pets/healthCardApi';

export type HealthCategory = 'all' | 'vaccination' | 'medicine' | 'grooming';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

interface HealthTimelineSectionProps {
  timeline: HealthTimelineEvent[];
  selectedCategory: HealthCategory;
  onSelectCategory: (category: HealthCategory) => void;
  categoryCounts?: Record<string, number>;
  selectedMonth?: Date;
  onSelectMonth?: (date: Date) => void;
  petName?: string;
  isPremium?: boolean;
  onUpgradePress?: () => void;
  scrollable?: boolean;
  contentBottomPadding?: number;
  refreshControl?: React.ReactElement<RefreshControlProps>;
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
        color: '#2D9D6E',
        bg: '#D9F2E6',
        label: 'Vaccine',
      };
    case 'medicine':
      return {
        icon: 'pill',
        color: '#2D9D6E',
        bg: '#D9F2E6',
        label: 'Medicine',
      };
    case 'grooming':
      return {
        icon: 'content-cut',
        color: '#2D9D6E',
        bg: '#D9F2E6',
        label: 'Grooming',
      };
    default:
      return {
        icon: 'medical-bag',
        color: '#2D9D6E',
        bg: '#D9F2E6',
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
  selectedMonth,
  onSelectMonth,
  petName = 'your pet',
  isPremium = true,
  onUpgradePress,
  scrollable = false,
  contentBottomPadding = Spacing.lg,
  refreshControl,
}: HealthTimelineSectionProps) {
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>({});
  const [monthPickerVisible, setMonthPickerVisible] = React.useState(false);
  const activeMonthDate = selectedMonth ?? new Date();
  const [pickerYear, setPickerYear] = React.useState(() => activeMonthDate.getFullYear());

  React.useEffect(() => {
    if (monthPickerVisible) {
      setPickerYear(activeMonthDate.getFullYear());
    }
  }, [monthPickerVisible, activeMonthDate]);

  const monthLabel = React.useMemo(() => {
    return activeMonthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [activeMonthDate]);

  const filteredEvents = React.useMemo(() => {
    if (selectedCategory === 'all') return timeline;
    return timeline.filter((e) => e.category === selectedCategory);
  }, [timeline, selectedCategory]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const useScrollable = scrollable && filteredEvents.length > 0;

  const timelineBody =
    filteredEvents.length === 0 ? (
      <View style={styles.emptyCard}>
        <MascotView mascot="journal" size={96} />
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.emptyTitle}>
          No Clinical Records Found
        </AppText>
        <AppText variant="caption" color="#8A8178" style={styles.emptySubtitle}>
          {selectedCategory === 'all'
            ? `No vaccination, medicine, or grooming records for ${petName} in ${monthLabel}.`
            : `No ${selectedCategory} records for ${petName} in ${monthLabel}.`}
        </AppText>
      </View>
    ) : (
      <View style={styles.timelineList}>
        {(isPremium ? filteredEvents : filteredEvents.slice(0, 3)).map((item, index) => {
          const itemKey = String(item.id || index);
          const cfg = getCategoryConfig(item.category);
          const sStyle = getStatusStyle(item.status);
          const isExpanded = Boolean(expandedIds[itemKey]);
          const hasNotes = Boolean(item.notes || item.description || item.dose || item.administeredBy);
          const dateObj = new Date(item.date);
          const dateStr = !isNaN(dateObj.getTime())
            ? dateObj.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Recent';

          return (
            <View key={itemKey} style={styles.timelineItem}>
              {/* Left Connector Line & Icon Node */}
              <View style={styles.leftColumn}>
                <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
                  <MaterialCommunityIcons name={cfg.icon as any} size={15} color={cfg.color} />
                </View>
                {index < filteredEvents.length - 1 && <View style={styles.verticalLine} />}
              </View>

              {/* Right Event Card */}
              <TouchableOpacity
                activeOpacity={hasNotes ? 0.75 : 1}
                onPress={() => hasNotes && toggleExpand(itemKey)}
                disabled={!hasNotes}
                style={styles.cardContent}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.titleArea}>
                    <AppText variant="body" weight="700" color="#2B2A28" numberOfLines={isExpanded ? 3 : 1} style={styles.recordTitle}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color="#8A8178" style={styles.dateLabel}>
                      {dateStr} • {cfg.label}
                    </AppText>
                  </View>

                  <View style={styles.rightMeta}>
                    <View style={[styles.statusBadge, { backgroundColor: sStyle.bg }]}>
                      <AppText variant="caption" weight="700" color={sStyle.text} style={styles.statusText}>
                        {sStyle.label}
                      </AppText>
                    </View>
                    {hasNotes ? (
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={14}
                        color="#8A8178"
                      />
                    ) : null}
                  </View>
                </View>

                {/* Dose / Administration info */}
                {item.dose ? (
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="information-outline" size={12} color="#2D9D6E" />
                    <AppText variant="caption" weight="700" color="#2D9D6E" style={styles.detailText}>
                      Dose: {item.dose}
                    </AppText>
                  </View>
                ) : null}

                {/* Notes / Description */}
                {item.notes ? (
                  <AppText
                    variant="caption"
                    color="#5F5B54"
                    style={styles.notesText}
                    numberOfLines={isExpanded ? undefined : 2}
                  >
                    {item.notes}
                  </AppText>
                ) : item.description ? (
                  <AppText
                    variant="caption"
                    color="#5F5B54"
                    style={styles.notesText}
                    numberOfLines={isExpanded ? undefined : 2}
                  >
                    {item.description}
                  </AppText>
                ) : null}

                {/* Administered by */}
                {item.administeredBy && isExpanded ? (
                  <AppText variant="caption" color="#8A8178" style={styles.adminText}>
                    Recorded by: {item.administeredBy}
                  </AppText>
                ) : null}
              </TouchableOpacity>
            </View>
          );
        })}

        {!isPremium && filteredEvents.length > 3 ? (
          <TouchableOpacity
            style={styles.blurredGateWrap}
            onPress={onUpgradePress}
            activeOpacity={0.85}
          >
            <View style={styles.blurredPreviewRows} pointerEvents="none">
              {filteredEvents.slice(3, 5).map((item, i) => (
                <View key={`locked-${item.id}-${i}`} style={styles.blurredRow}>
                  <View style={styles.blurredDot} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={[styles.blurredBar, { width: i === 0 ? '68%' : '54%' }]} />
                    <View style={[styles.blurredBarSub, { width: '40%' }]} />
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.blurredOverlay}>
              <View style={styles.blurredPill}>
                <Ionicons name="lock-closed" size={14} color="#2F6B4F" />
                <AppText variant="caption" weight="700" color="#2F6B4F">
                  {`Unlock ${filteredEvents.length - 3} more record${filteredEvents.length - 3 === 1 ? '' : 's'} · Upgrade to Pro`}
                </AppText>
              </View>
            </View>
          </TouchableOpacity>
        ) : null}
      </View>
    );

  return (
    <View style={useScrollable ? styles.containerScrollable : styles.container}>
      {/* Section Header with Tappable Month Dropdown */}
      <View style={styles.headerRow}>
        <AppText variant="h3" weight="700" color="#2B2A28" style={styles.sectionTitleText}>
          Clinical Care & History
        </AppText>
        {selectedMonth ? (
          <TouchableOpacity
            style={styles.monthDropdownBtn}
            activeOpacity={0.7}
            onPress={() => setMonthPickerVisible(true)}
            accessibilityLabel="Select month and year"
          >
            <AppText variant="bodySmall" weight="700" color="#2D9D6E" style={styles.monthDropdownText}>
              {monthLabel}
            </AppText>
            <Ionicons name="chevron-down" size={14} color="#2D9D6E" />
          </TouchableOpacity>
        ) : (
          <AppText variant="caption" weight="600" color="#8A8178">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'record' : 'records'}
          </AppText>
        )}
      </View>

      {/* Filter Chips Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsBar}
        contentContainerStyle={styles.chipsScroll}
      >
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = selectedCategory === chip.id;
          const count = categoryCounts ? categoryCounts[chip.id] ?? 0 : undefined;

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
                color={isSelected ? '#2D9D6E' : '#8A8178'}
              />
              <AppText
                variant="caption"
                weight={isSelected ? '700' : '500'}
                color={isSelected ? '#2D9D6E' : '#6B6257'}
                style={styles.chipText}
              >
                {chip.label}
                {count !== undefined ? ` (${count})` : ''}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {useScrollable ? (
        <ScrollView
          style={styles.innerScroll}
          contentContainerStyle={{ paddingBottom: contentBottomPadding }}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {timelineBody}
        </ScrollView>
      ) : (
        timelineBody
      )}

      {/* Month & Year Picker Modal */}
      <Modal
        visible={monthPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setMonthPickerVisible(false)} />
          <View style={styles.pickerCard}>
            <View style={styles.pickerYearRow}>
              <TouchableOpacity
                style={styles.yearArrowBtn}
                onPress={() => setPickerYear((y) => y - 1)}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={18} color="#2B2A28" />
              </TouchableOpacity>
              <AppText variant="h3" weight="800" color="#2B2A28">
                {pickerYear}
              </AppText>
              <TouchableOpacity
                style={styles.yearArrowBtn}
                onPress={() => setPickerYear((y) => y + 1)}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-forward" size={18} color="#2B2A28" />
              </TouchableOpacity>
            </View>

            <View style={styles.monthGrid}>
              {MONTH_NAMES.map((name, idx) => {
                const isSelectedMonth =
                  pickerYear === activeMonthDate.getFullYear() && idx === activeMonthDate.getMonth();
                return (
                  <TouchableOpacity
                    key={name}
                    style={[styles.monthGridCell, isSelectedMonth && styles.monthGridCellActive]}
                    activeOpacity={0.75}
                    onPress={() => {
                      onSelectMonth?.(new Date(pickerYear, idx, 1));
                      setMonthPickerVisible(false);
                    }}
                  >
                    <AppText
                      variant="bodySmall"
                      weight={isSelectedMonth ? '800' : '600'}
                      color={isSelectedMonth ? '#FFFFFF' : '#2B2A28'}
                    >
                      {name}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.xs,
  },
  containerScrollable: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
  },
  innerScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitleText: {
    fontSize: 17,
  },
  monthDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  monthDropdownText: {
    fontSize: 13.5,
  },
  countBadge: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  chipsBar: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: Spacing.sm,
  },
  chipsScroll: {
    gap: 6,
    paddingBottom: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    gap: 5,
  },
  chipActive: {
    backgroundColor: '#D9F2E6',
  },
  chipText: {
    fontSize: 12,
  },
  timelineList: {
    marginTop: Spacing.xs,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
  },
  leftColumn: {
    alignItems: 'center',
    width: 34,
    marginRight: Spacing.sm + 2,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
    paddingBottom: 14,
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
  recordTitle: {
    fontSize: 14.5,
  },
  dateLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 10.5,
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
    fontSize: 13,
    lineHeight: 18,
  },
  adminText: {
    fontSize: 11,
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: 'transparent',
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: Spacing.md,
  },
  pickerYearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  yearArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  monthGridCell: {
    width: '31.5%',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGridCellActive: {
    backgroundColor: '#2D9D6E',
  },
  blurredGateWrap: {
    position: 'relative',
    marginTop: 4,
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 96,
    justifyContent: 'center',
  },
  blurredPreviewRows: {
    opacity: 0.25,
    paddingVertical: 8,
    gap: 10,
  },
  blurredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  blurredDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#B9AFA2',
  },
  blurredBar: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#A39A8E',
  },
  blurredBarSub: {
    height: 9,
    borderRadius: 5,
    backgroundColor: '#C5BBAE',
  },
  blurredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(237, 242, 234, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  blurredPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
  },
});
