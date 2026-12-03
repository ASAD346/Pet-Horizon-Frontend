import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { FamilyGoalStats } from '@/types/delegation';

interface EditGoalsModalProps {
  visible: boolean;
  stats: FamilyGoalStats | null;
  onClose: () => void;
  onSave: (goals: { weeklyTargetMinutes: number; weeklyTargetKm: number; dailyMinimumWalkCount: number }) => void;
  saving?: boolean;
}

export function EditGoalsModal({
  visible,
  stats,
  onClose,
  onSave,
  saving = false,
}: EditGoalsModalProps) {
  const [weeklyMinutes, setWeeklyMinutes] = useState('150');
  const [weeklyKm, setWeeklyKm] = useState('10');
  const [dailyWalks, setDailyWalks] = useState('2');

  useEffect(() => {
    if (stats?.walkingGoal) {
      setWeeklyMinutes(String(stats.walkingGoal.weeklyTargetMinutes || 150));
      setWeeklyKm(String(stats.walkingGoal.weeklyTargetKm || 10));
      setDailyWalks(String(stats.walkingGoal.dailyMinimumWalkCount || 2));
    }
  }, [stats]);

  const handleSave = () => {
    onSave({
      weeklyTargetMinutes: Number(weeklyMinutes) || 150,
      weeklyTargetKm: Number(weeklyKm) || 10,
      dailyMinimumWalkCount: Number(dailyWalks) || 2,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <TouchableOpacity style={styles.dismissOverlay} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheetContainer}>
          <View style={styles.grabber} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="trophy-outline" size={20} color="#1E4D35" />
            </View>
            <View style={styles.headerTitles}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Household Walking Goals
              </AppText>
              <AppText variant="caption" color="#8A8178">
                Customize weekly activity targets for your care circle
              </AppText>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <AppText variant="caption" weight="500" color="#8A8178" style={styles.inputLabel}>
              Weekly walking target (minutes)
            </AppText>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={weeklyMinutes}
              onChangeText={setWeeklyMinutes}
            />
          </View>

          <View style={styles.inputGroup}>
            <AppText variant="caption" weight="500" color="#8A8178" style={styles.inputLabel}>
              Weekly target distance (km)
            </AppText>
            <TextInput
              style={styles.input}
              keyboardType="decimal-pad"
              value={weeklyKm}
              onChangeText={setWeeklyKm}
            />
          </View>

          <View style={styles.inputGroup}>
            <AppText variant="caption" weight="500" color="#8A8178" style={styles.inputLabel}>
              Daily minimum walks count
            </AppText>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={dailyWalks}
              onChangeText={setDailyWalks}
            />
          </View>

          {/* Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
              <AppText variant="bodySmall" weight="500" color="#8A8178">
                Cancel
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.btnDisabled]}
              onPress={handleSave}
              activeOpacity={0.8}
              disabled={saving}
            >
              <AppText variant="bodySmall" weight="600" color="#FFFFFF">
                {saving ? 'Saving...' : 'Save Goals'}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.38)',
    justifyContent: 'flex-end',
  },
  dismissOverlay: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
    gap: Spacing.sm,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E6DCCD',
    alignSelf: 'center',
    marginBottom: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  iconCircle: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  inputGroup: {
    gap: 4,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 11,
  },
  input: {
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
    paddingHorizontal: 2,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '600',
    color: '#2B2A28',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1E4D35',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
