import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Campaign, Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/decorators';
import { assertCanManage, assertOrgRole, canManage } from '../common/access';
import { uniqueSlug } from '../common/util';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { CampaignUpdateDto, CreateCampaignDto, ListCampaignsQuery, ModerateDto, UpdateCampaignDto } from './dto/campaign.dto';

const organizerSelect = { select: { id: true, name: true, avatarUrl: true } } as const;
const include = { organizer: organizerSelect, organization: { select: { id: true, slug: true, name: true, verificationStatus: true } } } as const;
export const PUBLIC_STATUSES = ['ACTIVE', 'COMPLETED', 'CLOSED'] as const;

export function present(c: Campaign & { organizer?: Pick<User, 'id' | 'name' | 'avatarUrl'> }) {
  const pct = c.goalCents ? Math.floor((c.raisedCents * 100) / c.goalCents) : 0;
  const daysLeft = c.endsAt ? Math.max(0, Math.ceil((c.endsAt.getTime() - Date.now()) / 864e5)) : null;
  const { moderationNote: _m, deletedAt: _d, ...rest } = c;
  return { ...rest, pct, daysLeft };
}
const presentOwn = (c: Campaign & { organizer?: Pick<User, 'id' | 'name' | 'avatarUrl'> }) => ({ ...present(c), moderationNote: c.moderationNote });

