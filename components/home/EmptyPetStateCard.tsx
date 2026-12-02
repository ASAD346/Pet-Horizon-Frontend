import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { Palette, Spacing, Radius } from '@/constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebounce';

interface EmptyPetStateCardProps {
  onAddPetPress: () => void;
  onScanQrPress?: () => void;
  isPremium?: boolean;
}

export function EmptyPetStateCard({
  onAddPetPress,
  onScanQrPress,
  isPremium = false,
}: EmptyPetStateCardProps) {
  const brandColor = isPremium ? '#184F2E' : '#2E7D32';
  const debouncedAddPet = useDebouncedCallback(onAddPetPress, 600);
  const debouncedScanQr = useDebouncedCallback(onScanQrPress, 600);

  return (
    <View style={styles.card}>
      <MascotView mascot="directions" size="large" style={{ marginBottom: Spacing.md }} />

      <AppText variant="h2" style={styles.title}>
        No Active Pet Found
      </AppText>

      <AppText variant="body" style={styles.description}>
        You don&apos;t currently have any linked pets. You can register your own pet or join a family by scanning an invite QR code.
      </AppText>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: brandColor }]}
          onPress={debouncedAddPet}
          activeOpacity={0.88}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" style={styles.btnIcon} />
          <AppText variant="body" weight="700" style={styles.primaryButtonText}>
            Register a Pet
          </AppText>
        </TouchableOpacity>

        {onScanQrPress ? (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={debouncedScanQr}
            activeOpacity={0.88}
          >
            <Ionicons name="qr-code-outline" size={19} color={brandColor} style={styles.btnIcon} />
            <AppText variant="body" weight="600" style={[styles.secondaryButtonText, { color: brandColor }]}>
              Scan Invite QR
            </AppText>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    marginVertical: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2EBE2',
    shadowColor: '#1B5E20',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    color: '#1A2B4E',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  description: {
    color: '#607274',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  buttonContainer: {
    width: '100%',
    gap: Spacing.sm,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: Radius.lg,
    width: '100%',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: '#C8E6C9',
    backgroundColor: '#F9FCF9',
    width: '100%',
  },
  secondaryButtonText: {
    fontWeight: '600',
  },
  btnIcon: {
    marginRight: 7,
  },
});
