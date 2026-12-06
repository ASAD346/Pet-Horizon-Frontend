import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import {
  detectCountryFromTimezone,
  getCountryInfo,
  getCurrencySymbol,
  type CountryCurrencyInfo,
} from '@/lib/localization/countryCurrencies';

export type CurrencyType = string;
export type UnitSystemType = 'metric' | 'imperial';

const CURRENCY_KEY = '@pethorizon_currency';
const COUNTRY_KEY = '@pethorizon_country';
const UNIT_SYSTEM_KEY = '@pethorizon_unit_system';

// Module-level global state to sync across all hook instances immediately
let globalCountryCode = 'US';
let globalCurrency: CurrencyType = 'USD';
let globalUnitSystem: UnitSystemType = 'metric';
let globalLoading = true;
let isInitialized = false;

const countrySetters = new Set<(val: string) => void>();
const currencySetters = new Set<(val: CurrencyType) => void>();
const unitSystemSetters = new Set<(val: UnitSystemType) => void>();
const loadingSetters = new Set<(val: boolean) => void>();

const detectDeviceCountryCode = (): string => {
  try {
    const locales = Localization.getLocales();
    const region = locales[0]?.regionCode?.toUpperCase();
    if (region && /^[A-Z]{2}$/.test(region)) {
      return region;
    }
    const calendars = Localization.getCalendars?.();
    const tzName = calendars?.[0]?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzCountry = detectCountryFromTimezone(tzName);
    if (tzCountry) return tzCountry;
  } catch {
    // fallback
  }
  return 'US';
};

const initializeSettings = async () => {
  if (isInitialized) return;
  try {
    const [storedCountry, storedCurrency, storedUnit] = await Promise.all([
      AsyncStorage.getItem(COUNTRY_KEY),
      AsyncStorage.getItem(CURRENCY_KEY),
      AsyncStorage.getItem(UNIT_SYSTEM_KEY),
    ]);

    const detectedCountry = detectDeviceCountryCode();
    globalCountryCode = storedCountry || detectedCountry;

    if (storedCurrency) {
      globalCurrency = storedCurrency;
    } else {
      globalCurrency = getCountryInfo(globalCountryCode).currencyCode;
    }

    if (storedUnit) {
      globalUnitSystem = storedUnit as UnitSystemType;
    } else {
      globalUnitSystem = globalCountryCode === 'US' ? 'imperial' : 'metric';
    }
  } catch {
    // Fail silently
  } finally {
    globalLoading = false;
    isInitialized = true;
    countrySetters.forEach((setter) => setter(globalCountryCode));
    currencySetters.forEach((setter) => setter(globalCurrency));
    unitSystemSetters.forEach((setter) => setter(globalUnitSystem));
    loadingSetters.forEach((setter) => setter(globalLoading));
  }
};

// Start load immediately
void initializeSettings();

export function useLocalization() {
  const [countryCode, setLocalCountryCode] = useState<string>(globalCountryCode);
  const [currency, setLocalCurrency] = useState<CurrencyType>(globalCurrency);
  const [unitSystem, setLocalUnitSystem] = useState<UnitSystemType>(globalUnitSystem);
  const [loading, setLocalLoading] = useState<boolean>(globalLoading);

  useEffect(() => {
    countrySetters.add(setLocalCountryCode);
    currencySetters.add(setLocalCurrency);
    unitSystemSetters.add(setLocalUnitSystem);
    loadingSetters.add(setLocalLoading);

    // Sync values in case they changed before this component mounted
    setLocalCountryCode(globalCountryCode);
    setLocalCurrency(globalCurrency);
    setLocalUnitSystem(globalUnitSystem);
    setLocalLoading(globalLoading);

    return () => {
      countrySetters.delete(setLocalCountryCode);
      currencySetters.delete(setLocalCurrency);
      unitSystemSetters.delete(setLocalUnitSystem);
      loadingSetters.delete(setLocalLoading);
    };
  }, []);

  const setCurrency = useCallback(async (newCurrency: CurrencyType) => {
    try {
      globalCurrency = newCurrency;
      currencySetters.forEach((setter) => setter(newCurrency));
      await AsyncStorage.setItem(CURRENCY_KEY, newCurrency);
    } catch {
      // Fail silently
    }
  }, []);

  const setCountry = useCallback(async (nextCountryCode: string) => {
    try {
      const info = getCountryInfo(nextCountryCode);
      globalCountryCode = info.countryCode;
      globalCurrency = info.currencyCode;
      countrySetters.forEach((setter) => setter(info.countryCode));
      currencySetters.forEach((setter) => setter(info.currencyCode));
      await Promise.all([
        AsyncStorage.setItem(COUNTRY_KEY, info.countryCode),
        AsyncStorage.setItem(CURRENCY_KEY, info.currencyCode),
      ]);
    } catch {
      // Fail silently
    }
  }, []);

  const setUnitSystem = useCallback(async (newUnitSystem: UnitSystemType) => {
    try {
      globalUnitSystem = newUnitSystem;
      unitSystemSetters.forEach((setter) => setter(newUnitSystem));
      await AsyncStorage.setItem(UNIT_SYSTEM_KEY, newUnitSystem);
    } catch {
      // Fail silently
    }
  }, []);

  const countryInfo: CountryCurrencyInfo = getCountryInfo(countryCode);
  const currencySymbol = getCurrencySymbol(currency);

  const formatCurrency = useCallback((amount: number | string): string => {
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) || 0 : amount;
    const symbol = getCurrencySymbol(currency);

    if (currency === 'CAD') {
      return `${symbol}${numericAmount.toFixed(2)} CAD`;
    }
    if (currency === 'AUD') {
      return `${symbol}${numericAmount.toFixed(2)} AUD`;
    }
    if (symbol.length > 1) {
      return `${symbol} ${numericAmount.toFixed(2)}`;
    }
    return `${symbol}${numericAmount.toFixed(2)}`;
  }, [currency]);

  const formatWeight = useCallback((weightInKg: number | string): string => {
    const kg = typeof weightInKg === 'string' ? parseFloat(weightInKg) || 0 : weightInKg;
    if (unitSystem === 'imperial') {
      const lbs = kg * 2.20462;
      return `${lbs.toFixed(1)} lbs`;
    }
    return `${kg.toFixed(1)} kg`;
  }, [unitSystem]);

  return {
    countryCode,
    countryInfo,
    currency,
    currencySymbol,
    unitSystem,
    setCountry,
    setCurrency,
    setUnitSystem,
    formatCurrency,
    formatWeight,
    loading,
  };
}


