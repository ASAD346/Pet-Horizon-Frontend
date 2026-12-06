import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { useLocalization } from '@/hooks/useLocalization';
import { Spacing } from '@/constants/theme';
import { useTimezone } from '@/hooks/useTimezone';
import { ProfileModalShell } from './ProfileModalShell';
import {
  COUNTRY_CURRENCIES,
  FIXED_MAJOR_CURRENCIES,
  detectCountryFromTimezone,
  countryFlagEmoji,
} from '@/lib/localization/countryCurrencies';

interface LocalizationSheetProps {
  visible: boolean;
  onClose: () => void;
}

function getGmtOffset(tzString: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tzString,
      timeZoneName: 'shortOffset',
    });
    const parts = formatter.formatToParts(new Date());
    const tzPart = parts.find((p) => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : '';
  } catch {
    return '';
  }
}

function getTimezoneFlag(tzString: string): string {
  const detected = detectCountryFromTimezone(tzString);
  if (detected) return countryFlagEmoji(detected);
  return '🌐';
}

function formatTimezoneName(tzString: string): string {
  if (!tzString) return 'Standard Time';
  const parts = tzString.split('/').filter(Boolean);
  if (parts.length >= 2) {
    const region = parts[0].replace(/_/g, ' ');
    const city = parts[parts.length - 1].replace(/_/g, ' ');
    return `${city} · ${region}`;
  }
  return tzString.replace(/_/g, ' ');
}

