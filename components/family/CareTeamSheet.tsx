import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FormSheetShell } from '@/components/sheets';
import { MembersListSection } from '@/components/family/MembersListSection';
import type { FamilyMemberDisplay } from '@/types/family';

interface CareTeamSheetProps {
  visible: boolean;
  onClose: () => void;
  members: FamilyMemberDisplay[];
  loading?: boolean;
  manageableIds?: string[];
  isPremium?: boolean;
  isOwner?: boolean;
  hostName?: string | null;
  currentUserId?: string | null;
  onMemberSettingsPress?: (memberId: string) => void;
}

export function CareTeamSheet({
  visible,
  onClose,
  members,
  loading = false,
  manageableIds = [],
  isPremium = false,
  isOwner = true,
  hostName = null,
  currentUserId = null,
  onMemberSettingsPress,
}: CareTeamSheetProps) {
  const count = members.length;

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title="Care Team"
      subtitle={`${count} ${count === 1 ? 'member' : 'members'} · ${isOwner ? 'Tap a member to edit permissions' : 'View your care circle'}`}
      icon="account-group-outline"
      compact
    >
      <View style={styles.listWrap}>
        <MembersListSection
          members={members}
          loading={loading}
          manageableIds={manageableIds}
          isPremium={isPremium}
          isOwner={isOwner}
          hostName={hostName}
          currentUserId={currentUserId}
          onMemberSettingsPress={(memberId) => {
            onClose();
            onMemberSettingsPress?.(memberId);
          }}
        />
      </View>
    </FormSheetShell>
  );
}

const styles = StyleSheet.create({
  listWrap: {
    marginHorizontal: -16,
  },
});
