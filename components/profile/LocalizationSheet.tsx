import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { useLocalization } from '@/hooks/useLocalization';
import { Spacing } from '@/constants/theme';
import { useTimezone } from '@/hooks/useTimezone';
import { ProfileModalShell } from './ProfileModalShell';
import {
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
  const { countryInfo, currency, setCurrency } = useLocalization();
  const { timezone } = useTimezone();
  const offset = getGmtOffset(timezone);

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

  return (
    <ProfileModalShell visible={visible} onClose={onClose} title="Localization Settings">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        <AppText variant="bodySmall" weight="600" color="#8A8178" style={styles.sectionTitle}>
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
});
