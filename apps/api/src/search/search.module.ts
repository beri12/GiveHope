import { Controller, Get, Module, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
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

@Module({ controllers: [SearchController] })
export class SearchModule {}
