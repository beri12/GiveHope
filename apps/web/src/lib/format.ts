const CURRENCY_DIGITS: Record<string, number> = { jpy: 0, krw: 0, ugx: 0, rwf: 0 };

/** Formats integer minor units (cents). */
export function money(cents: number, currency = 'usd', opts: { exact?: boolean } = {}) {
  const cur = currency.toUpperCase();
  const digits = CURRENCY_DIGITS[currency.toLowerCase()] ?? 2;
  const value = cents / 10 ** digits;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: opts.exact ? digits : 0, minimumFractionDigits: opts.exact ? digits : 0 }).format(value);
}

/** Formats a decimal string from the API (e.g. "1200.50") without float arithmetic on the value. */
export function decimal(amount: string | null | undefined, currency = 'usd') {
  if (amount == null) return '—';
  const [w, f = '00'] = amount.split('.');
  const whole = Number(w).toLocaleString('en-US');
  const sym = new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? '';
  return `${sym}${whole}${f === '00' ? '' : '.' + f.padEnd(2, '0').slice(0, 2)}`;
}

export const compact = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const daysLeftLabel = (d: number | null | undefined) =>
  d == null ? 'No end date' : d === 0 ? 'Ends today' : `${d} day${d === 1 ? '' : 's'} left`;

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : shortDate(iso);
}

export const shortDate = (iso: string | Date) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const daysUntil = (iso: string | null | undefined) => (iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5) : null);

/** "WATER_SANITATION" → "Water sanitation" */
export const humanize = (s: string | null | undefined) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');

/** Converts a user-entered amount like "1,200.5" to a canonical decimal string "1200.50", or null if invalid. */
export function toDecimalString(input: string): string | null {
  const s = input.replace(/[,\s]/g, '');
  if (!/^\d{1,12}(\.\d{0,2})?$/.test(s)) return null;
  const [w, f = ''] = s.split('.');
  return `${String(Number(w))}.${(f + '00').slice(0, 2)}`;
}
