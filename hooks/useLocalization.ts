import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import {
  detectCountryFromTimezone,
  getCountryInfo,
  getCurrencySymbol,
  type CountryCurrencyInfo,
} from '@/lib/localization/countryCurrencies';
import {
  convertCurrency,
  FALLBACK_USD_RATES,
  loadExchangeRates,
} from '@/lib/localization/exchangeRates';

export type CurrencyType = string;
export type UnitSystemType = 'metric' | 'imperial';

const CURRENCY_KEY = '@pethorizon_currency';
const BASE_CURRENCY_KEY = '@pethorizon_base_currency';
const UNIT_SYSTEM_KEY = '@pethorizon_unit_system';

// Module-level global state to sync across all hook instances immediately
let globalCountryCode = 'US';
let globalCurrency: CurrencyType = 'USD';
let globalBaseCurrency: CurrencyType = 'USD';
let globalUnitSystem: UnitSystemType = 'metric';
let globalFxRates: Record<string, number> = FALLBACK_USD_RATES;
let globalLoading = true;
let isInitialized = false;

const countrySetters = new Set<(val: string) => void>();
const currencySetters = new Set<(val: CurrencyType) => void>();
const baseCurrencySetters = new Set<(val: CurrencyType) => void>();
const unitSystemSetters = new Set<(val: UnitSystemType) => void>();
const fxRatesSetters = new Set<(val: Record<string, number>) => void>();
const loadingSetters = new Set<(val: boolean) => void>();

const detectDeviceCountryCode = (): string => {
  try {
    const calendars = Localization.getCalendars?.();
    const tzName = calendars?.[0]?.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzCountry = detectCountryFromTimezone(tzName);
    if (tzCountry) return tzCountry;

    const locales = Localization.getLocales();
    const region = locales[0]?.regionCode?.toUpperCase();
    if (region && /^[A-Z]{2}$/.test(region)) {
      return region;
    }
  } catch {
    // fallback
  }
  return 'US';
};

const initializeSettings = async () => {
  if (isInitialized) return;
  try {
    const [storedBaseCurrency, storedCurrency, storedUnit] = await Promise.all([
      AsyncStorage.getItem(BASE_CURRENCY_KEY),
      AsyncStorage.getItem(CURRENCY_KEY),
      AsyncStorage.getItem(UNIT_SYSTEM_KEY),
    ]);

    const detectedCountry = detectDeviceCountryCode();
    globalCountryCode = detectedCountry;
    const detectedCurrency = getCountryInfo(detectedCountry).currencyCode;

    globalCurrency = storedCurrency || detectedCurrency;
    globalBaseCurrency = storedBaseCurrency || storedCurrency || detectedCurrency;

    if (!storedBaseCurrency) {
      void AsyncStorage.setItem(BASE_CURRENCY_KEY, globalBaseCurrency);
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
    baseCurrencySetters.forEach((setter) => setter(globalBaseCurrency));
    unitSystemSetters.forEach((setter) => setter(globalUnitSystem));
    loadingSetters.forEach((setter) => setter(globalLoading));
  }

  // Refresh live FX rates in background (falls back to built-in rates if offline)
  try {
    const liveRates = await loadExchangeRates();
    globalFxRates = liveRates;
    fxRatesSetters.forEach((setter) => setter(liveRates));
  } catch {
    // keep fallback rates
  }
};

// Start load immediately
void initializeSettings();

export function useLocalization() {
  const [countryCode, setLocalCountryCode] = useState<string>(globalCountryCode);
  const [currency, setLocalCurrency] = useState<CurrencyType>(globalCurrency);
  const [baseCurrency, setLocalBaseCurrency] = useState<CurrencyType>(globalBaseCurrency);
  const [unitSystem, setLocalUnitSystem] = useState<UnitSystemType>(globalUnitSystem);
  const [fxRates, setLocalFxRates] = useState<Record<string, number>>(globalFxRates);
  const [loading, setLocalLoading] = useState<boolean>(globalLoading);

  useEffect(() => {
    countrySetters.add(setLocalCountryCode);
    currencySetters.add(setLocalCurrency);
    baseCurrencySetters.add(setLocalBaseCurrency);
    unitSystemSetters.add(setLocalUnitSystem);
    fxRatesSetters.add(setLocalFxRates);
    loadingSetters.add(setLocalLoading);

    // Sync values in case they changed before this component mounted
    setLocalCountryCode(globalCountryCode);
    setLocalCurrency(globalCurrency);
    setLocalBaseCurrency(globalBaseCurrency);
    setLocalUnitSystem(globalUnitSystem);
    setLocalFxRates(globalFxRates);
    setLocalLoading(globalLoading);

    return () => {
      countrySetters.delete(setLocalCountryCode);
      currencySetters.delete(setLocalCurrency);
      baseCurrencySetters.delete(setLocalBaseCurrency);
      unitSystemSetters.delete(setLocalUnitSystem);
      fxRatesSetters.delete(setLocalFxRates);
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
      await AsyncStorage.setItem(CURRENCY_KEY, info.currencyCode);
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

  const convertToDisplay = useCallback(
    (amountInBase: number | string): number => {
      const numericAmount = typeof amountInBase === 'string' ? parseFloat(amountInBase) || 0 : amountInBase;
      return convertCurrency(numericAmount, baseCurrency, currency, fxRates);
    },
    [baseCurrency, currency, fxRates],
  );

  const convertToBase = useCallback(
    (amountInDisplay: number | string): number => {
      const numericAmount = typeof amountInDisplay === 'string' ? parseFloat(amountInDisplay) || 0 : amountInDisplay;
      return convertCurrency(numericAmount, currency, baseCurrency, fxRates);
    },
    [baseCurrency, currency, fxRates],
  );

  const formatCurrency = useCallback(
    (amount: number | string, options?: { alreadyConverted?: boolean }): string => {
      const numericAmount = typeof amount === 'string' ? parseFloat(amount) || 0 : amount;
      const displayAmount = options?.alreadyConverted
        ? numericAmount
        : convertCurrency(numericAmount, baseCurrency, currency, fxRates);
      const symbol = getCurrencySymbol(currency);

      if (currency === 'CAD') {
        return `${symbol}${displayAmount.toFixed(2)} CAD`;
      }
      if (currency === 'AUD') {
        return `${symbol}${displayAmount.toFixed(2)} AUD`;
      }
      if (symbol.length > 1) {
        return `${symbol} ${displayAmount.toFixed(2)}`;
      }
      return `${symbol}${displayAmount.toFixed(2)}`;
    },
    [baseCurrency, currency, fxRates],
  );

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
    baseCurrency,
    currencySymbol,
    unitSystem,
    fxRates,
    setCountry,
    setCurrency,
    setUnitSystem,
    convertToDisplay,
    convertToBase,
    formatCurrency,
    formatWeight,
    loading,
  };
}


