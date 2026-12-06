import AsyncStorage from '@react-native-async-storage/async-storage';

const FX_CACHE_KEY = '@pethorizon_fx_rates_v1';
const FX_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const FX_ENDPOINT = 'https://open.er-api.com/v6/latest/USD';

/**
 * Fallback exchange rates relative to 1 USD.
 * Used immediately on startup and whenever offline.
 */
export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.38,
  AUD: 1.53,
  PKR: 278.5,
  INR: 84.5,
  AED: 3.67,
  SAR: 3.75,
  BDT: 119.5,
  TRY: 34.5,
  QAR: 3.64,
  KWD: 0.31,
  OMR: 0.385,
  BHD: 0.377,
  MYR: 4.45,
  SGD: 1.34,
  IDR: 15850,
  PHP: 58.2,
  JPY: 153.5,
  CNY: 7.24,
  KRW: 1395,
  THB: 34.6,
  VND: 25400,
  LKR: 293,
  NPR: 135.2,
  EGP: 49.5,
  NGN: 1650,
  ZAR: 18.1,
  KES: 129,
  BRL: 5.8,
  MXN: 20.3,
  NZD: 1.69,
  HKD: 7.78,
  CHF: 0.88,
  SEK: 10.9,
  NOK: 11.0,
  DKK: 6.88,
  PLN: 4.05,
};

interface CachedFxRates {
  timestamp: number;
  rates: Record<string, number>;
}

/**
 * Loads cached exchange rates and refreshes from the network if stale (> 12h).
 * Always resolves to a valid rate map (never throws).
 */
export async function loadExchangeRates(): Promise<Record<string, number>> {
  let cachedRates: Record<string, number> | null = null;
  let isFresh = false;

  try {
    const raw = await AsyncStorage.getItem(FX_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedFxRates;
      if (parsed && parsed.rates && typeof parsed.timestamp === 'number') {
        cachedRates = { ...FALLBACK_USD_RATES, ...parsed.rates };
        isFresh = Date.now() - parsed.timestamp < FX_CACHE_TTL_MS;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  if (isFresh && cachedRates) {
    return cachedRates;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(FX_ENDPOINT, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
      if (data?.rates && typeof data.rates.USD === 'number') {
        const merged = { ...FALLBACK_USD_RATES, ...data.rates };
        const payload: CachedFxRates = { timestamp: Date.now(), rates: merged };
        void AsyncStorage.setItem(FX_CACHE_KEY, JSON.stringify(payload));
        return merged;
      }
    }
  } catch {
    // Network unavailable or timed out — fall back to cached or built-in rates
  }

  return cachedRates ?? FALLBACK_USD_RATES;
}

/**
 * Converts a numeric amount from `fromCurrency` to `toCurrency` using USD-based rates.
 */
export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number> = FALLBACK_USD_RATES,
): number {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric === 0) return 0;

  const from = (fromCurrency || 'USD').trim().toUpperCase();
  const to = (toCurrency || 'USD').trim().toUpperCase();
  if (from === to) return numeric;

  const fromRate = rates[from] ?? FALLBACK_USD_RATES[from];
  const toRate = rates[to] ?? FALLBACK_USD_RATES[to];

  if (!fromRate || !toRate || fromRate <= 0 || toRate <= 0) {
    return numeric;
  }

  const usdAmount = numeric / fromRate;
  return usdAmount * toRate;
}
