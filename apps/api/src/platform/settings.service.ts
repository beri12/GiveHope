import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Platform fee configuration. Basis points (1% = 100 bps) — integer maths only. */
export type FeeConfig = {
  defaultBps: number;
  /** Overrides keyed by "<country|*>:<campaignCategory|*>", most specific wins. */
  overrides: Record<string, number>;
  /** Shown to donors and organizers before they commit. */
  disclosure: string;
};

export const DEFAULT_SETTINGS: Record<string, Prisma.InputJsonValue> = {
  fees: {
    defaultBps: 0,
    overrides: {},
    disclosure: 'Givora charges no platform fee on personal fundraisers. Payment processors deduct their own processing fees.',
  } satisfies FeeConfig,
  homepage: { featuredCampaignIds: [], featuredProjectIds: [], featuredInnovationIds: [], announcement: '' },
  payments: { enabledProviders: ['sandbox'], allowTips: true },
};

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async get<T = unknown>(key: string): Promise<T> {
    const row = await this.prisma.platformSetting.findUnique({ where: { key } });
    return (row?.value ?? DEFAULT_SETTINGS[key] ?? null) as T;
  }

  async all() {
    const rows = await this.prisma.platformSetting.findMany();
    return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  set(key: string, value: Prisma.InputJsonValue, userId: string) {
    return this.prisma.platformSetting.upsert({ where: { key }, create: { key, value, updatedById: userId }, update: { value, updatedById: userId } });
  }

  async feeBps(country: string | null, category: string | null): Promise<number> {
    const f = await this.get<FeeConfig>('fees');
    const keys = [`${country}:${category}`, `${country}:*`, `*:${category}`];
    for (const k of keys) if (f.overrides?.[k] != null) return f.overrides[k];
    return f.defaultBps ?? 0;
  }
}