@Injectable()
export class CampaignsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService) {}

  async list(query: ListCampaignsQuery) {
    const { q, category, region, sort = 'trending', page = 1, pageSize = 12, verified } = query;
    const where: Prisma.CampaignWhereInput = {
      status: 'ACTIVE',
      deletedAt: null,
      ...(category ? { category } : {}),
      ...(verified === 'true' ? { verificationStatus: 'VERIFIED' } : {}),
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
      const rows = await this.prisma.campaign.findMany({ where, include, take: 500 });
      const sorted = rows.map(present).sort((a, b) => b.pct - a.pct);
      return { items: sorted.slice((page - 1) * pageSize, page * pageSize), total: sorted.length, page, pageSize };
    }

    const orderBy: Prisma.CampaignOrderByWithRelationInput[] =
      sort === 'recent' ? [{ createdAt: 'desc' }]
      : sort === 'funded' ? [{ raisedCents: 'desc' }]
      : sort === 'closing_soon' ? [{ endsAt: { sort: 'asc', nulls: 'last' } }]
      : [{ supporterCount: 'desc' }, { createdAt: 'desc' }];

    const [items, total] = await this.prisma.$transaction([
      this.prisma.campaign.findMany({ where, orderBy, include, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.campaign.count({ where }),
    ]);
    return { items: items.map(present), total, page, pageSize };
  }

  async stats() {
    const live = { deletedAt: null, status: { in: [...PUBLIC_STATUSES] } } satisfies Prisma.CampaignWhereInput;
    const [agg, campaigns, donations, demo, byCategory, verifiedDonations] = await Promise.all([
      this.prisma.campaign.aggregate({ where: live, _sum: { raisedCents: true } }),
      this.prisma.campaign.count({ where: live }),
      this.prisma.donation.count({ where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] } } }),
      this.prisma.campaign.count({ where: { ...live, isDemo: true } }),
      this.prisma.campaign.groupBy({ by: ['category'], _count: { _all: true }, where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.donation.aggregate({ where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] }, payment: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] } } }, _sum: { amountCents: true, refundedCents: true } }),
    ]);
    return {
      raisedCents: agg._sum.raisedCents ?? 0,
      /** Net of refunds, only donations confirmed by a payment provider webhook. */
      providerConfirmedCents: (verifiedDonations._sum.amountCents ?? 0) - (verifiedDonations._sum.refundedCents ?? 0),
      campaigns,
      demoCampaigns: demo,
      donations,
      categories: Object.fromEntries(byCategory.map((r) => [r.category, r._count._all])),
    };
  }

  async bySlug(slug: string, user?: AuthUser) {
    const c = await this.prisma.campaign.findUnique({ where: { slug }, include });
    if (!c || c.deletedAt) throw new NotFoundException('Campaign not found');
    const isPublic = (PUBLIC_STATUSES as readonly string[]).includes(c.status);
    const manager = await canManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'campaign.moderate');
    if (!isPublic && !manager) throw new NotFoundException('Campaign not found');
    return { ...(manager ? presentOwn(c) : present(c)), canManage: manager };
  }

  async related(slug: string) {
    const c = await this.prisma.campaign.findUnique({ where: { slug }, select: { id: true, category: true } });
    if (!c) return [];
    const rows = await this.prisma.campaign.findMany({
      where: { category: c.category, status: 'ACTIVE', deletedAt: null, id: { not: c.id } }, include, take: 3, orderBy: { supporterCount: 'desc' },
    });
    return rows.map(present);
  }

  async mine(userId: string) {
    const rows = await this.prisma.campaign.findMany({
      where: { deletedAt: null, OR: [{ organizerId: userId }, { organization: { members: { some: { userId, role: { in: ['OWNER', 'ADMIN', 'EDITOR', 'FINANCE'] } } } } }] },
      orderBy: { updatedAt: 'desc' }, include,
    });
    return rows.map(presentOwn);
  }

  async create(user: AuthUser, dto: CreateCampaignDto) {
    if (dto.organizationId) await assertOrgRole(this.prisma, dto.organizationId, user, 'EDITOR');
    const slug = await uniqueSlug(dto.title, (s) => this.prisma.campaign.findUnique({ where: { slug: s } }));
    const { goal, endsAt, submit, ...rest } = dto;
    const c = await this.prisma.campaign.create({
      data: {
        ...rest,
        slug,
        summary: dto.story.split('\n')[0].slice(0, 220),
        region: dto.region ?? 'United States',
        goalCents: goal * 100,
        endsAt: endsAt ? new Date(endsAt) : new Date(Date.now() + 60 * 864e5),
        organizerId: user.id,
        status: submit ? 'PENDING_REVIEW' : 'DRAFT',
        submittedAt: submit ? new Date() : null,
      },
      include,
    });
    await this.audit.log(user.id, submit ? 'campaign.submit' : 'campaign.draft', 'Campaign', c.id);
    return presentOwn(c);
  }

  private async load(id: string) {
    const c = await this.prisma.campaign.findUnique({ where: { id } });
    if (!c || c.deletedAt) throw new NotFoundException('Campaign not found');
    return c;
  }

  async update(user: AuthUser, id: string, dto: UpdateCampaignDto) {
    const existing = await this.load(id);
    await assertCanManage(this.prisma, user, { ownerId: existing.organizerId, organizationId: existing.organizationId }, 'campaign.moderate');
    if (['CLOSED', 'COMPLETED'].includes(existing.status)) throw new BadRequestException('Closed campaigns cannot be edited');
    const { goal, endsAt, story, ...rest } = dto;
    const c = await this.prisma.campaign.update({
      where: { id },
      data: {
        ...rest,
        ...(story ? { story, summary: story.split('\n')[0].slice(0, 220) } : {}),
        ...(goal ? { goalCents: goal * 100 } : {}),
        ...(endsAt ? { endsAt: new Date(endsAt) } : {}),
      },
      include,
    });
    return presentOwn(c);
  }

  async submit(user: AuthUser, id: string) {
    const c = await this.load(id);
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId });
    if (!['DRAFT', 'REJECTED'].includes(c.status)) throw new BadRequestException(`Cannot submit a campaign that is ${c.status}`);
    const updated = await this.prisma.campaign.update({ where: { id }, data: { status: 'PENDING_REVIEW', submittedAt: new Date() }, include });
    await this.audit.log(user.id, 'campaign.submit', 'Campaign', id);
    return presentOwn(updated);
  }

  async moderationQueue() {
    const rows = await this.prisma.campaign.findMany({ where: { status: 'PENDING_REVIEW', deletedAt: null }, orderBy: { submittedAt: 'asc' }, include });
    return rows.map(presentOwn);
  }

  async moderate(user: AuthUser, id: string, dto: ModerateDto) {
    const c = await this.load(id);
    const allowed: Record<ModerateDto['decision'], string[]> = {
      APPROVE: ['PENDING_REVIEW'], REJECT: ['PENDING_REVIEW'], SUSPEND: ['ACTIVE'], REINSTATE: ['SUSPENDED'],
    };
    if (!allowed[dto.decision].includes(c.status)) throw new BadRequestException(`Cannot ${dto.decision.toLowerCase()} a campaign that is ${c.status}`);
    if (dto.decision !== 'APPROVE' && !dto.note?.trim()) throw new BadRequestException('A note explaining the decision is required');
    const status = ({ APPROVE: 'ACTIVE', REJECT: 'REJECTED', SUSPEND: 'SUSPENDED', REINSTATE: 'ACTIVE' } as const)[dto.decision];
    const updated = await this.prisma.campaign.update({
      where: { id },
      data: { status, moderationNote: dto.note ?? null, ...(status === 'ACTIVE' && !c.publishedAt ? { publishedAt: new Date() } : {}) },
      include,
    });
    await this.audit.log(user.id, `campaign.${dto.decision.toLowerCase()}`, 'Campaign', id, { note: dto.note ?? null, from: c.status, to: status });
    const approved = status === 'ACTIVE';
    await this.notify.notify(
      c.organizerId, approved ? 'campaign.approved' : 'campaign.rejected',
      approved ? `"${c.title}" is live` : `"${c.title}" was ${status.toLowerCase()}`,
      dto.note, `/campaigns/${c.slug}`, { email: true },
    );
    return presentOwn(updated);
  }

  async close(user: AuthUser, id: string) {
    const c = await this.load(id);
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'campaign.moderate');
    if (c.status !== 'ACTIVE') throw new BadRequestException('Only active campaigns can be closed');
    const updated = await this.prisma.campaign.update({ where: { id }, data: { status: 'CLOSED', closedAt: new Date() }, include });
    await this.audit.log(user.id, 'campaign.close', 'Campaign', id);
    return presentOwn(updated);
  }

  async remove(user: AuthUser, id: string) {
    const c = await this.load(id);
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'campaign.moderate');
    const hasMoney = await this.prisma.donation.count({ where: { campaignId: id, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] } } });
    if (hasMoney) throw new BadRequestException('Campaigns that received donations cannot be deleted; close them instead');
    await this.prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log(user.id, 'campaign.delete', 'Campaign', id);
    return { ok: true };
  }

  /** Direct verification decision (legacy endpoint). Records a Verification row for the audit trail. */
  async setVerified(user: AuthUser, id: string, verified: boolean, note?: string) {
    const c = await this.load(id);
    await this.prisma.$transaction([
      this.prisma.verification.create({
        data: {
          subjectType: 'CAMPAIGN', subjectId: id, requesterId: c.organizerId, status: verified ? 'VERIFIED' : 'REJECTED',
          reviewerId: user.id, decisionNote: note ?? 'Direct moderator decision', decidedAt: new Date(),
        },
      }),
      this.prisma.campaign.update({ where: { id }, data: { verified, verificationStatus: verified ? 'VERIFIED' : 'REJECTED' } }),
    ]);
    await this.audit.log(user.id, verified ? 'campaign.verify' : 'campaign.unverify', 'Campaign', id);
    return this.bySlug(c.slug, user);
  }

  async trackShare(id: string) {
    await this.prisma.campaign.updateMany({ where: { id, deletedAt: null }, data: { shareCount: { increment: 1 } } });
    return { ok: true };
  }

  // ── Updates ──
  updates(id: string) {
    return this.prisma.campaignUpdate.findMany({ where: { campaignId: id }, orderBy: { createdAt: 'desc' } });
  }

  async postUpdate(user: AuthUser, id: string, dto: CampaignUpdateDto) {
    const c = await this.load(id);
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId });
    if (!(PUBLIC_STATUSES as readonly string[]).includes(c.status)) throw new BadRequestException('Updates can be posted once the campaign is live');
    const u = await this.prisma.campaignUpdate.create({ data: { campaignId: id, authorId: user.id, ...dto } });
    const [donors, followers] = await Promise.all([
      this.prisma.donation.findMany({ where: { campaignId: id, status: 'SUCCEEDED', userId: { not: null } }, select: { userId: true }, distinct: ['userId'] }),
      this.prisma.follow.findMany({ where: { subjectType: 'CAMPAIGN', subjectId: id }, select: { userId: true } }),
    ]);
    await this.notify.notifyMany(
      [...donors.map((d) => d.userId!), ...followers.map((f) => f.userId)].filter((x) => x !== user.id),
      'campaign.update', `Update: ${c.title}`, dto.title, `/campaigns/${c.slug}#updates`,
    );
    return u;
  }
}
