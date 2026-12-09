import { Controller, Get, Module, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { OptionalJwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';

const TYPES = ['all', 'campaigns', 'innovations', 'projects', 'opportunities', 'organizations', 'providers'] as const;
class SearchQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsIn(TYPES as unknown as string[]) type?: (typeof TYPES)[number];
  @IsOptional() @IsString() @MaxLength(60) country?: string;
}

/** One search box across every module. Each result carries its type and a canonical link. */
@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private prisma: PrismaService) {}

  @Get() @UseGuards(OptionalJwtAuthGuard)
  async search(@Query() sq: SearchQuery, @CurrentUser() user?: AuthUser) {
    const q = sq.q?.trim() ?? '';
    const type = sq.type ?? 'all';
    const take = type === 'all' ? 4 : 24;
    const has = (t: string) => type === 'all' || type === t;
    const text = (fields: string[]) => (q ? { OR: fields.map((f) => ({ [f]: { contains: q, mode: 'insensitive' } })) } : {});
    const country = (field: string) => (sq.country ? { [field]: { contains: sq.country, mode: 'insensitive' } } : {});
    const now = new Date();

    const [campaigns, innovations, projects, opportunities, organizations, providers] = await Promise.all([
      has('campaigns') ? this.prisma.campaign.findMany({ where: { status: 'ACTIVE', deletedAt: null, ...text(['title', 'summary', 'location']), ...country('location') }, take, orderBy: { supporterCount: 'desc' }, select: { id: true, slug: true, title: true, summary: true, location: true, raisedCents: true, goalCents: true, currency: true, verificationStatus: true, isDemo: true, coverUrl: true, category: true } }) : [],
      has('innovations') ? this.prisma.innovation.findMany({ where: { status: 'PUBLISHED', deletedAt: null, visibility: user ? { in: ['PUBLIC', 'REGISTERED'] } : 'PUBLIC', ...text(['title', 'summary']), ...country('country') }, take, orderBy: { supportCount: 'desc' }, select: { id: true, slug: true, title: true, summary: true, stage: true, category: true, country: true, isDemo: true, coverUrl: true } }) : [],
      has('projects') ? this.prisma.project.findMany({ where: { status: 'PUBLISHED', deletedAt: null, ...text(['title', 'summary', 'location']), ...country('country') }, take, orderBy: { publishedAt: 'desc' }, select: { id: true, slug: true, title: true, summary: true, stage: true, category: true, country: true, isDemo: true, coverUrl: true } }) : [],
      has('opportunities') ? this.prisma.opportunity.findMany({ where: { status: 'PUBLISHED', deletedAt: null, OR: [{ deadline: null }, { deadline: { gte: now } }], ...(q ? { AND: [text(['title', 'providerName', 'description'])] } : {}) }, take, orderBy: { deadline: { sort: 'asc', nulls: 'last' } }, select: { id: true, slug: true, title: true, providerName: true, type: true, deadline: true, isDemo: true } }) : [],
      has('organizations') ? this.prisma.organization.findMany({ where: { deletedAt: null, ...text(['name', 'mission']), ...country('country') }, take, select: { id: true, slug: true, name: true, type: true, country: true, verificationStatus: true, isDemo: true, logoUrl: true } }) : [],
      has('providers') ? this.prisma.serviceProviderProfile.findMany({ where: { deletedAt: null, ...text(['displayName', 'headline', 'description']), ...country('country') }, take, select: { id: true, slug: true, displayName: true, headline: true, categories: true, country: true, verificationStatus: true, isMentor: true, isDemo: true } }) : [],
    ]);
    const total = campaigns.length + innovations.length + projects.length + opportunities.length + organizations.length + providers.length;
    return { q, type, total, campaigns, innovations, projects, opportunities, organizations, providers };
  }
}

class StoriesQuery {
  @IsOptional() @IsIn(['all', 'campaigns', 'projects', 'innovations']) type?: 'all' | 'campaigns' | 'projects' | 'innovations';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(24) pageSize?: number;
}

