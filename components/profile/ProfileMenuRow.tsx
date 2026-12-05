import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebounce';

interface ProfileMenuRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  onPress: () => void;
  iconColor?: string;
  iconBg?: string;
}

export function ProfileMenuRow({
  icon,
  title,
  subtitle,
  onPress,
  iconColor = '#2D9D6E',
  iconBg = 'rgba(46, 125, 50, 0.08)',
}: ProfileMenuRowProps) {
  const debouncedPress = useDebouncedCallback(onPress, 600);

  return (
    <TouchableOpacity style={styles.row} onPress={debouncedPress} activeOpacity={0.7}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={19} color={iconColor} />
      </View>
      <View style={styles.textBlock}>
        <AppText variant="body" weight="600" color="#2B2A28">
          {title}
        </AppText>
        <AppText variant="caption" color="#8A8178">
          {subtitle}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#B9AFA2" />
    </TouchableOpacity>
  );
}


interface ProfileMenuSectionProps {
  title: string;
  children: React.ReactNode;
}

export function ProfileMenuSection({ title, children }: ProfileMenuSectionProps) {
  return (
    <View style={styles.section}>
      <AppText variant="bodySmall" weight="600" color="#8A8178" style={styles.sectionTitle}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  iconWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm + 2,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
