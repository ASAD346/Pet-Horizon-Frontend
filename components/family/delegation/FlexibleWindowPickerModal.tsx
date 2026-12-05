import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { DelegationTask, TimeWindowConfig, TimingMode, WindowPreset } from '@/types/delegation';

interface FlexibleWindowPickerModalProps {
  visible: boolean;
  task: DelegationTask | null;
  onClose: () => void;
  onSave: (timingMode: TimingMode, exactTime: string, window: TimeWindowConfig) => void;
  saving?: boolean;
}

const PRESETS: Array<{
  id: WindowPreset;
  title: string;
  startTime: string;
  endTime: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
}> = [
  {
    id: 'morning',
    title: 'Morning Window',
    startTime: '07:00',
    endTime: '10:00',
    desc: '7:00 AM â€“ 10:00 AM',
    icon: 'sunny-outline',
    color: '#E65100',
    bg: '#FFF3E0',
  },
  {
    id: 'lunch',
    title: 'Around Lunchtime',
    startTime: '11:30',
    endTime: '14:00',
    desc: '11:30 AM â€“ 2:00 PM',
    icon: 'restaurant-outline',
    color: '#D8C8A8',
    bg: '#FFF8E1',
  },
  {
    id: 'afternoon',
    title: 'Afternoon Play / Walk',
    startTime: '14:00',
    endTime: '17:00',
    desc: '2:00 PM â€“ 5:00 PM',
    icon: 'paw-outline',
    color: '#2D9D6E',
    bg: '#D9F2E6',
  },
  {
    id: 'evening',
    title: 'Evening Routine',
    startTime: '17:00',
    endTime: '20:00',
    desc: '5:00 PM â€“ 8:00 PM',
    icon: 'partly-sunny-outline',
    color: '#1565C0',
    bg: '#E3F2FD',
  },
  {
    id: 'night',
    title: 'Night Care',
    startTime: '20:00',
    endTime: '23:00',
    desc: '8:00 PM â€“ 11:00 PM',
    icon: 'moon-outline',
    color: '#6A1B9A',
    bg: '#F3E5F5',
  },
];

export function FlexibleWindowPickerModal({
  visible,
  task,
  onClose,
  onSave,
  saving = false,
}: FlexibleWindowPickerModalProps) {
  const [mode, setMode] = useState<TimingMode>('window');
  const [selectedPreset, setSelectedPreset] = useState<WindowPreset>('lunch');
  const [startTime, setStartTime] = useState('11:30');
  const [endTime, setEndTime] = useState('14:00');
  const [exactTime, setExactTime] = useState('08:00');

  useEffect(() => {
    if (task) {
      setMode(task.timingMode || 'window');
      setExactTime(task.exactTime || '08:00');
      if (task.window?.preset) {
        setSelectedPreset(task.window.preset);
        setStartTime(task.window.startTime || '11:30');
        setEndTime(task.window.endTime || '14:00');
      }
    }
  }, [task]);

  if (!task) return null;

  const handleSelectPreset = (p: typeof PRESETS[0]) => {
    setSelectedPreset(p.id);
    setStartTime(p.startTime);
    setEndTime(p.endTime);
  };

  const handleSave = () => {
    onSave(mode, exactTime, {
      preset: mode === 'window' ? selectedPreset : '',
      startTime: mode === 'window' ? startTime : '',
      endTime: mode === 'window' ? endTime : '',
      earlyAllowedMinutes: 45,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.dismissOverlay} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheetContainer}>
          <View style={styles.grabber} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="time-outline" size={20} color="#2D9D6E" />
            </View>
            <View style={styles.headerTitles}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Chore Timing Window
              </AppText>
              <AppText variant="caption" color="#8A8178">
                Switch between exact clock times and relaxed fuzzy windows
              </AppText>
            </View>
          </View>

          {/* Mode Segment Switcher */}
          <View style={styles.modeTabs}>
            <TouchableOpacity
              style={[styles.modeTab, mode === 'window' && styles.modeTabActive]}
              onPress={() => setMode('window')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="hourglass-outline"
                size={14}
                color={mode === 'window' ? '#2D9D6E' : '#8A8178'}
              />
              <AppText
                variant="bodySmall"
                weight={mode === 'window' ? '700' : '500'}
                color={mode === 'window' ? '#2D9D6E' : '#8A8178'}
              >
                Flexible Window
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeTab, mode === 'exact' && styles.modeTabActive]}
              onPress={() => setMode('exact')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="alarm-outline"
                size={14}
                color={mode === 'exact' ? '#2D9D6E' : '#8A8178'}
              />
              <AppText
                variant="bodySmall"
                weight={mode === 'exact' ? '700' : '500'}
                color={mode === 'exact' ? '#2D9D6E' : '#8A8178'}
              >
                Exact Time
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Window Presets List */}
          {mode === 'window' ? (
            <ScrollView style={styles.presetsList} showsVerticalScrollIndicator={false}>
              <AppText variant="caption" color="#8A8178" style={styles.helperText}>
                Choose a time window. Family caretakers can complete this chore anytime within the window without triggering late alerts.
              </AppText>

              {PRESETS.map((p) => {
                const isSelected = selectedPreset === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.presetRow}
                    onPress={() => handleSelectPreset(p)}
                    activeOpacity={0.75}
                  >
                    <View style={styles.presetIconWrap}>
                      <Ionicons name={p.icon} size={18} color={isSelected ? '#2D9D6E' : '#8A8178'} />
                    </View>
                    <View style={styles.presetTextWrap}>
                      <AppText
                        variant="bodySmall"
                        weight={isSelected ? '700' : '600'}
                        color={isSelected ? '#2D9D6E' : '#2B2A28'}
                      >
                        {p.title}
                      </AppText>
                      <AppText variant="caption" color="#8A8178">
                        {p.desc}
                      </AppText>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={22} color="#2D9D6E" />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.exactModeContainer}>
              <AppText variant="caption" color="#8A8178" style={{ textAlign: 'center' }}>
                Set a specific clock time for this chore (ideal for medications or strict veterinary diets).
              </AppText>
              <View style={styles.exactTimeChip}>
                <Ionicons name="time-outline" size={20} color="#2D9D6E" />
                <AppText variant="h2" weight="700" color="#2D9D6E">
                  {exactTime}
                </AppText>
              </View>
            </View>
          )}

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
                {saving ? 'Saving...' : 'Apply Window'}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
    maxHeight: '82%',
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
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(45, 157, 110, 0.06)',
    borderRadius: 12,
    padding: 3,
    marginTop: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  modeTabActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  presetsList: {
    maxHeight: 280,
    marginTop: 4,
  },
  helperText: {
    marginBottom: Spacing.sm,
    lineHeight: 16,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
  },
  presetRowSelected: {
    backgroundColor: 'transparent',
  },
  presetIconWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetTextWrap: {
    flex: 1,
  },
  exactModeContainer: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.md,
  },
  exactTimeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 0,
    paddingVertical: 14,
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
    backgroundColor: '#2D9D6E',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
