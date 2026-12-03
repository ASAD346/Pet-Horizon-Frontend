import React from 'react';
import { View, Switch, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { HomeTheme, Palette } from '@/constants/theme';
import { scheduleFieldStyles } from './scheduleStyles';
import { type ScheduleSectionTheme } from './scheduleTheme';
import { useAuth } from '@/hooks/useAuth';

interface ScheduleSectionCardProps {
  section: ScheduleSectionTheme;
  onAddPress?: () => void;
  canEdit?: boolean;
  children?: React.ReactNode;
}

export function ScheduleSectionCard({
  section,
  onAddPress,
  canEdit = true,
  children,
}: ScheduleSectionCardProps) {
  const { user } = useAuth();
  const isPremium = user?.premiumStatus === 'premium';
  const brandColor = isPremium ? Palette.premium.emerald : Palette.success;
  const brandBg = isPremium ? Palette.premium.emeraldLight : Palette.successLight;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconWrap, { backgroundColor: brandBg }]}>
          <MaterialCommunityIcons name={section.icon} size={17} color={brandColor} />
        </View>
        <View style={styles.titleBlock}>
          <AppText variant="bodySmall" weight="700" color="#2B2A28">
            {section.title}
          </AppText>
        </View>
      </View>
      {children ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBody: {
    backgroundColor: 'transparent',
  },
  titleBlock: {
    flex: 1,
  },
  headerAddBtn: {
    padding: 6,
    marginRight: 8,
  },
  disabledHint: {
    marginTop: 2,
    fontSize: 11,
  },
});

