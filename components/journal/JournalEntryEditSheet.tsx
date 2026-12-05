import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import {
  FormSheetShell,
  FormTextInput,
} from '@/components/sheets';
import { getErrorMessage } from '@/lib/api/errors';
import { deleteJournalEntry, updateJournalEntry } from '@/services/journal/journalApi';
import type { ApiJournalEntry } from '@/types/journal';
import { usePermissionGuard } from '@/hooks/usePermissionGuard';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/hooks/useToast';

const ACTIVITY_TYPES = [
  { value: 'general', label: 'General' },
  { value: 'food', label: 'Food' },
  { value: 'walk', label: 'Walk' },
  { value: 'medicine', label: 'Medicine' },
  { value: 'grooming', label: 'Grooming' },
  { value: 'vaccination', label: 'Vaccination' },
];

interface JournalEntryEditSheetProps {
  visible: boolean;
  entry: ApiJournalEntry | null;
  token: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export function JournalEntryEditSheet({
  visible,
  entry,
  token,
  onClose,
  onSaved,
}: JournalEntryEditSheetProps) {
  const { canEdit, loading: permissionsLoading } = usePermissionGuard(entry?.petId || (entry as any)?.pet, 'journal');
  const resolvedReadOnly = !canEdit;

  const [note, setNote] = useState('');
  const [activityType, setActivityType] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (visible && entry) {
      setSaving(false);
      setDeleting(false);
      setNote(entry.note ?? '');
      setActivityType((entry.activityType ?? 'general').toLowerCase());
      setError(null);
    } else {
      setSaving(false);
      setDeleting(false);
    }
  }, [visible, entry]);

  const handleSave = async () => {
    if (!canEdit) {
      showToast("Read-only access: You cannot modify this entry.");
      return;
    }
    if (!token || !entry || resolvedReadOnly) return;
    setSaving(true);
    setError(null);
    try {
      await updateJournalEntry(token, entry._id, {
        note: note.trim(),
        activityType: activityType.trim() || 'General',
      });
      setSaving(false);
      onSaved();
      onClose();
    } catch (err) {
      setSaving(false);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!canEdit) {
      showToast("Read-only access: You cannot modify this entry.");
      return;
    }
    if (!token || !entry || resolvedReadOnly) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteJournalEntry(token, entry._id);
      setDeleting(false);
      onSaved();
      onClose();
    } catch (err) {
      setDeleting(false);
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (permissionsLoading) {
    return (
      <FormSheetShell
        visible={visible}
        onClose={onClose}
        title="Edit Journal Entry"
        icon="book-open"
        saveLabel={undefined}
        onSave={undefined}
        saving={false}
        error={null}
        isReadOnly={true}
        isLoading={true}
        compact
      >
        <View style={{ padding: 16, gap: 16 }}>
          <Skeleton width="40%" height={16} />
          <Skeleton width="100%" height={48} borderRadius={8} />
          <Skeleton width="30%" height={16} style={{ marginTop: 8 }} />
          <Skeleton width="100%" height={48} borderRadius={8} />
        </View>
      </FormSheetShell>
    );
  }

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title="Edit Journal Entry"
      subtitle="Update category or note for this entry"
      icon="book-open"
      saveLabel={resolvedReadOnly ? undefined : 'Save Changes'}
      onSave={handleSave}
      saving={saving}
      saveDisabled={deleting || resolvedReadOnly || !note.trim()}
      error={error}
      isReadOnly={resolvedReadOnly}
      compact
    >
      <View style={styles.container}>
        <AppText variant="caption" weight="700" color="#64748B">
          CATEGORY
        </AppText>
        <View style={styles.chipRow}>
          {ACTIVITY_TYPES.map((option) => {
            const active = activityType.trim().toLowerCase() === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => !resolvedReadOnly && setActivityType(option.value)}
                style={[styles.chip, active && styles.chipActive]}
                activeOpacity={0.8}
                disabled={resolvedReadOnly}
              >
                <AppText variant="caption" weight="700" color={active ? '#FFFDF9' : '#475569'}>
                  {option.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        <FormTextInput
          label="Note"
          required
          value={note}
          onChangeText={setNote}
          placeholder="What happened?"
          multiline
        />

        {!resolvedReadOnly ? (
          <TouchableOpacity
            onPress={() => setConfirmDeleteVisible(true)}
            disabled={saving || deleting}
            style={styles.deleteBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="trash-outline" size={16} color="#DC2626" />
            <AppText variant="bodySmall" weight="700" color="#DC2626">
              {deleting ? 'Deleting...' : 'Delete Journal Entry'}
            </AppText>
          </TouchableOpacity>
        ) : null}
      </View>

      <AppConfirmModal
        visible={confirmDeleteVisible}
        title="Delete Journal Entry?"
        message="This permanently removes the entry from your pet's journal."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
        onConfirm={() => {
          setConfirmDeleteVisible(false);
          void handleDelete();
        }}
        onCancel={() => setConfirmDeleteVisible(false)}
      />
    </FormSheetShell>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F3F5F2',
  },
  chipActive: {
    backgroundColor: '#2D9D6E',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    marginTop: 4,
  },
});
