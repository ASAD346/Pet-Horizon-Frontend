import React, { useState } from 'react';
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
import type { DelegationTask } from '@/types/delegation';

interface CompleteTaskModalProps {
  visible: boolean;
  task: DelegationTask | null;
  onClose: () => void;
  onComplete: (walkMetrics?: { durationMinutes: number; distanceKm: number }, notes?: string) => void;
  completing?: boolean;
}

export function CompleteTaskModal({
  visible,
  task,
  onClose,
  onComplete,
  completing = false,
}: CompleteTaskModalProps) {
  const [duration, setDuration] = useState('25');
  const [distance, setDistance] = useState('1.5');
  const [notes, setNotes] = useState('');

  if (!task) return null;

  const isWalk = task.category === 'walk';

  const handleComplete = () => {
    if (isWalk) {
      onComplete(
        {
          durationMinutes: Number(duration) || 0,
          distanceKm: Number(distance) || 0,
        },
        notes.trim()
      );
    } else {
      onComplete(undefined, notes.trim());
    }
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
              <Ionicons name="checkmark-done" size={22} color="#2D9D6E" />
            </View>
            <View style={styles.headerTitles}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Complete Chore
              </AppText>
              <AppText variant="caption" color="#8A8178">
                “{task.title || task.category}” for your pet
              </AppText>
            </View>
          </View>

          {isWalk ? (
            <View style={styles.walkInputsContainer}>
              <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionLabel}>
                Walk activity metrics
              </AppText>
              <View style={styles.walkRow}>
                <View style={styles.inputBox}>
                  <AppText variant="caption" color="#8A8178">
                    Duration (minutes)
                  </AppText>
                  <TextInput
                    style={styles.numberInput}
                    keyboardType="numeric"
                    value={duration}
                    onChangeText={setDuration}
                  />
                </View>

                <View style={styles.inputBox}>
                  <AppText variant="caption" color="#8A8178">
                    Distance (km)
                  </AppText>
                  <TextInput
                    style={styles.numberInput}
                    keyboardType="decimal-pad"
                    value={distance}
                    onChangeText={setDistance}
                  />
                </View>
              </View>
            </View>
          ) : null}

          {/* Notes */}
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionLabel}>
            Notes / observations (optional)
          </AppText>
          <TextInput
            style={styles.textInput}
            placeholder={isWalk ? "e.g., Milo enjoyed walking near the park!" : "e.g., Ate full breakfast eagerly."}
            placeholderTextColor="#B9AFA2"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={120}
          />

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
              <AppText variant="bodySmall" weight="500" color="#8A8178">
                Cancel
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.completeBtn, completing && styles.btnDisabled]}
              onPress={handleComplete}
              activeOpacity={0.8}
              disabled={completing}
            >
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
              <AppText variant="bodySmall" weight="600" color="#FFFFFF">
                {completing ? 'Recording...' : 'Mark as Done'}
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
  sectionLabel: {
    marginTop: 4,
    fontSize: 11,
  },
  walkInputsContainer: {
    gap: Spacing.xs,
    marginTop: 2,
  },
  walkRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  inputBox: {
    flex: 1,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
  },
  numberInput: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2B2A28',
    marginTop: 2,
  },
  textInput: {
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#D8CDBC',
    paddingHorizontal: 2,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2B2A28',
    minHeight: 64,
    textAlignVertical: 'top',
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
  completeBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2D9D6E',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
