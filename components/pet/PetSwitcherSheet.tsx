import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';
import { SkeletonPetSwitcherList } from '@/components/ui/skeletons';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import type { ApiPet } from '@/types/pet';
import { Image } from 'expo-image';

import { useQueryClient } from '@tanstack/react-query';
import { prefetchAllPetTabData } from '@/lib/query/prefetchQueries';
import { useAuth } from '@/hooks/useAuth';

interface PetSwitcherSheetProps {
  visible: boolean;
  pets: ApiPet[];
  activePetId?: string | null;
  currentUserId?: string | null;
  loading?: boolean;
  switchingId?: string | null;
  onClose: () => void;
  onSelectPet: (petId: string, pet?: ApiPet) => void;
  onAddPet?: () => void;
}

export function PetSwitcherSheet({
  visible,
  pets,
  activePetId,
  currentUserId,
  loading,
  switchingId,
  onClose,
  onSelectPet,
  onAddPet,
}: PetSwitcherSheetProps) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { token } = useAuth();

  React.useEffect(() => {
    if (visible && token && pets.length) {
      pets.forEach((p) => {
        if (p._id !== activePetId && !p.isLockedByPlan) {
          void prefetchAllPetTabData(queryClient, token, p);
        }
      });
    }
  }, [visible, token, pets, activePetId, queryClient]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}
          onPress={() => {}}
        >
          <View style={styles.handle} />
          
          <View style={styles.header}>
            <View style={styles.headerTitleContainer}>
              <AppText variant="h3" weight="700" color="#2B2A28">
                Switch Profile
              </AppText>
              <AppText variant="caption" color="#8A8178" style={styles.subtitle}>
                Choose a pet to manage their schedule
              </AppText>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={12} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#2B2A28" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <SkeletonPetSwitcherList count={3} />
          ) : (
            <>
              <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
                {pets.map((pet) => {
                  const active = pet._id === activePetId;
                  const busy = switchingId === pet._id;
                  const locked = Boolean(pet.isLockedByPlan);
                  return (
                    <TouchableOpacity
                      key={pet._id}
                      style={[styles.row, locked && styles.lockedRow]}
                      onPress={() => onSelectPet(pet._id, pet)}
                      disabled={busy || active}
                    >
                      {pet.image ? (
                        <Image
                          source={{ uri: resolveMediaUrl(pet.image) }}
                          style={styles.avatar}
                          cachePolicy="disk"
                        />
                      ) : (
                        <View style={[styles.avatar, styles.placeholderAvatar]}>
                          <Ionicons name="paw" size={20} color={locked ? '#8A8178' : '#2D9D6E'} />
                        </View>
                      )}
                      <View style={styles.info}>
                        <AppText
                          variant="body"
                          weight="700"
                          color={active ? '#2D9D6E' : locked ? '#6B6257' : '#2B2A28'}
                        >
                          {pet.name}
                        </AppText>
                        <AppText variant="caption" color="#8A8178">
                          {locked
                            ? 'Locked on Free plan · Tap to unlock'
                            : pet.ownerUserId && currentUserId && pet.ownerUserId !== currentUserId
                              ? 'Shared with you'
                              : pet.breed || pet.species || 'Pet'}
                        </AppText>
                      </View>
                      {busy ? (
                        <ActivityIndicator size="small" color="#2D9D6E" />
                      ) : locked ? (
                        <View style={styles.lockBadge}>
                          <Ionicons name="lock-closed" size={14} color="#8A8178" />
                          <AppText variant="caption" weight="600" color="#8A8178">
                            Pro
                          </AppText>
                        </View>
                      ) : active ? (
                        <Ionicons name="checkmark-circle" size={22} color="#2D9D6E" />
                      ) : (
                        <Ionicons name="chevron-forward" size={18} color="#B9AFA2" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.actionBlock}>
                {onAddPet ? (
                  <TouchableOpacity style={styles.addBtn} onPress={onAddPet}>
                    <Ionicons name="add" size={20} color="#FFFDF9" />
                    <AppText variant="body" weight="700" color="#FFFDF9">
                      Add Another Pet
                    </AppText>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.38)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    maxHeight: '80%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E6DCCD',
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    marginTop: Spacing.xs,
  },
  headerTitleContainer: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 2,
  },
  list: {
    maxHeight: 280,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
  },
  rowActive: {
    backgroundColor: 'transparent',
  },
  lockedRow: {
    opacity: 0.72,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(138, 129, 120, 0.12)',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginRight: Spacing.sm,
  },
  placeholderAvatar: {
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  actionBlock: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#2D9D6E',
  },
});
