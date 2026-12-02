import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppText } from '../ui/AppText';
import { QUICK_ACTION_MODULES } from '@/lib/pet/petPermissionAccess';
import type { AppModuleId } from '@/lib/pet/petPermissionAccess';
import { Spacing } from '../../constants/theme';

type ActionIcon = 'silverware-fork-knife' | 'paw' | 'pill' | 'content-cut' | 'needle';

interface ActionItem {
  label: string;
  displayLabel: string;
  icon: ActionIcon;
  gradient: readonly [string, string, ...string[]];
}

const ACTIONS: ActionItem[] = [
  { label: 'Log Food', displayLabel: 'Food', icon: 'silverware-fork-knife', gradient: ['#F9D08F', '#D98A3D'] },
  { label: 'Log Walk', displayLabel: 'Walk', icon: 'paw', gradient: ['#A9C9EC', '#4F7FB5'] },
  { label: 'Medicine', displayLabel: 'Meds', icon: 'pill', gradient: ['#CDB7E8', '#8663B5'] },
  { label: 'Grooming', displayLabel: 'Grooming', icon: 'content-cut', gradient: ['#9FD6C9', '#3F8B7E'] },
  { label: 'Vaccination', displayLabel: 'Vaccine', icon: 'needle', gradient: ['#ECB3C5', '#B25574'] },
];

interface QuickActionsSectionProps {
  onLogFoodPress?: () => void;
  onLogWalkPress?: () => void;
  onMedicinePress?: () => void;
  onGroomingPress?: () => void;
  onVaccinationPress?: () => void;
  groomingVisible?: boolean;
  walkingVisible?: boolean;
  canView?: (moduleId: AppModuleId) => boolean;
  canEdit?: (moduleId: AppModuleId) => boolean;
  isPremium?: boolean;
  onPermissionDenied?: (actionLabel: string) => void;
}

const ACTION_HANDLERS: Record<
  string,
  'onLogFoodPress' | 'onLogWalkPress' | 'onMedicinePress' | 'onGroomingPress' | 'onVaccinationPress'
> = {
  'Log Food': 'onLogFoodPress',
  'Log Walk': 'onLogWalkPress',
  Medicine: 'onMedicinePress',
  Grooming: 'onGroomingPress',
  Vaccination: 'onVaccinationPress',
};

export const QuickActionsSection = React.memo(function QuickActionsSection({
  onLogFoodPress,
  onLogWalkPress,
  onMedicinePress,
  onGroomingPress,
  onVaccinationPress,
  groomingVisible = true,
  walkingVisible = true,
  canView,
}: QuickActionsSectionProps) {
  const handlers = {
    onLogFoodPress,
    onLogWalkPress,
    onMedicinePress,
    onGroomingPress,
    onVaccinationPress,
  };

  const visibleActions = ACTIONS.filter((action) => {
    if (action.label === 'Grooming' && !groomingVisible) return false;
    if (action.label === 'Log Walk' && !walkingVisible) return false;
    return true;
  });

  const lastPressRef = React.useRef<number>(0);

  const handlePress = (onPress?: () => void) => {
    const now = Date.now();
    if (now - lastPressRef.current < 500) return;
    lastPressRef.current = now;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  return (
    <View style={styles.section}>
      <AppText style={styles.sectionLabel} weight="600" color="#8A8178">
        Quick actions
      </AppText>

      <View style={styles.row}>
        {visibleActions.map((action) => {
          const handlerKey = ACTION_HANDLERS[action.label];
          const onPress = handlerKey ? handlers[handlerKey] : undefined;
          const moduleId = QUICK_ACTION_MODULES[action.label];
          const isDisabled = moduleId ? (canView ? !canView(moduleId) : false) : false;

          return (
            <TouchableOpacity
              key={action.label}
              activeOpacity={0.7}
              disabled={isDisabled}
              onPress={() => {
                if (!isDisabled) handlePress(onPress);
              }}
              style={[styles.action, isDisabled && styles.actionDisabled]}
            >
              <LinearGradient
                colors={isDisabled ? ['#E7E0D6', '#CFC6B9'] : action.gradient}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={styles.iconWrap}
              >
                <View style={styles.gloss} />
                <MaterialCommunityIcons name={action.icon} size={24} color="#FFFFFF" />
              </LinearGradient>
              <AppText
                style={styles.label}
                weight="600"
                color={isDisabled ? '#B3AAA0' : '#3B352F'}
                numberOfLines={1}
              >
                {action.displayLabel}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 2,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#2B241C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 6,
      },
      android: { elevation: 4 },
    }),
  },
  gloss: {
    position: 'absolute',
    top: 4,
    left: 10,
    right: 10,
    height: 15,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
  },
  label: {
    fontSize: 11.5,
    lineHeight: 14,
    textAlign: 'center',
  },
});
