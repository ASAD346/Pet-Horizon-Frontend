import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { Palette, Radius, Spacing } from '@/constants/theme';
import type { DelegationTask, FamilyCaretaker } from '@/types/delegation';
import { resolveMediaUrl } from '@/lib/mediaUrl';

interface AssignMemberModalProps {
  visible: boolean;
  task: DelegationTask | null;
  caretakers: FamilyCaretaker[];
  onClose: () => void;
  onAssign: (targetUserId: string | null) => void;
  assigning?: boolean;
}

export function AssignMemberModal({
  visible,
  task,
  caretakers,
  onClose,
  onAssign,
  assigning = false,
}: AssignMemberModalProps) {
  if (!task) return null;

  const currentAssignedId = task.assignment?.userId;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.dismissOverlay} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheetContainer}>
          <View style={styles.grabber} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-outline" size={20} color="#1E4D35" />
            </View>
            <View style={styles.headerTitles}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Assign Caretaker
              </AppText>
              <AppText variant="caption" color="#8A8178">
                Select who is accountable for “{task.title || task.category}”
              </AppText>
            </View>
          </View>

          <ScrollView style={styles.membersList} showsVerticalScrollIndicator={false}>
            {/* Unassign / Open to All option */}
            <TouchableOpacity
              style={[
                styles.memberRow,
                !currentAssignedId && styles.memberRowSelected,
              ]}
              onPress={() => onAssign(null)}
              activeOpacity={0.75}
              disabled={assigning}
            >
              <View style={styles.openIconWrap}>
                <Ionicons name="people-outline" size={18} color="#8A8178" />
              </View>
              <View style={styles.memberInfo}>
                <AppText variant="bodySmall" weight="600" color="#2B2A28">
                  Open to Family (Unassigned)
                </AppText>
                <AppText variant="caption" color="#8A8178">
                  Any family member can pick up and complete this chore
                </AppText>
              </View>
              {!currentAssignedId ? (
                <Ionicons name="checkmark-circle" size={22} color="#1E4D35" />
              ) : null}
            </TouchableOpacity>

            {/* Caretakers list */}
            {caretakers.map((member) => {
              const isSelected = currentAssignedId === member.userId;
              const media = resolveMediaUrl(member.avatarUrl);

              return (
                <TouchableOpacity
                  key={member.userId}
                  style={[
                    styles.memberRow,
                    isSelected && styles.memberRowSelected,
                  ]}
                  onPress={() => onAssign(member.userId)}
                  activeOpacity={0.75}
                  disabled={assigning}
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
                  </View>

                  <View style={styles.memberInfo}>
                    <View style={styles.nameRow}>
                      <AppText variant="bodySmall" weight="700" color="#2B2A28">
                        {member.name}
                      </AppText>
                      {member.isOwner ? (
                        <View style={styles.ownerChip}>
                          <AppText variant="caption" weight="500" color="#8A8178" style={{ fontSize: 10 }}>
                            Owner
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="caption" color="#8A8178">
                      {member.email}
                    </AppText>
                  </View>

                  {isSelected ? (
                    <Ionicons name="checkmark-circle" size={22} color="#1E4D35" />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <AppText variant="bodySmall" weight="500" color="#8A8178">
              Close
            </AppText>
          </TouchableOpacity>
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
    maxHeight: '78%',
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
  membersList: {
    maxHeight: 310,
    marginTop: 4,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
  },
  memberRowSelected: {
    backgroundColor: 'transparent',
  },
  openIconWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 36,
    height: 36,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ownerChip: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  closeBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
});
