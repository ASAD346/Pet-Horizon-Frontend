import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';

interface ScheduleEntrySummaryCardProps {
  title: string;
  subtitle: string;
  accentColor: string;
  accentBg: string;
  onPress?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
  readOnly?: boolean;
  isPremium?: boolean;
  iconName?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}

export function ScheduleEntrySummaryCard({
  title,
  subtitle,
  accentColor,
  accentBg,
  onPress,
  onEdit,
  onDelete,
  deleting,
  readOnly = false,
  isPremium = false,
  iconName = 'clock-outline',
}: ScheduleEntrySummaryCardProps) {
  const content = (
    <>
      <View style={[styles.iconWrap, { backgroundColor: accentBg }]}>
        <MaterialCommunityIcons name={iconName} size={20} color={accentColor} />
      </View>
      <View style={styles.body}>
        <AppText variant="bodySmall" weight="600" color="#2B2A28" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" color={HomeTheme.textMuted} numberOfLines={2}>
          {subtitle}
        </AppText>
      </View>
      {readOnly ? null : (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={(e) => {
              e.stopPropagation?.();
              onEdit();
            }}
            disabled={deleting}
            activeOpacity={0.85}
            accessibilityLabel="Edit schedule"
          >
            <Ionicons name="create-outline" size={18} color={accentColor} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={(e) => {
              e.stopPropagation?.();
              onDelete();
            }}
            disabled={deleting}
            activeOpacity={0.85}
            accessibilityLabel="Delete schedule"
          >
            <Ionicons name="trash-outline" size={18} color="#E53935" />
          </TouchableOpacity>
        </View>
      )}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={styles.card}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 2,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 4,
  },
  actionBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  editBtn: {},
  deleteBtn: {},
});
