import React, { useEffect, useState } from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { FormSheetShell, FormTextInput } from '@/components/sheets';
import { AppText } from '@/components/ui/AppText';
import { getErrorMessage } from '@/lib/api/errors';
import { createJournalEntry } from '@/services/journal/journalApi';
import { useToast } from '@/hooks/useToast';

const ACTIVITY_TYPES = [
  { value: 'general', label: 'General' },
  { value: 'food', label: 'Food' },
  { value: 'walk', label: 'Walk' },
  { value: 'medicine', label: 'Medicine' },
  { value: 'grooming', label: 'Grooming' },
  { value: 'vaccination', label: 'Vaccination' },
];

interface JournalEntryCreateSheetProps {
  visible: boolean;
  petId: string | null;
  token: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export function JournalEntryCreateSheet({
  visible,
  petId,
  token,
  onClose,
  onSaved,
}: JournalEntryCreateSheetProps) {
  const { showToast } = useToast();
  const [note, setNote] = useState('');
  const [activityType, setActivityType] = useState('general');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setNote('');
      setActivityType('general');
      setSaving(false);
      setError(null);
    }
  }, [visible]);

  const handleSave = async () => {
    if (saving) return;
    if (!petId || !token) {
      setError('Select a pet before saving an update.');
      return;
    }
    if (!note.trim()) {
      setError('Enter a note for this update.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createJournalEntry(token, {
        petId,
        activityType,
        note: note.trim(),
      });
      showToast('Daily update added successfully!');
      setSaving(false);
      onSaved();
      onClose();
    } catch (err) {
      setSaving(false);
      setError(getErrorMessage(err));
    }
  };

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title="Add Daily Update"
      subtitle="Write a note about your pet's day"
      icon="book-open"
      saveLabel={saving ? undefined : 'Save Update'}
      onSave={handleSave}
      saving={saving}
      saveDisabled={saving || !note.trim()}
      error={error}
      compact
    >
      <View style={styles.container}>
        <AppText variant="caption" weight="700" color="#64748B">
          CATEGORY
        </AppText>
        <View style={styles.chipRow}>
          {ACTIVITY_TYPES.map((option) => {
            const active = activityType === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => setActivityType(option.value)}
                style={[styles.chip, active && styles.chipActive]}
                activeOpacity={0.8}
              >
                <AppText variant="caption" weight="700" color={active ? '#FFFFFF' : '#475569'}>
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
          placeholder="How was your pet's day?"
          multiline
        />
      </View>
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
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#2E7D32',
    borderColor: '#2E7D32',
  },
});
