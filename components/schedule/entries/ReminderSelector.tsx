import React, { useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useThemeColor } from '@/hooks/use-theme-color';
import type { ReminderTiming } from '@/lib/schedule/types';

const PRESET_MINUTES = [5, 10, 15, 30] as const;

interface ReminderSelectorProps {
  enabled: boolean;
  minutes: number;
  timing: ReminderTiming;
  onToggle: (enabled: boolean) => void;
  onChangeMinutes: (minutes: number) => void;
  onChangeTiming: (timing: ReminderTiming) => void;
  label?: string;
  accentColor?: string;
}

export function ReminderSelector({
  enabled,
  minutes,
  timing,
  onToggle,
  onChangeMinutes,
  onChangeTiming,
  label = 'Reminder',
  accentColor = '#1B4D3E',
}: ReminderSelectorProps) {
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const surfaceColor = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');

  const isPreset = PRESET_MINUTES.includes(minutes as any);
  const [customMode, setCustomMode] = useState(!isPreset);
  const [customText, setCustomText] = useState(!isPreset ? String(minutes) : '');

  const handleSelectPreset = (preset: number) => {
    setCustomMode(false);
    setCustomText('');
    onChangeMinutes(preset);
  };

  const handleSelectCustom = () => {
    setCustomMode(true);
    setCustomText(String(minutes > 0 ? minutes : 5));
  };

  const handleCustomChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setCustomText(cleaned);
    const parsed = parseInt(cleaned, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 1440) {
      onChangeMinutes(parsed);
    }
  };

  const handleCustomBlur = () => {
    const parsed = parseInt(customText, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setCustomText('5');
      onChangeMinutes(5);
    } else if (parsed > 1440) {
      setCustomText('1440');
      onChangeMinutes(1440);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toggleRow}>
        <View style={styles.labelGroup}>
          <Text style={[styles.label, { color: textColor }]}>{label}</Text>
          <Text style={[styles.sublabel, { color: mutedColor }]}>
            {enabled
              ? `${minutes} min ${timing} scheduled time`
              : 'Exact time notification is always on'}
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={onToggle}
          trackColor={{ false: '#D1D5DB', true: accentColor }}
          thumbColor="#FFFFFF"
        />
      </View>

      {enabled && (
        <View style={[styles.optionsBox, { backgroundColor: surfaceColor, borderColor }]}>
          <View style={styles.presetsRow}>
            {PRESET_MINUTES.map((preset) => {
              const active = !customMode && minutes === preset;
              return (
                <TouchableOpacity
                  key={preset}
                  style={[
                    styles.chip,
                    { borderColor },
                    active && { backgroundColor: accentColor, borderColor: accentColor },
                  ]}
                  onPress={() => handleSelectPreset(preset)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : textColor }]}>
                    {preset}m
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[
                styles.chip,
                { borderColor },
                customMode && { backgroundColor: accentColor, borderColor: accentColor },
              ]}
              onPress={handleSelectCustom}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, { color: customMode ? '#FFFFFF' : textColor }]}>
                Custom
              </Text>
            </TouchableOpacity>
          </View>

          {customMode && (
            <View style={styles.customRow}>
              <TextInput
                style={[styles.customInput, { color: textColor, borderColor }]}
                value={customText}
                onChangeText={handleCustomChange}
                onBlur={handleCustomBlur}
                keyboardType="number-pad"
                placeholder="Minutes (1-1440)"
                placeholderTextColor={mutedColor}
                maxLength={4}
              />
              <Text style={[styles.customUnit, { color: mutedColor }]}>minutes</Text>
            </View>
          )}

          <View style={[styles.timingPill, { borderColor }]}>
            {(['before', 'after'] as const).map((option) => {
              const active = timing === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.timingOption,
                    active && { backgroundColor: accentColor },
                  ]}
                  onPress={() => onChangeTiming(option)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.timingText,
                      { color: active ? '#FFFFFF' : textColor },
                    ]}
                  >
                    {option === 'before' ? 'Before' : 'After'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    gap: 8,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  labelGroup: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  sublabel: {
    fontSize: 12,
    marginTop: 2,
  },
  optionsBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    minWidth: 90,
  },
  customUnit: {
    fontSize: 13,
  },
  timingPill: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  timingOption: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timingText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