export function LocalizationSheet({ visible, onClose }: LocalizationSheetProps) {
  const { countryInfo, currency, setCountry, setCurrency } = useLocalization();
  const { timezone } = useTimezone();
  const offset = getGmtOffset(timezone);
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');

  const currencyOptions = useMemo(() => {
    const hasLocalInFixed = FIXED_MAJOR_CURRENCIES.some(
      (c) => c.value === countryInfo.currencyCode
    );
    if (hasLocalInFixed) {
      return FIXED_MAJOR_CURRENCIES;
    }
    return [
      {
        value: countryInfo.currencyCode,
        label: `${countryInfo.currencyName} (${countryInfo.countryName})`,
        symbol: countryInfo.symbol,
        flag: countryInfo.flag,
      },
      ...FIXED_MAJOR_CURRENCIES,
    ];
  }, [countryInfo]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRY_CURRENCIES;
    return COUNTRY_CURRENCIES.filter(
      (c) =>
        c.countryName.toLowerCase().includes(q) ||
        c.currencyCode.toLowerCase().includes(q) ||
        c.currencyName.toLowerCase().includes(q)
    );
  }, [countryQuery]);

  return (
    <ProfileModalShell visible={visible} onClose={onClose} title="Localization Settings">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        <AppText variant="bodySmall" weight="600" color="#8A8178" style={styles.sectionTitle}>
          Country & default currency
        </AppText>

        <TouchableOpacity
          style={styles.timezoneCard}
          onPress={() => {
            setCountryQuery('');
            setCountryPickerVisible(true);
          }}
          activeOpacity={0.75}
        >
          <AppText style={{ fontSize: 24, marginRight: 12 }}>
            {countryInfo.flag}
          </AppText>
          <View style={styles.timezoneText}>
            <AppText variant="body" weight="600" color="#2B2A28">
              {countryInfo.countryName}
            </AppText>
            <AppText variant="caption" color="#8A8178">
              Default currency: {countryInfo.currencyCode} ({countryInfo.symbol})
            </AppText>
          </View>
          <View style={styles.changePill}>
            <AppText variant="caption" weight="600" color="#2D9D6E">
              Change
            </AppText>
            <Ionicons name="chevron-forward" size={14} color="#2D9D6E" />
          </View>
        </TouchableOpacity>

        <AppText variant="bodySmall" weight="600" color="#8A8178" style={[styles.sectionTitle, { marginTop: Spacing.md }]}>
          Synchronized timezone
        </AppText>

        <View style={styles.timezoneCard}>
          <AppText style={{ fontSize: 24, marginRight: 12 }}>
            {getTimezoneFlag(timezone)}
          </AppText>
          <View style={styles.timezoneText}>
            <AppText variant="body" weight="600" color="#2B2A28">
              {formatTimezoneName(timezone)}
            </AppText>
            <AppText variant="caption" color="#8A8178">
              {offset ? `${offset} · ` : ''}Auto-detected
            </AppText>
          </View>
        </View>

        <AppText variant="bodySmall" weight="600" color="#8A8178" style={[styles.sectionTitle, { marginTop: Spacing.md }]}>
          Select currency
        </AppText>

        <View style={styles.currencyGroup}>
          {currencyOptions.map((item, index) => {
            const selected = currency === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.currencyRow,
                  index < currencyOptions.length - 1 && styles.currencyRowBorder,
                ]}
                onPress={() => void setCurrency(item.value)}
                activeOpacity={0.7}
              >
                <View style={styles.currencyTextBlock}>
                  <View style={styles.currencyCodeRow}>
                    <AppText variant="body" style={{ marginRight: 4 }}>
                      {item.flag}
                    </AppText>
                    <AppText variant="body" weight="600" color={selected ? '#2D9D6E' : '#2B2A28'}>
                      {item.value}
                    </AppText>
                    <AppText variant="caption" weight="500" color={selected ? '#2D9D6E' : '#8A8178'}>
                      {item.symbol}
                    </AppText>
                  </View>
                  <AppText variant="caption" color="#8A8178">
                    {item.label}
                  </AppText>
                </View>

                {selected ? (
                  <Ionicons name="checkmark-circle" size={22} color="#2D9D6E" />
                ) : (
                  <Ionicons name="ellipse-outline" size={22} color="#D8CDBC" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>

      <Modal
        visible={countryPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCountryPickerVisible(false)}
      >
        <Pressable style={styles.pickerOverlay} onPress={() => setCountryPickerVisible(false)}>
          <Pressable style={styles.pickerSheet} onPress={() => {}}>
            <View style={styles.pickerHeader}>
              <AppText variant="body" weight="700" color="#2B2A28">
                Select Country
              </AppText>
              <TouchableOpacity onPress={() => setCountryPickerVisible(false)} hitSlop={10}>
                <Ionicons name="close" size={20} color="#6B6257" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color="#8A8178" />
              <TextInput
                style={styles.searchInput}
                value={countryQuery}
                onChangeText={setCountryQuery}
                placeholder="Search country or currency (e.g. Pakistan, PKR)..."
                placeholderTextColor="#9CA3AF"
                autoCorrect={false}
              />
            </View>

            <ScrollView style={styles.countryList} showsVerticalScrollIndicator={false}>
              {filteredCountries.map((c) => {
                const isSelected = c.countryCode === countryInfo.countryCode;
                return (
                  <TouchableOpacity
                    key={c.countryCode}
                    style={styles.countryRow}
                    onPress={() => {
                      void setCountry(c.countryCode);
                      setCountryPickerVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <AppText style={{ fontSize: 22, marginRight: 10 }}>{c.flag}</AppText>
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodySmall" weight="600" color={isSelected ? '#2D9D6E' : '#2B2A28'}>
                        {c.countryName}
                      </AppText>
                      <AppText variant="caption" color="#8A8178">
                        {c.currencyCode} ({c.symbol}) · {c.currencyName}
                      </AppText>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={20} color="#2D9D6E" />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ProfileModalShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  sectionTitle: {
    marginBottom: Spacing.xs,
  },
  timezoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  timezoneText: { flex: 1, gap: 2 },
  currencyGroup: {
    backgroundColor: 'transparent',
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    justifyContent: 'space-between',
  },
  currencyRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  currencyTextBlock: { flex: 1, gap: 2 },
  currencyCodeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  pickerSheet: {
    backgroundColor: '#FFFDF9',
    borderRadius: 18,
    padding: Spacing.md,
    maxHeight: '72%',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5DDD0',
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#2B2A28',
  },
  countryList: {
    maxHeight: 340,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EFE6D8',
  },
});