type Story = { id: string; type: 'campaign' | 'project' | 'innovation'; kind: string; title: string; excerpt: string; createdAt: Date; subject: { title: string; href: string; coverUrl: string | null; isDemo: boolean } };
const excerpt = (b: string) => (b.length > 240 ? b.slice(0, 237).trimEnd() + '…' : b);

/**
 * Stories: the newest updates organizers have published on public fundraisers, projects and innovations.
 * Nothing here is written by the platform — each story links back to the page it was posted on.
 */
@ApiTags('search')
@Controller('stories')
export class StoriesController {
  constructor(private prisma: PrismaService) {}

  @Get() @UseGuards(OptionalJwtAuthGuard)
  async list(@Query() q: StoriesQuery, @CurrentUser() user?: AuthUser) {
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 9;
    const take = page * pageSize; // enough from each source to fill this page after merging
    const type = q.type ?? 'all';
    const has = (t: string) => type === 'all' || type === t;
    const cw: Prisma.CampaignUpdateWhereInput = { campaign: { status: { in: ['ACTIVE', 'COMPLETED'] }, deletedAt: null } };
    const pw = { project: { status: 'PUBLISHED' as const, deletedAt: null } };
    const iw = { innovation: { status: 'PUBLISHED' as const, deletedAt: null, visibility: user ? { in: ['PUBLIC' as const, 'REGISTERED' as const] } : ('PUBLIC' as const) } };
    const [c, p, i, cn, pn, inn] = await Promise.all([
      has('campaigns') ? this.prisma.campaignUpdate.findMany({ where: cw, take, orderBy: { createdAt: 'desc' }, include: { campaign: { select: { title: true, slug: true, coverUrl: true, isDemo: true } } } }) : [],
      has('projects') ? this.prisma.projectUpdate.findMany({ where: pw, take, orderBy: { createdAt: 'desc' }, include: { project: { select: { title: true, slug: true, coverUrl: true, isDemo: true } } } }) : [],
      has('innovations') ? this.prisma.innovationUpdate.findMany({ where: iw, take, orderBy: { createdAt: 'desc' }, include: { innovation: { select: { title: true, slug: true, coverUrl: true, isDemo: true } } } }) : [],
      has('campaigns') ? this.prisma.campaignUpdate.count({ where: cw }) : 0,
      has('projects') ? this.prisma.projectUpdate.count({ where: pw }) : 0,
      has('innovations') ? this.prisma.innovationUpdate.count({ where: iw }) : 0,
    ]);
    const all: Story[] = [
      ...c.map((u) => ({ id: u.id, type: 'campaign' as const, kind: 'Fundraiser update', title: u.title, excerpt: excerpt(u.body), createdAt: u.createdAt, subject: { title: u.campaign.title, href: `/campaigns/${u.campaign.slug}`, coverUrl: u.campaign.coverUrl, isDemo: u.campaign.isDemo } })),
      ...p.map((u) => ({ id: u.id, type: 'project' as const, kind: u.kind === 'IMPACT_REPORT' ? 'Impact report' : 'Project update', title: u.title, excerpt: excerpt(u.body), createdAt: u.createdAt, subject: { title: u.project.title, href: `/projects/${u.project.slug}`, coverUrl: u.project.coverUrl, isDemo: u.project.isDemo } })),
      ...i.map((u) => ({ id: u.id, type: 'innovation' as const, kind: 'Innovation update', title: u.title, excerpt: excerpt(u.body), createdAt: u.createdAt, subject: { title: u.innovation.title, href: `/innovations/${u.innovation.slug}`, coverUrl: u.innovation.coverUrl, isDemo: u.innovation.isDemo } })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { items: all.slice((page - 1) * pageSize, page * pageSize), total: cn + pn + inn, page, pageSize };
  }
}

@Module({ controllers: [SearchController, StoriesController] })
export class SearchModule {}
