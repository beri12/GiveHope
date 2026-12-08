import { Prisma } from '@prisma/client';

export const D = (v: number | string | Prisma.Decimal | null | undefined) => new Prisma.Decimal(v ?? 0);
export const sumDec = (xs: Array<Prisma.Decimal | number | string>) => xs.reduce<Prisma.Decimal>((a, b) => a.plus(D(b)), D(0));
/** Decimal → fixed 2dp string for JSON responses. */
export const money = (v: Prisma.Decimal | null | undefined) => (v == null ? null : D(v).toFixed(2));
