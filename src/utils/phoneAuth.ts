export interface CountryOption {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
  groups: number[];
}

export const COUNTRIES: CountryOption[] = [
  { iso: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', minDigits: 10, maxDigits: 10, groups: [5, 5] },
  { iso: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', minDigits: 10, maxDigits: 10, groups: [4, 6] },
  { iso: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', minDigits: 10, maxDigits: 11, groups: [3, 4, 4] },
  { iso: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', minDigits: 9, maxDigits: 9, groups: [1, 2, 2, 2, 2] },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', minDigits: 8, maxDigits: 8, groups: [4, 4] },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', minDigits: 10, maxDigits: 10, groups: [2, 4, 4] },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', minDigits: 9, maxDigits: 10, groups: [2, 4, 4] },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', minDigits: 10, maxDigits: 11, groups: [2, 5, 4] },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', minDigits: 10, maxDigits: 10, groups: [2, 4, 4] },
  { iso: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', minDigits: 9, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', minDigits: 9, maxDigits: 12, groups: [3, 4, 5] },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', minDigits: 9, maxDigits: 10, groups: [2, 4, 4] },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', minDigits: 9, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', minDigits: 8, maxDigits: 10, groups: [2, 3, 4] },
  { iso: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'IL', name: 'Israel', dialCode: '+972', flag: '🇮🇱', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', minDigits: 9, maxDigits: 9, groups: [3, 3, 3] },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', minDigits: 10, maxDigits: 10, groups: [3, 7] },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', minDigits: 10, maxDigits: 10, groups: [4, 6] },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', minDigits: 9, maxDigits: 9, groups: [2, 3, 4] },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', minDigits: 10, maxDigits: 10, groups: [3, 3, 4] },
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // India +91

export function filterCountries(query: string): CountryOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return COUNTRIES;
  const normalizedDial = q.startsWith('+') ? q : `+${q}`;
  return COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.iso.toLowerCase().includes(q) ||
      c.dialCode.includes(q) ||
      c.dialCode.includes(normalizedDial)
  );
}

export function extractDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function formatNationalPhone(raw: string, country: CountryOption): string {
  const digits = extractDigits(raw).slice(0, country.maxDigits);
  if (!digits) return '';
  const parts: string[] = [];
  let cursor = 0;
  for (const size of country.groups) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }
  if (cursor < digits.length) {
    parts.push(digits.slice(cursor));
  }
  return parts.join(' ');
}

export function validatePhoneInput(
  raw: string,
  country: CountryOption
): { e164: string | null; error: string | null } {
  const digits = extractDigits(raw);
  if (!digits) {
    return { e164: null, error: 'Enter your phone number.' };
  }
  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    return {
      e164: null,
      error: `Enter a valid ${country.name} phone number (${country.minDigits === country.maxDigits ? country.minDigits : `${country.minDigits}-${country.maxDigits}`} digits).`,
    };
  }
  return { e164: `${country.dialCode}${digits}`, error: null };
}
