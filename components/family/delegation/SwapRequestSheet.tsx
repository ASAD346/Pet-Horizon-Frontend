import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { DelegationTask, FamilyCaretaker } from '@/types/delegation';
import { resolveMediaUrl } from '@/lib/mediaUrl';

interface SwapRequestSheetProps {
  visible: boolean;
  task: DelegationTask | null;
  caretakers: FamilyCaretaker[];
  currentUserId?: string;
  onClose: () => void;
  onSubmit: (targetUserId: string | null, note: string) => void;
  submitting?: boolean;
}

export function SwapRequestSheet({
  visible,
  task,
  caretakers,
  currentUserId,
  onClose,
  onSubmit,
  submitting = false,
}: SwapRequestSheetProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  if (!task) return null;

  const eligibleCaretakers = caretakers.filter((c) => c.userId !== currentUserId);

  const handleSubmit = () => {
    onSubmit(selectedTargetId, note.trim());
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
              <Ionicons name="swap-horizontal" size={20} color="#1E4D35" />
            </View>
            <View style={styles.headerTitles}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Request Chore Swap
              </AppText>
              <AppText variant="caption" color="#8A8178">
                For “{task.title || task.category}” ({task.timingMode === 'window' ? `${task.window?.startTime} – ${task.window?.endTime}` : task.exactTime})
              </AppText>
            </View>
          </View>

          {/* Target Selection */}
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionLabel}>
            Who should cover this?
          </AppText>

          {/* Open Call Option */}
          <TouchableOpacity
            style={styles.broadcastOption}
            onPress={() => setSelectedTargetId(null)}
            activeOpacity={0.8}
          >
            <View style={styles.broadcastIcon}>
              <Ionicons
                name="megaphone-outline"
                size={18}
                color="#8A8178"
              />
            </View>
            <View style={styles.broadcastTextWrap}>
              <AppText
                variant="bodySmall"
                weight="600"
                color={selectedTargetId === null ? '#1E4D35' : '#2B2A28'}
              >
                Ask Everyone in Family (Open Call)
              </AppText>
              <AppText variant="caption" color="#8A8178">
                First caretaker to accept takes over the chore
              </AppText>
            </View>
            {selectedTargetId === null ? (
              <Ionicons name="checkmark-circle" size={22} color="#1E4D35" />
            ) : null}
          </TouchableOpacity>

          {/* Specific Caretaker Carousel */}
          {eligibleCaretakers.length > 0 ? (
            <>
              <AppText variant="caption" weight="500" color="#8A8178" style={styles.subLabel}>
                Or ask a specific family member:
              </AppText>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.memberCarousel}
              >
                {eligibleCaretakers.map((member) => {
                  const isSelected = selectedTargetId === member.userId;
                  const media = resolveMediaUrl(member.avatarUrl);

                  return (
                    <TouchableOpacity
                      key={member.userId}
                      style={styles.memberItem}
                      onPress={() => setSelectedTargetId(member.userId)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.avatarWrap}>
                        {media ? (
                          <Image source={{ uri: media }} style={styles.avatarImg} contentFit="cover" />
                        ) : (
                          <View style={styles.avatarFallback}>
                            <AppText variant="bodySmall" weight="700" color="#1E4D35">
                              {member.name.charAt(0).toUpperCase()}
                            </AppText>
                          </View>
                        )}
                        {isSelected ? (
                          <View style={styles.checkBadge}>
                            <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
                      <AppText
                        variant="caption"
                        weight={isSelected ? '700' : '500'}
                        color={isSelected ? '#1E4D35' : '#6B6257'}
                        numberOfLines={1}
                        style={styles.memberName}
                      >
                        {member.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          {/* Optional Note */}
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.sectionLabel}>
            Optional note for the family
          </AppText>
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Stuck at work until 3pm, can someone handle lunch?"
            placeholderTextColor="#B9AFA2"
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={140}
          />

          {/* Accountability Notice */}
          <View style={styles.accountabilityCard}>
            <Ionicons name="shield-checkmark-outline" size={15} color="#8A8178" />
            <AppText variant="caption" color="#8A8178" style={styles.accountabilityText}>
              You remain the assigned caretaker until another member accepts.
            </AppText>
          </View>

          {/* Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
              <AppText variant="bodySmall" weight="500" color="#8A8178">
                Cancel
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.btnDisabled]}
              onPress={handleSubmit}
              activeOpacity={0.8}
              disabled={submitting}
            >
              <Ionicons name="paper-plane" size={15} color="#FFFFFF" />
              <AppText variant="bodySmall" weight="600" color="#FFFFFF">
                {submitting ? 'Sending...' : 'Send Swap Request'}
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
  subLabel: {
    marginTop: 2,
  },
  broadcastOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
    gap: Spacing.sm,
  },
  broadcastOptionSelected: {
    backgroundColor: 'transparent',
  },
  broadcastIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  broadcastIconSelected: {
    backgroundColor: 'transparent',
  },
  broadcastTextWrap: {
    flex: 1,
  },
  memberCarousel: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  memberItem: {
    alignItems: 'center',
    width: 68,
    padding: 4,
  },
  memberItemSelected: {
    backgroundColor: 'transparent',
  },
  avatarWrap: {
    position: 'relative',
    width: 46,
    height: 46,
    borderRadius: 23,
    marginBottom: 4,
  },
  avatarImg: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#1E4D35',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFDF9',
  },
  memberName: {
    textAlign: 'center',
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
  accountabilityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 4,
    marginTop: 2,
  },
  accountabilityText: {
    flex: 1,
    lineHeight: 16,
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
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1E4D35',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
