import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { AppText } from '@/components/ui/AppText';
import { Spacing } from '@/constants/theme';

interface ProfileUserCardProps {
  name: string;
  email: string;
  imageUrl?: string;
}

export function ProfileUserCard({ name, email, imageUrl }: ProfileUserCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Ionicons name="person" size={32} color="#1E4D35" />
          </View>
        )}
        <View style={styles.info}>
          <AppText variant="h3" weight="700" color="#2B2A28">
            {name}
          </AppText>
          <AppText variant="bodySmall" color="#8A8178">
            {email}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'transparent',
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginRight: Spacing.md,
  },
  avatarFallback: {
    backgroundColor: '#E3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
});
