import React, { useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { SheetOptionPicker, type SheetOption } from '@/components/sheets';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { usePetMembers } from '@/hooks/usePetMembers';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { isPetOwner } from '@/lib/family/formatters';

interface ScheduleAssigneeFieldProps {
  petId: string | null;
  value?: string | null;
  onChange: (userId: string | null) => void;
  disabled?: boolean;
}

export function ScheduleAssigneeField({
  petId,
  value,
  onChange,
  disabled = false,
}: ScheduleAssigneeFieldProps) {
  const { token, user } = useAuth();
  const { pet } = useActivePet(token);
  const { isPremium } = usePremiumStatus();
  const [pickerVisible, setPickerVisible] = useState(false);

  const isOwner = useMemo(() => {
    if (!pet || !user?._id) return false;
    return isPetOwner(pet.ownerUserId, user._id);
  }, [pet, user?._id]);

  const canAssign = Boolean(isOwner && isPremium && token && petId);
  const { members } = usePetMembers(token, petId, canAssign);

  const options: SheetOption[] = useMemo(() => {
    const list: SheetOption[] = [{ value: '', label: 'Open to Family (Anyone)' }];
    if (user?._id) {
      const myName = user.fullName?.trim() || 'Myself';
      list.push({ value: String(user._id), label: `Myself (${myName})` });
    }
    for (const m of members || []) {
      const uid = m.userId?._id ? String(m.userId._id) : '';
      if (!uid || (user?._id && uid === String(user._id))) continue;
      const name = m.userId?.fullName || m.userId?.email?.split('@')[0] || 'Caretaker';
      list.push({ value: uid, label: name });
    }
    return list;
  }, [members, user?._id, user?.fullName]);

  if (!canAssign || options.length <= 2) {
    // Only show when Premium Owner has at least 1 connected caretaker
    return null;
  }

  const selectedLabel =
    options.find((o) => o.value === (value || ''))?.label || 'Open to Family (Anyone)';

  return (
    <View style={styles.fieldGroup}>
      <AppText variant="caption" weight="700" color="#5C6470" style={styles.fieldLabel}>
        ASSIGN TO
      </AppText>
      <TouchableOpacity
        style={[styles.pickerBtn, disabled && styles.pickerBtnDisabled]}
        onPress={() => !disabled && setPickerVisible(true)}
        disabled={disabled}
        activeOpacity={0.75}
      >
        <Ionicons name="person-outline" size={16} color="#5C6470" />
        <AppText variant="bodySmall" weight="600" color="#2B2A28" style={styles.pickerText} numberOfLines={1}>
          {selectedLabel}
        </AppText>
        <Ionicons name="chevron-down" size={16} color="#8A8178" />
      </TouchableOpacity>

      <SheetOptionPicker
        visible={pickerVisible}
        title="Assign Schedule To"
        options={options}
        selectedValue={value || ''}
        onSelect={(val) => {
          onChange(val ? val : null);
          setPickerVisible(false);
        }}
        onClose={() => setPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: {
    gap: 6,
    marginTop: 10,
  },
  fieldLabel: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5DDD0',
    backgroundColor: '#FFFDF9',
  },
  pickerBtnDisabled: {
    opacity: 0.6,
  },
  pickerText: {
    flex: 1,
  },
});
