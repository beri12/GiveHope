import { randomBytes } from 'crypto';

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item';

/** Slug that is unique for the given model, using a short random suffix on collision. */
export async function uniqueSlug(title: string, exists: (slug: string) => Promise<unknown>): Promise<string> {
  const base = slugify(title);
  if (!(await exists(base))) return base;
  for (let i = 0; i < 5; i++) {
    const s = `${base}-${randomBytes(3).toString('hex')}`;
    if (!(await exists(s))) return s;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/** Converts a whole/decimal currency amount (number or string) to integer cents without float drift. */
export function toCents(amount: number | string): number {
  const [whole, frac = ''] = String(amount).split('.');
  const cents = (frac + '00').slice(0, 2);
  const sign = whole.startsWith('-') ? -1 : 1;
  return sign * (Math.abs(parseInt(whole || '0', 10)) * 100 + parseInt(cents, 10));
}

/** Basis-point percentage of an integer cent amount, rounded half-up. Integer-only. */
export const bpsOf = (cents: number, bps: number) => Math.floor((cents * bps + 5000) / 10000);

export const pick = <T extends object, K extends keyof T>(o: T, keys: readonly K[]): Pick<T, K> =>
  Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]])) as Pick<T, K>;
