export interface CountryCurrencyInfo {
  countryCode: string;
  countryName: string;
  flag: string;
  currencyCode: string;
  currencyName: string;
  symbol: string;
}

export function countryFlagEmoji(countryCode: string): string {
  const code = (countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '🌐';
  const offset = 127397;
  return String.fromCodePoint(code.charCodeAt(0) + offset, code.charCodeAt(1) + offset);
}

const RAW_COUNTRIES: Omit<CountryCurrencyInfo, 'flag'>[] = [
  { countryCode: 'PK', countryName: 'Pakistan', currencyCode: 'PKR', currencyName: 'Pakistani Rupee', symbol: 'Rs' },
  { countryCode: 'IN', countryName: 'India', currencyCode: 'INR', currencyName: 'Indian Rupee', symbol: '₹' },
  { countryCode: 'AE', countryName: 'United Arab Emirates', currencyCode: 'AED', currencyName: 'UAE Dirham', symbol: 'AED' },
  { countryCode: 'SA', countryName: 'Saudi Arabia', currencyCode: 'SAR', currencyName: 'Saudi Riyal', symbol: 'SAR' },
  { countryCode: 'US', countryName: 'United States', currencyCode: 'USD', currencyName: 'United States Dollar', symbol: '$' },
  { countryCode: 'GB', countryName: 'United Kingdom', currencyCode: 'GBP', currencyName: 'British Pound', symbol: '£' },
  { countryCode: 'CA', countryName: 'Canada', currencyCode: 'CAD', currencyName: 'Canadian Dollar', symbol: '$' },
  { countryCode: 'AU', countryName: 'Australia', currencyCode: 'AUD', currencyName: 'Australian Dollar', symbol: '$' },
  { countryCode: 'BD', countryName: 'Bangladesh', currencyCode: 'BDT', currencyName: 'Bangladeshi Taka', symbol: '৳' },
  { countryCode: 'TR', countryName: 'Turkey', currencyCode: 'TRY', currencyName: 'Turkish Lira', symbol: '₺' },
  { countryCode: 'QA', countryName: 'Qatar', currencyCode: 'QAR', currencyName: 'Qatari Riyal', symbol: 'QAR' },
  { countryCode: 'KW', countryName: 'Kuwait', currencyCode: 'KWD', currencyName: 'Kuwaiti Dinar', symbol: 'KWD' },
  { countryCode: 'OM', countryName: 'Oman', currencyCode: 'OMR', currencyName: 'Omani Rial', symbol: 'OMR' },
  { countryCode: 'BH', countryName: 'Bahrain', currencyCode: 'BHD', currencyName: 'Bahraini Dinar', symbol: 'BHD' },
  { countryCode: 'MY', countryName: 'Malaysia', currencyCode: 'MYR', currencyName: 'Malaysian Ringgit', symbol: 'RM' },
  { countryCode: 'SG', countryName: 'Singapore', currencyCode: 'SGD', currencyName: 'Singapore Dollar', symbol: 'S$' },
  { countryCode: 'ID', countryName: 'Indonesia', currencyCode: 'IDR', currencyName: 'Indonesian Rupiah', symbol: 'Rp' },
  { countryCode: 'PH', countryName: 'Philippines', currencyCode: 'PHP', currencyName: 'Philippine Peso', symbol: '₱' },
  { countryCode: 'JP', countryName: 'Japan', currencyCode: 'JPY', currencyName: 'Japanese Yen', symbol: '¥' },
  { countryCode: 'CN', countryName: 'China', currencyCode: 'CNY', currencyName: 'Chinese Yuan', symbol: '¥' },
  { countryCode: 'KR', countryName: 'South Korea', currencyCode: 'KRW', currencyName: 'South Korean Won', symbol: '₩' },
  { countryCode: 'TH', countryName: 'Thailand', currencyCode: 'THB', currencyName: 'Thai Baht', symbol: '฿' },
  { countryCode: 'VN', countryName: 'Vietnam', currencyCode: 'VND', currencyName: 'Vietnamese Dong', symbol: '₫' },
  { countryCode: 'LK', countryName: 'Sri Lanka', currencyCode: 'LKR', currencyName: 'Sri Lankan Rupee', symbol: 'Rs' },
  { countryCode: 'NP', countryName: 'Nepal', currencyCode: 'NPR', currencyName: 'Nepalese Rupee', symbol: 'Rs' },
  { countryCode: 'EG', countryName: 'Egypt', currencyCode: 'EGP', currencyName: 'Egyptian Pound', symbol: 'E£' },
  { countryCode: 'NG', countryName: 'Nigeria', currencyCode: 'NGN', currencyName: 'Nigerian Naira', symbol: '₦' },
  { countryCode: 'ZA', countryName: 'South Africa', currencyCode: 'ZAR', currencyName: 'South African Rand', symbol: 'R' },
  { countryCode: 'KE', countryName: 'Kenya', currencyCode: 'KES', currencyName: 'Kenyan Shilling', symbol: 'KSh' },
  { countryCode: 'BR', countryName: 'Brazil', currencyCode: 'BRL', currencyName: 'Brazilian Real', symbol: 'R$' },
  { countryCode: 'MX', countryName: 'Mexico', currencyCode: 'MXN', currencyName: 'Mexican Peso', symbol: 'MX$' },
  { countryCode: 'NZ', countryName: 'New Zealand', currencyCode: 'NZD', currencyName: 'New Zealand Dollar', symbol: 'NZ$' },
  { countryCode: 'HK', countryName: 'Hong Kong', currencyCode: 'HKD', currencyName: 'Hong Kong Dollar', symbol: 'HK$' },
  { countryCode: 'CH', countryName: 'Switzerland', currencyCode: 'CHF', currencyName: 'Swiss Franc', symbol: 'CHF' },
  { countryCode: 'SE', countryName: 'Sweden', currencyCode: 'SEK', currencyName: 'Swedish Krona', symbol: 'kr' },
  { countryCode: 'NO', countryName: 'Norway', currencyCode: 'NOK', currencyName: 'Norwegian Krone', symbol: 'kr' },
  { countryCode: 'DK', countryName: 'Denmark', currencyCode: 'DKK', currencyName: 'Danish Krone', symbol: 'kr' },
  { countryCode: 'PL', countryName: 'Poland', currencyCode: 'PLN', currencyName: 'Polish Zloty', symbol: 'zł' },
  { countryCode: 'DE', countryName: 'Germany', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'FR', countryName: 'France', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'IT', countryName: 'Italy', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'ES', countryName: 'Spain', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'NL', countryName: 'Netherlands', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'BE', countryName: 'Belgium', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'AT', countryName: 'Austria', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'IE', countryName: 'Ireland', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'PT', countryName: 'Portugal', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'GR', countryName: 'Greece', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
  { countryCode: 'FI', countryName: 'Finland', currencyCode: 'EUR', currencyName: 'European Euro', symbol: '€' },
];

export const COUNTRY_CURRENCIES: CountryCurrencyInfo[] = RAW_COUNTRIES.map((c) => ({
  ...c,
  flag: countryFlagEmoji(c.countryCode),
}));

export const FIXED_MAJOR_CURRENCIES: {
  value: string;
  label: string;
  symbol: string;
  flag: string;
}[] = [
  { value: 'USD', label: 'United States Dollar', symbol: '$', flag: '🇺🇸' },
  { value: 'EUR', label: 'European Euro', symbol: '€', flag: '🇪🇺' },
  { value: 'GBP', label: 'United Kingdom Pound', symbol: '£', flag: '🇬🇧' },
  { value: 'CAD', label: 'Canadian Dollar', symbol: '$', flag: '🇨🇦' },
  { value: 'AUD', label: 'Australian Dollar', symbol: '$', flag: '🇦🇺' },
];

export function getCountryInfo(countryCode?: string | null): CountryCurrencyInfo {
  const code = (countryCode || '').trim().toUpperCase();
  const found = COUNTRY_CURRENCIES.find((c) => c.countryCode === code);
  if (found) return found;
  return COUNTRY_CURRENCIES.find((c) => c.countryCode === 'US')!;
}

export function getCurrencySymbol(currencyCode?: string | null): string {
  const code = (currencyCode || 'USD').trim().toUpperCase();
  const fromFixed = FIXED_MAJOR_CURRENCIES.find((c) => c.value === code);
  if (fromFixed) return fromFixed.symbol;
  const fromCountry = COUNTRY_CURRENCIES.find((c) => c.currencyCode === code);
  if (fromCountry) return fromCountry.symbol;
  return code;
}

export function detectCountryFromTimezone(tzString?: string | null): string | null {
  const tz = String(tzString || '').toLowerCase();
  if (!tz) return null;
  if (tz.includes('karachi') || tz.includes('pakistan')) return 'PK';
  if (tz.includes('kolkata') || tz.includes('calcutta') || tz.includes('india')) return 'IN';
  if (tz.includes('dubai')) return 'AE';
  if (tz.includes('riyadh')) return 'SA';
  if (tz.includes('dhaka')) return 'BD';
  if (tz.includes('istanbul')) return 'TR';
  if (tz.includes('qatar')) return 'QA';
  if (tz.includes('kuwait')) return 'KW';
  if (tz.includes('muscat')) return 'OM';
  if (tz.includes('bahrain')) return 'BH';
  if (tz.includes('kuala_lumpur')) return 'MY';
  if (tz.includes('singapore')) return 'SG';
  if (tz.includes('jakarta')) return 'ID';
  if (tz.includes('manila')) return 'PH';
  if (tz.includes('tokyo')) return 'JP';
  if (tz.includes('shanghai') || tz.includes('beijing')) return 'CN';
  if (tz.includes('seoul')) return 'KR';
  if (tz.includes('bangkok')) return 'TH';
  if (tz.includes('colombo')) return 'LK';
  if (tz.includes('kathmandu')) return 'NP';
  if (tz.includes('london')) return 'GB';
  if (tz.includes('toronto') || tz.includes('vancouver') || tz.includes('montreal')) return 'CA';
  if (tz.includes('sydney') || tz.includes('melbourne')) return 'AU';
  if (tz.includes('berlin')) return 'DE';
  if (tz.includes('paris')) return 'FR';
  if (tz.includes('rome')) return 'IT';
  if (tz.includes('madrid')) return 'ES';
  if (tz.includes('amsterdam')) return 'NL';
  return null;
}
