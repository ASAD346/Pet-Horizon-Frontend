import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { SkeletonPetProfileCard } from '@/components/ui/skeletons';
import { Spacing } from '../../constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebounce';

interface PetProfileCardProps {
  petId?: string;
  name?: string;
  breed?: string;
  species?: string;
  age?: string;
  gender?: string | null;
  weight?: string;
  activity?: string;
  health?: string;
  mood?: string;
  imageSource?: number;
  imageUrl?: string;
  loading?: boolean;
  isBirthdayToday?: boolean;
  onPress?: () => void;
  onEditPress?: () => void;
  isPremium?: boolean;
}

export function PetProfileCard({
  petId,
  name = 'Your pet',
  breed = '—',
  age = '—',
  imageSource,
  imageUrl,
  loading = false,
  isBirthdayToday = false,
  onPress,
  onEditPress,
  isPremium = false,
}: PetProfileCardProps) {
  const debouncedPress = useDebouncedCallback(onPress, 500);
  const debouncedEditPress = useDebouncedCallback(onEditPress, 600);
  const displayImage = imageUrl ? { uri: imageUrl } : imageSource ? imageSource : null;
  const Wrapper = onPress ? TouchableOpacity : View;
  const wrapperProps = onPress ? { onPress: debouncedPress, activeOpacity: 0.94 } : {};

  const meta = isBirthdayToday ? `Birthday today · ${breed}` : `${breed} · ${age}`;

  return (
    <Wrapper style={styles.hero} {...wrapperProps}>
      {/* Always-present base so the hero never looks blank while the photo loads */}
      <View style={styles.placeholder}>
        <MaterialCommunityIcons name="paw" size={44} color="#3E6B52" />
      </View>

      {displayImage ? (
        <Image
          key={imageUrl || 'no-image'}
          recyclingKey={petId || imageUrl || 'no-image'}
          source={displayImage}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
        />
      ) : null}

      {/* Soft scrim so name stays readable on any photo */}
      <LinearGradient
        colors={['transparent', 'rgba(12, 32, 22, 0.72)']}
        locations={[0.4, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {onEditPress ? (
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            debouncedEditPress();
          }}
          style={styles.editButton}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="pencil" size={14} color="#2D9D6E" />
        </TouchableOpacity>
      ) : null}

      <View style={styles.content}>
        <AppText style={styles.name} weight="700" color="#FFFFFF" numberOfLines={1}>
          {name}
        </AppText>
        <AppText style={styles.meta} weight="500" color="rgba(255,255,255,0.82)" numberOfLines={1}>
          {meta}
        </AppText>
        {isPremium ? (
          <View style={styles.premiumRow}>
            <View style={styles.goldDot} />
            <AppText style={styles.premiumText} weight="600" color="#E9C46A">
              Premium
            </AppText>
          </View>
        ) : null}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: 216,
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    backgroundColor: '#DCE6D8',
    ...Platform.select({
      ios: {
        shadowColor: '#2B241C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
      },
      android: { elevation: 3 },
    }),
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCE6D8',
  },
  editButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
  },
  name: {
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  meta: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 1,
  },
  premiumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  goldDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E9C46A',
  },
  premiumText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
