import { AppText } from '@/components/ui/AppText';
import { Radius, Spacing } from '@/constants/theme';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import type { HealthCardPet, HealthCardSummaryStats } from '@/services/pets/healthCardApi';
import { formatPetAge, formatPetWeight } from '@/services/pets/petDisplay';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

interface HealthPassportCardProps {
  pet: HealthCardPet;
  stats?: HealthCardSummaryStats;
  isPremium?: boolean;
  onShowVet?: () => void;
  onEditVitals?: () => void;
}

export function HealthPassportCard({
  pet,
  onEditVitals,
}: HealthPassportCardProps) {
  const imageUrl = pet.image ? resolveMediaUrl(pet.image) : null;

  // Accurately compute age from birthday or age field
  const displayAge = useMemo(() => {
    if (pet.birthday) {
      const formatted = formatPetAge(pet.birthday);
      if (formatted && formatted !== 'â€”' && formatted !== 'Not set') {
        return formatted;
      }
    }
    if (pet.age !== null && pet.age !== undefined && !Number.isNaN(Number(pet.age))) {
      const num = Number(pet.age);
      return `${num} ${num === 1 ? 'yr' : 'yrs'}`;
    }
    return 'Not set';
  }, [pet.birthday, pet.age]);

  // Formatted weight
  const displayWeight = formatPetWeight(pet.weight, pet.weightUnit);

  // Formatted gender
  const displayGender = pet.gender
    ? pet.gender.charAt(0).toUpperCase() + pet.gender.slice(1).toLowerCase()
    : 'Not set';

  const displaySpecies = pet.species
    ? pet.species.charAt(0).toUpperCase() + pet.species.slice(1).toLowerCase()
    : 'Companion';

  return (
    <View style={styles.cardContainer}>
      {/* Patient Header: Avatar, Name, Breed, and Edit Button */}
      <View style={styles.patientHeader}>
        <View style={styles.avatarWrapper}>
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              style={styles.avatar}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <MaterialCommunityIcons name="paw" size={26} color="#2B2A28" />
            </View>
          )}
        </View>

        <View style={styles.nameBlock}>
          <AppText variant="h3" weight="800" color="#2B2A28" numberOfLines={1}>
            {pet.name}
          </AppText>
          <AppText variant="caption" weight="600" color="#8A8178" style={styles.breedText}>
            {pet.breed ? `${pet.breed} â€¢ ${displaySpecies}` : displaySpecies}
          </AppText>
        </View>

        {onEditVitals && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={onEditVitals}
            hitSlop={10}
            activeOpacity={0.8}
            accessibilityLabel="Edit clinical details"
          >
            <Ionicons name="create-outline" size={18} color="#2B2A28" />
          </TouchableOpacity>
        )}
      </View>

      {/* 4-Metric Vitals Grid */}
      <View style={styles.vitalsGrid}>
        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            AGE
          </AppText>
          <AppText variant="bodySmall" weight="800" color="#2B2A28">
            {displayAge}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            WEIGHT
          </AppText>
          <AppText variant="bodySmall" weight="800" color="#2B2A28">
            {displayWeight}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            SEX
          </AppText>
          <AppText variant="bodySmall" weight="800" color="#2B2A28">
            {displayGender}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            SPECIES
          </AppText>
          <AppText variant="bodySmall" weight="800" color="#2B2A28" numberOfLines={1}>
            {displaySpecies}
          </AppText>
        </View>
      </View>

      {/* Structured Clinical Identification Strip */}
      <TouchableOpacity
        style={styles.clinicalSection}
        onPress={onEditVitals}
        activeOpacity={0.8}
        accessibilityLabel="Edit clinical records and emergency contact"
      >
        {/* Known Allergies Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, pet.allergies ? styles.iconCircleAlert : styles.iconCircleNeutral]}>
            <Ionicons
              name={pet.allergies ? 'alert-circle' : 'shield-checkmark-outline'}
              size={15}
              color={pet.allergies ? '#D32F2F' : '#2D9D6E'}
            />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257">
              Known Allergies
            </AppText>
            <AppText
              variant="caption"
              weight="800"
              color={pet.allergies ? '#D32F2F' : '#8A8178'}
              numberOfLines={1}
            >
              {pet.allergies || 'None reported'}
            </AppText>
          </View>
        </View>

        <View style={styles.rowDivider} />

        {/* Primary Care Vet Clinic Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, styles.iconCircleBlue]}>
            <MaterialCommunityIcons name="hospital-building" size={15} color="#1565C0" />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257">
              Primary Clinic
            </AppText>
            <AppText
              variant="caption"
              weight="700"
              color={pet.vetClinic ? '#2B2A28' : '#94A3B8'}
              numberOfLines={1}
            >
              {pet.vetClinic || 'Tap to add primary clinic'}
            </AppText>
          </View>
        </View>

        <View style={styles.rowDivider} />

        {/* Emergency Contact Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, styles.iconCircleRed]}>
            <Ionicons name="call-outline" size={14} color="#D32F2F" />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257">
              Emergency 24/7 Hospital
            </AppText>
            <AppText
              variant="caption"
              weight="700"
              color={pet.emergencyContact ? '#D32F2F' : '#94A3B8'}
              numberOfLines={1}
            >
              {pet.emergencyContact || 'Tap to add emergency contact'}
            </AppText>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    marginBottom: Spacing.lg,
  },
  patientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatarWrapper: {
    marginRight: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E7E0D4',
  },
  avatarFallback: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: {
    flex: 1,
  },
  breedText: {
    marginTop: 2,
  },
  editButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  vitalsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E6DCCD',
    marginBottom: Spacing.md,
  },
  vitalCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vitalLabel: {
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  verticalDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E6DCCD',
  },
  clinicalSection: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  clinicalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  rowIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  iconCircleNeutral: {
    backgroundColor: '#F0FDF4',
  },
  iconCircleAlert: {
    backgroundColor: '#FEF2F2',
  },
  iconCircleBlue: {
    backgroundColor: '#EFF6FF',
  },
  iconCircleRed: {
    backgroundColor: '#FEF2F2',
  },
  rowContent: {
    flex: 1,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#EFE6D8',
  },
});
