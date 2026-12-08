export const BRAND = process.env.NEXT_PUBLIC_BRAND_NAME ?? 'GiveHope';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export type HeroVariant = 'illustration' | 'split' | 'search';
export const HERO_VARIANT = (process.env.NEXT_PUBLIC_HERO_VARIANT ?? 'illustration') as HeroVariant;
