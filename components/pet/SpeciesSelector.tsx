import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppText } from '../ui/AppText';
import { SkeletonChipGrid } from '@/components/ui/skeletons';
import { Image } from 'expo-image';
import { getSpeciesMascot } from '@/constants/mascots';
import { SpeciesIcon, getSpeciesTheme } from './SpeciesIcon';
import { Palette, Radius, Spacing } from '../../constants/theme';

interface SpeciesSelectorProps {
  speciesList: string[];
  value: string;
  onChange: (species: string) => void;
  loading?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  required?: boolean;
}

const POPULARITY_ORDER = [
  'dog',
  'cat',
  'bird',
  'rabbit',
  'hamster',
  'fish',
  'reptile',
  'other',
];

export function SpeciesSelector({
  speciesList,
  value,
  onChange,
  loading = false,
  disabled = false,
  readOnly = false,
  error,
  required,
}: SpeciesSelectorProps) {
  // Sort by popularity: Dog, Cat, Bird, etc.
  const sortedList = React.useMemo(() => {
    return [...speciesList].sort((a, b) => {
      const idxA = POPULARITY_ORDER.indexOf(a.trim().toLowerCase());
      const idxB = POPULARITY_ORDER.indexOf(b.trim().toLowerCase());
      const valA = idxA === -1 ? 999 : idxA;
      const valB = idxB === -1 ? 999 : idxB;
      return valA - valB;
    });
  }, [speciesList]);

  const handleSelect = (species: string) => {
    if (disabled) return;
    try {
      Haptics.selectionAsync();
    } catch {
      // Haptics optional
    }
    onChange(species);
  };

  // â”€â”€ Read-only: show only the selected species as a status badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (readOnly) {
    const theme = getSpeciesTheme(value);
    return (
      <View style={styles.wrapper}>
        <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
          Species
          {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
        </AppText>
        <View style={styles.readOnlyRow}>
          {value ? (
            <View style={styles.readOnlySpecies}>
              <Image
                source={getSpeciesMascot(value)}
                style={styles.readOnlySpeciesImage}
                contentFit="contain"
              />
              <AppText
                variant="body"
                color="#2B2A28"
                weight="700"
                style={styles.readOnlyBadgeLabel}
                numberOfLines={1}
              >
                {value}
              </AppText>
            </View>
          ) : (
            <AppText variant="bodySmall" color={Palette.gray[500]}>
              â€”
            </AppText>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <AppText variant="bodySmall" weight="700" color="#2B2A28" style={styles.label}>
        Species
        {required ? <AppText variant="bodySmall" weight="700" color="#EF4444"> *</AppText> : null}
      </AppText>

      {loading ? (
        <SkeletonChipGrid count={6} />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollRow}
        >
          {sortedList.map((species) => {
            const isSelected = value?.trim().toLowerCase() === species.trim().toLowerCase();

            return (
              <TouchableOpacity
                key={species}
                style={[styles.speciesItem, disabled && styles.tileDisabled]}
                onPress={() => handleSelect(species)}
                activeOpacity={disabled ? 1 : 0.75}
                disabled={disabled}
              >
                <View
                  style={[
                    styles.speciesImageWrap,
                    isSelected && styles.speciesImageWrapSelected,
                  ]}
                >
                  <Image
                    source={getSpeciesMascot(species)}
                    style={styles.speciesImage}
                    contentFit="contain"
                    transition={100}
                  />
                </View>

                <AppText
                  variant="caption"
                  color={isSelected ? '#1E4D35' : '#6B6257'}
                  weight={isSelected ? '700' : '500'}
                  style={styles.speciesLabel}
                  numberOfLines={1}
                >
                  {species}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {error ? (
        <AppText variant="caption" color="#C62828" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.sm,
  },
  label: {
    marginBottom: Spacing.xs,
    marginLeft: 4,
  },
  scrollRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  tile: {
    position: 'relative',
    width: 74,
    height: 82,
    borderRadius: Radius.lg,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1.5 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  tileSelected: {
    borderWidth: 2.2,
    transform: [{ scale: 1.02 }],
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 5,
      },
      android: {
        elevation: 3.5,
      },
    }),
  },
  tileDisabled: {
    opacity: 0.55,
    backgroundColor: '#FFFDF9',
    borderColor: '#E4DACA',
  },
  speciesItem: {
    alignItems: 'center',
    gap: 6,
    width: 78,
    marginRight: 6,
  },
  speciesImageWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  speciesImageWrapSelected: {
    borderColor: '#1E4D35',
  },
  speciesImage: {
    width: 58,
    height: 58,
  },
  speciesLabel: {
    fontSize: 11.5,
    textAlign: 'center',
  },
  readOnlySpecies: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  readOnlySpeciesImage: {
    width: 40,
    height: 40,
  },
  checkBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 1.5,
    borderColor: '#FFFDF9',
  },
  iconWrapper: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tileLabel: {
    fontSize: 11,
    textAlign: 'center',
    textTransform: 'capitalize',
    maxWidth: 68,
  },
  errorText: {
    marginTop: Spacing.xs,
    marginLeft: 4,
  },
  // â”€â”€ Read-only single-badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  readOnlyRow: {
    flexDirection: 'row',
    paddingVertical: 2,
  },
  readOnlyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: 1.8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
    }),
  },
  readOnlyBadgeLabel: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
});
