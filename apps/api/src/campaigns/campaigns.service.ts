import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Campaign, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/decorators';
import { CreateCampaignDto, ListCampaignsQuery, UpdateCampaignDto } from './dto/campaign.dto';

const organizerSelect = { select: { id: true, name: true, avatarUrl: true } } as const;

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export function present(c: Campaign & { organizer?: Pick<User, 'id' | 'name' | 'avatarUrl'> }) {
  const pct = c.goalCents ? Math.round((c.raisedCents / c.goalCents) * 100) : 0;
  const daysLeft = c.endsAt ? Math.max(0, Math.ceil((c.endsAt.getTime() - Date.now()) / 864e5)) : null;
  return { ...c, pct, daysLeft };
}

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService) {}

  async list(query: ListCampaignsQuery) {
    const { q, category, region, sort = 'trending', page = 1, pageSize = 12 } = query;
    const where: Prisma.CampaignWhereInput = {
      status: 'ACTIVE',
      ...(category ? { category } : {}),
      ...(region && region !== 'Anywhere' ? { region } : {}),
      ...(q ? {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { summary: { contains: q, mode: 'insensitive' } },
          { location: { contains: q, mode: 'insensitive' } },
          { organizer: { name: { contains: q, mode: 'insensitive' } } },
        ],
      } : {}),
    };

    if (sort === 'close') {
      // Progress ratio can't be ordered natively by Prisma — sort a bounded window in memory.
      const rows = await this.prisma.campaign.findMany({ where, include: { organizer: organizerSelect }, take: 500 });
      const sorted = rows.map(present).sort((a, b) => b.pct - a.pct);
      return { items: sorted.slice((page - 1) * pageSize, page * pageSize), total: sorted.length, page, pageSize };
    }

    const orderBy: Prisma.CampaignOrderByWithRelationInput =
      sort === 'recent' ? { createdAt: 'desc' } : sort === 'funded' ? { raisedCents: 'desc' } : { supporterCount: 'desc' };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.campaign.findMany({ where, orderBy, include: { organizer: organizerSelect }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.campaign.count({ where }),
    ]);
    return { items: items.map(present), total, page, pageSize };
  }

  async stats() {
    const [agg, campaigns, donors] = await Promise.all([
      this.prisma.campaign.aggregate({ _sum: { raisedCents: true } }),
      this.prisma.campaign.count(),
      this.prisma.donation.count({ where: { status: 'SUCCEEDED' } }),
    ]);
    const byCategory = await this.prisma.campaign.groupBy({ by: ['category'], _count: { _all: true }, where: { status: 'ACTIVE' } });
    return {
      raisedCents: agg._sum.raisedCents ?? 0,
      campaigns,
      donations: donors,
      categories: Object.fromEntries(byCategory.map((r) => [r.category, r._count._all])),
    };
  }

  async bySlug(slug: string) {
    const c = await this.prisma.campaign.findUnique({ where: { slug }, include: { organizer: organizerSelect } });
    if (!c) throw new NotFoundException('Campaign not found');
    return present(c);
  }

  async mine(userId: string) {
    const rows = await this.prisma.campaign.findMany({ where: { organizerId: userId }, orderBy: { updatedAt: 'desc' } });
    return rows.map(present);
  }

  async create(user: AuthUser, dto: CreateCampaignDto) {
    const base = slugify(dto.title);
    const slug = (await this.prisma.campaign.findUnique({ where: { slug: base } })) ? `${base}-${Date.now().toString(36)}` : base;
    const { goal, endsAt, ...rest } = dto;
    const c = await this.prisma.campaign.create({
      data: {
        ...rest,
        slug,
        summary: dto.story.split('\n')[0].slice(0, 220),
        region: dto.region ?? 'United States',
        goalCents: goal * 100,
        endsAt: endsAt ? new Date(endsAt) : new Date(Date.now() + 60 * 864e5),
        organizerId: user.id,
      },
      include: { organizer: organizerSelect },
    });
    return present(c);
  }

  async update(user: AuthUser, id: string, dto: UpdateCampaignDto) {
    const existing = await this.prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.organizerId !== user.id && user.role !== 'ADMIN') throw new ForbiddenException();
    const { goal, endsAt, ...rest } = dto;
    const c = await this.prisma.campaign.update({
      where: { id },
      data: { ...rest, ...(goal ? { goalCents: goal * 100 } : {}), ...(endsAt ? { endsAt: new Date(endsAt) } : {}) },
      include: { organizer: organizerSelect },
    });
    return present(c);
  }

  async setVerified(id: string, verified: boolean) {
    return present(await this.prisma.campaign.update({ where: { id }, data: { verified } }));
  }

  async trackShare(id: string) {
    await this.prisma.campaign.update({ where: { id }, data: { shareCount: { increment: 1 } } });
    return { ok: true };
  }
}
