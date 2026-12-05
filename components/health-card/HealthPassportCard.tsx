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
      if (formatted && formatted !== '—' && formatted !== 'Not set') {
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
          <AppText variant="h2" weight="800" color="#2B2A28" numberOfLines={1} style={styles.petName}>
            {pet.name}
          </AppText>
          <AppText variant="bodySmall" weight="600" color="#6B7280" style={styles.breedText}>
            {pet.breed ? `${pet.breed} • ${displaySpecies}` : displaySpecies}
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
            <Ionicons name="create-outline" size={15} color="#2D9D6E" />
            <AppText variant="bodySmall" weight="700" color="#2D9D6E">
              Edit
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {/* 4-Metric Vitals Grid */}
      <View style={styles.vitalsGrid}>
        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            AGE
          </AppText>
          <AppText variant="body" weight="800" color="#2B2A28" style={styles.vitalValue}>
            {displayAge}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            WEIGHT
          </AppText>
          <AppText variant="body" weight="800" color="#2B2A28" style={styles.vitalValue}>
            {displayWeight}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            SEX
          </AppText>
          <AppText variant="body" weight="800" color="#2B2A28" style={styles.vitalValue}>
            {displayGender}
          </AppText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.vitalCol}>
          <AppText variant="caption" weight="700" color="#8A8178" style={styles.vitalLabel}>
            SPECIES
          </AppText>
          <AppText variant="body" weight="800" color="#2B2A28" numberOfLines={1} style={styles.vitalValue}>
            {displaySpecies}
          </AppText>
        </View>
      </View>

      {/* Structured Clinical Identification Strip (read-only display; Edit button opens editor) */}
      <View style={styles.clinicalSection}>
        {/* Known Allergies Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, pet.allergies ? styles.iconCircleAlert : styles.iconCircleNeutral]}>
            <Ionicons
              name={pet.allergies ? 'alert-circle' : 'shield-checkmark-outline'}
              size={17}
              color={pet.allergies ? '#D32F2F' : '#2D9D6E'}
            />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257" style={styles.rowLabel}>
              Known Allergies
            </AppText>
            <AppText
              variant="bodySmall"
              weight="700"
              color={pet.allergies ? '#D32F2F' : '#6B7280'}
              numberOfLines={1}
              style={styles.rowValue}
            >
              {pet.allergies || 'None reported'}
            </AppText>
          </View>
        </View>

        <View style={styles.rowDivider} />

        {/* Primary Care Vet Clinic Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, styles.iconCircleBlue]}>
            <MaterialCommunityIcons name="hospital-building" size={17} color="#2D9D6E" />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257" style={styles.rowLabel}>
              Primary Clinic
            </AppText>
            <AppText
              variant="bodySmall"
              weight="700"
              color={pet.vetClinic ? '#2B2A28' : '#94A3B8'}
              numberOfLines={1}
              style={styles.rowValue}
            >
              {pet.vetClinic || 'Not specified'}
            </AppText>
          </View>
        </View>

        <View style={styles.rowDivider} />

        {/* Emergency Contact Row */}
        <View style={styles.clinicalRow}>
          <View style={[styles.rowIconCircle, styles.iconCircleRed]}>
            <Ionicons name="call-outline" size={16} color="#D32F2F" />
          </View>
          <View style={styles.rowContent}>
            <AppText variant="caption" weight="700" color="#6B6257" style={styles.rowLabel}>
              Emergency 24/7 Hospital
            </AppText>
            <AppText
              variant="bodySmall"
              weight="700"
              color={pet.emergencyContact ? '#D32F2F' : '#94A3B8'}
              numberOfLines={1}
              style={styles.rowValue}
            >
              {pet.emergencyContact || 'Not specified'}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    marginBottom: Spacing.md,
  },
  patientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarWrapper: {
    marginRight: Spacing.md,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E7E0D4',
  },
  avatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D9F2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: {
    flex: 1,
  },
  petName: {
    fontSize: 20,
    lineHeight: 24,
  },
  breedText: {
    marginTop: 2,
    fontSize: 13.5,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#D9F2E6',
  },
  vitalsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#D6DDD4',
    marginBottom: 8,
  },
  vitalCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vitalLabel: {
    fontSize: 10.5,
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  vitalValue: {
    fontSize: 14.5,
  },
  verticalDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#D6DDD4',
  },
  clinicalSection: {
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    paddingVertical: 0,
  },
  clinicalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  rowIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm + 2,
  },
  iconCircleNeutral: {
    backgroundColor: '#D9F2E6',
  },
  iconCircleAlert: {
    backgroundColor: '#FEF2F2',
  },
  iconCircleBlue: {
    backgroundColor: '#D9F2E6',
  },
  iconCircleRed: {
    backgroundColor: '#FEF2F2',
  },
  rowContent: {
    flex: 1,
    gap: 1,
  },
  rowLabel: {
    fontSize: 12,
  },
  rowValue: {
    fontSize: 14,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#EFE6D8',
  },
});
