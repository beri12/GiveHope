import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Logger, Module, NotFoundException, OnModuleDestroy, OnModuleInit, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, PartialType } from '@nestjs/swagger';
import { ApplicationStatus, OpportunityType, Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsNumber, IsOptional, IsString, IsUrl, Length, Matches, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions, can } from '../auth/decorators';
import { PageQuery, paged, skipTake } from '../common/pagination';
import { uniqueSlug } from '../common/util';
import { money } from '../common/decimal';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };
const MONEY = /^\d{1,12}(\.\d{1,2})?$/;

class OpportunityDto {
  @IsString() @Length(5, 160) title!: string;
  @IsString() @Length(2, 160) providerName!: string;
  @IsOptional() @IsString() providerOrgId?: string;
  @IsEnum(OpportunityType) type!: OpportunityType;
  @IsString() @Length(20, 12000) description!: string;
  @IsOptional() @IsString() @MaxLength(6000) eligibility?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(80) @IsString({ each: true }) countries?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) applicantTypes?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) sectors?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) stages?: string[];
  @IsOptional() @Matches(MONEY) amountMin?: string;
  @IsOptional() @Matches(MONEY) amountMax?: string;
  @IsOptional() @IsString() @MaxLength(300) benefit?: string;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsDateString() deadline?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsUrl(URL_OPTS) applicationUrl?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) requiredDocuments?: string[];
  @IsOptional() @IsEmail() contactEmail?: string;
  @IsOptional() @IsString() @MaxLength(8000) terms?: string;
  /** Where the information was taken from. Required for opportunities run by third parties. */
  @IsOptional() @IsUrl(URL_OPTS) sourceUrl?: string;
  @IsOptional() @IsDateString() lastCheckedAt?: string;
  @IsOptional() @IsDateString() sourcePublishedAt?: string;
  @IsOptional() @IsBoolean() submit?: boolean;
}
class UpdateOpportunityDto extends PartialType(OpportunityDto) {}

class OppQuery extends PageQuery {
  @IsOptional() @IsEnum(OpportunityType) type?: OpportunityType;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsString() sector?: string;
  @IsOptional() @IsString() applicant?: string;
  @IsOptional() @IsString() stage?: string;
  @IsOptional() @Type(() => Number) @IsNumber() minAmount?: number;
  @IsOptional() @IsDateString() deadlineBefore?: string;
  @IsOptional() @IsIn(['open', 'closed', 'all']) status?: string;
  @IsOptional() @IsIn(['deadline', 'recent', 'amount']) sort?: string;
}
class ModerateDto {
  @IsIn(['APPROVE', 'REJECT', 'ARCHIVE']) decision!: 'APPROVE' | 'REJECT' | 'ARCHIVE';
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
class ApplicationDto {
  @IsString() opportunityId!: string;
  @IsOptional() @IsEnum(ApplicationStatus) status?: ApplicationStatus;
}
class ApplicationUpdateDto {
  @IsOptional() @IsEnum(ApplicationStatus) status?: ApplicationStatus;
  @IsOptional() @IsDateString() deadline?: string;
  @IsOptional() @IsDateString() submittedAt?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsUrl(URL_OPTS, { each: true }) documents?: string[];
}
class NoteDto {
  @IsString() @Length(1, 4000) body!: string;
}

const present = (o: Prisma.OpportunityGetPayload<object>) => {
  const { deletedAt: _d, createdById: _c, ...rest } = o;
  return { ...rest, amountMin: money(o.amountMin), amountMax: money(o.amountMax), expired: !!o.deadline && o.deadline < new Date() };
};

@Injectable()
export class OpportunitiesService {
  private log = new Logger('Opportunities');
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService) {}

  async list(q: OppQuery) {
    const now = new Date();
    const status = q.status ?? 'open';
    const where: Prisma.OpportunityWhereInput = {
      status: 'PUBLISHED', deletedAt: null,
      ...(status === 'open' ? { OR: [{ deadline: null }, { deadline: { gte: now } }] } : status === 'closed' ? { deadline: { lt: now } } : {}),
      ...(q.type ? { type: q.type } : {}),
      ...(q.country ? { OR: [{ countries: { has: q.country } }, { countries: { isEmpty: true } }, { countries: { has: 'Global' } }] } : {}),
      ...(q.sector ? { sectors: { has: q.sector } } : {}),
      ...(q.applicant ? { applicantTypes: { has: q.applicant } } : {}),
      ...(q.stage ? { stages: { has: q.stage } } : {}),
      ...(q.minAmount ? { amountMax: { gte: q.minAmount } } : {}),
      ...(q.deadlineBefore ? { deadline: { lte: new Date(q.deadlineBefore), gte: now } } : {}),
      ...(q.q ? { AND: [{ OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { providerName: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] }] } : {}),
    };
    // A country filter and the open filter both use OR — combine them safely.
    if (q.country && status === 'open') {
      delete where.OR;
      where.AND = [...((where.AND as Prisma.OpportunityWhereInput[]) ?? []),
        { OR: [{ deadline: null }, { deadline: { gte: now } }] },
        { OR: [{ countries: { has: q.country } }, { countries: { isEmpty: true } }, { countries: { has: 'Global' } }] }];
    }
    const orderBy: Prisma.OpportunityOrderByWithRelationInput[] =
      q.sort === 'recent' ? [{ createdAt: 'desc' }] : q.sort === 'amount' ? [{ amountMax: { sort: 'desc', nulls: 'last' } }] : [{ deadline: { sort: 'asc', nulls: 'last' } }];
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.opportunity.findMany({ where, orderBy, skip, take }),
      this.prisma.opportunity.count({ where }),
    ]);
    return paged(items.map(present), total, q);
  }

  async bySlug(slug: string, user?: AuthUser) {
    const o = await this.prisma.opportunity.findUnique({ where: { slug }, include: { providerOrg: { select: { slug: true, name: true, verificationStatus: true } } } });
    if (!o || o.deletedAt) throw new NotFoundException('Opportunity not found');
    const manager = !!user && (o.createdById === user.id || can(user, 'opportunity.moderate'));
    if (o.status !== 'PUBLISHED' && !manager) throw new NotFoundException('Opportunity not found');
    const [saved, application] = user
      ? await Promise.all([
          this.prisma.savedOpportunity.findUnique({ where: { userId_opportunityId: { userId: user.id, opportunityId: o.id } } }),
          this.prisma.opportunityApplication.findUnique({ where: { userId_opportunityId: { userId: user.id, opportunityId: o.id } } }),
        ])
      : [null, null];
    return { ...present(o), providerOrg: o.providerOrg, canManage: manager, saved: !!saved, application };
  }

  /** Publishing rights: moderators, or editors of a VERIFIED organization publishing as that organization. */
  private async assertPublisher(user: AuthUser, providerOrgId?: string) {
    if (can(user, 'opportunity.moderate')) return;
    if (!providerOrgId) throw new ForbiddenException('Opportunities must be published by a verified organization');
    const m = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: providerOrgId, userId: user.id } }, include: { organization: true },
    });
    if (!m || !['OWNER', 'ADMIN', 'EDITOR'].includes(m.role)) throw new ForbiddenException('You are not an editor of this organization');
    if (m.organization.verificationStatus !== 'VERIFIED') throw new ForbiddenException('The organization must be verified before publishing opportunities');
  }

  async create(user: AuthUser, d: OpportunityDto) {
    await this.assertPublisher(user, d.providerOrgId);
    const isOwnOrg = !!d.providerOrgId;
    if (!isOwnOrg && !d.sourceUrl) throw new BadRequestException('Third-party opportunities need a source URL');
    if (d.amountMin && d.amountMax && Number(d.amountMin) > Number(d.amountMax)) throw new BadRequestException('Minimum amount exceeds maximum');
    const slug = await uniqueSlug(d.title, (s) => this.prisma.opportunity.findUnique({ where: { slug: s } }));
    const { submit, deadline, startDate, lastCheckedAt, sourcePublishedAt, ...rest } = d;
    const o = await this.prisma.opportunity.create({
      data: {
        ...rest, slug, createdById: user.id,
        deadline: deadline ? new Date(deadline) : null, startDate: startDate ? new Date(startDate) : null,
        lastCheckedAt: lastCheckedAt ? new Date(lastCheckedAt) : d.sourceUrl ? new Date() : null,
        sourcePublishedAt: sourcePublishedAt ? new Date(sourcePublishedAt) : null,
        status: submit ? (can(user, 'opportunity.moderate') ? 'PUBLISHED' : 'PENDING_REVIEW') : 'DRAFT',
      },
    });
    await this.audit.log(user.id, 'opportunity.create', 'Opportunity', o.id, { status: o.status });
    return present(o);
  }

  private async managed(user: AuthUser, id: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o || o.deletedAt) throw new NotFoundException();
    if (o.createdById !== user.id && !can(user, 'opportunity.moderate')) throw new ForbiddenException();
    return o;
  }

  async update(user: AuthUser, id: string, d: UpdateOpportunityDto) {
    await this.managed(user, id);
    const { submit: _s, deadline, startDate, lastCheckedAt, sourcePublishedAt, ...rest } = d;
    const o = await this.prisma.opportunity.update({
      where: { id },
      data: {
        ...rest,
        ...(deadline !== undefined ? { deadline: new Date(deadline) } : {}),
        ...(startDate !== undefined ? { startDate: new Date(startDate) } : {}),
        ...(lastCheckedAt !== undefined ? { lastCheckedAt: new Date(lastCheckedAt) } : {}),
        ...(sourcePublishedAt !== undefined ? { sourcePublishedAt: new Date(sourcePublishedAt) } : {}),
      },
    });
    return present(o);
  }

  async submit(user: AuthUser, id: string) {
    const o = await this.managed(user, id);
    if (!['DRAFT', 'REJECTED'].includes(o.status)) throw new BadRequestException(`Cannot submit an opportunity that is ${o.status}`);
    return present(await this.prisma.opportunity.update({ where: { id }, data: { status: can(user, 'opportunity.moderate') ? 'PUBLISHED' : 'PENDING_REVIEW' } }));
  }

  async moderate(user: AuthUser, id: string, d: ModerateDto) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException();
    if (d.decision !== 'APPROVE' && !d.note?.trim()) throw new BadRequestException('A note explaining the decision is required');
    const status = ({ APPROVE: 'PUBLISHED', REJECT: 'REJECTED', ARCHIVE: 'ARCHIVED' } as const)[d.decision];
    await this.audit.log(user.id, `opportunity.${d.decision.toLowerCase()}`, 'Opportunity', id, { note: d.note ?? null });
    await this.notify.notify(o.createdById, 'moderation.decision', `Opportunity "${o.title}" was ${status.toLowerCase()}`, d.note, `/opportunities/${o.slug}`);
    return present(await this.prisma.opportunity.update({ where: { id }, data: { status } }));
  }

  queue() {
    return this.prisma.opportunity.findMany({ where: { status: 'PENDING_REVIEW', deletedAt: null }, orderBy: { createdAt: 'asc' } }).then((r) => r.map(present));
  }

  mine(userId: string) {
    return this.prisma.opportunity.findMany({ where: { createdById: userId, deletedAt: null }, orderBy: { updatedAt: 'desc' } }).then((r) => r.map(present));
  }

  async remove(user: AuthUser, id: string) {
    await this.managed(user, id);
    await this.prisma.opportunity.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }

  // ── Saved & applications ──
  async toggleSave(user: AuthUser, id: string) {
    const o = await this.prisma.opportunity.findFirst({ where: { id, status: 'PUBLISHED', deletedAt: null } });
    if (!o) throw new NotFoundException();
    const key = { userId_opportunityId: { userId: user.id, opportunityId: id } };
    const existing = await this.prisma.savedOpportunity.findUnique({ where: key });
    if (existing) { await this.prisma.savedOpportunity.delete({ where: key }); return { saved: false }; }
    await this.prisma.savedOpportunity.create({ data: { userId: user.id, opportunityId: id } });
    return { saved: true };
  }

  saved(userId: string) {
    return this.prisma.savedOpportunity.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, include: { opportunity: true } })
      .then((r) => r.map((s) => ({ ...s, opportunity: present(s.opportunity) })));
  }

  applications(userId: string) {
    return this.prisma.opportunityApplication.findMany({
      where: { userId }, orderBy: { updatedAt: 'desc' },
      include: { notes: { orderBy: { createdAt: 'desc' } }, opportunity: { select: { id: true, slug: true, title: true, providerName: true, deadline: true, applicationUrl: true, type: true } } },
    });
  }

  async startApplication(user: AuthUser, d: ApplicationDto) {
    const o = await this.prisma.opportunity.findFirst({ where: { id: d.opportunityId, status: 'PUBLISHED', deletedAt: null } });
    if (!o) throw new NotFoundException('Opportunity not found');
    return this.prisma.opportunityApplication.upsert({
      where: { userId_opportunityId: { userId: user.id, opportunityId: o.id } },
      create: { userId: user.id, opportunityId: o.id, status: d.status ?? 'PREPARING', deadline: o.deadline },
      update: {},
    });
  }

  private async ownApp(user: AuthUser, id: string) {
    const a = await this.prisma.opportunityApplication.findUnique({ where: { id } });
    if (!a || a.userId !== user.id) throw new NotFoundException();
    return a;
  }

  /** Tracking only: Givora never submits an application on the user's behalf. */
  async updateApplication(user: AuthUser, id: string, d: ApplicationUpdateDto) {
    const a = await this.ownApp(user, id);
    return this.prisma.opportunityApplication.update({
      where: { id },
      data: {
        ...(d.status ? { status: d.status } : {}),
        ...(d.documents ? { documents: d.documents } : {}),
        ...(d.deadline ? { deadline: new Date(d.deadline) } : {}),
        ...(d.submittedAt ? { submittedAt: new Date(d.submittedAt) } : d.status === 'SUBMITTED' && !a.submittedAt ? { submittedAt: new Date() } : {}),
      },
    });
  }

  async addNote(user: AuthUser, id: string, d: NoteDto) {
    await this.ownApp(user, id);
    return this.prisma.applicationNote.create({ data: { applicationId: id, body: d.body } });
  }

  async removeApplication(user: AuthUser, id: string) {
    await this.ownApp(user, id);
    await this.prisma.opportunityApplication.delete({ where: { id } });
    return { ok: true };
  }

  /** Sends deadline reminders for saved opportunities (7 days) and applications in preparation (3 days). */
  async runReminders(now = new Date()) {
    const in7 = new Date(now.getTime() + 7 * 864e5);
    const in3 = new Date(now.getTime() + 3 * 864e5);
    const saved = await this.prisma.savedOpportunity.findMany({
      where: { remind: true, remindedAt: null, opportunity: { status: 'PUBLISHED', deadline: { gte: now, lte: in7 } } },
      include: { opportunity: true },
    });
    for (const s of saved) {
      await this.notify.notify(s.userId, 'opportunity.deadline', `Deadline soon: ${s.opportunity.title}`,
        `Closes ${s.opportunity.deadline!.toISOString().slice(0, 10)}. Check the official page for the latest details.`, `/opportunities/${s.opportunity.slug}`, { email: true });
      await this.prisma.savedOpportunity.update({ where: { id: s.id }, data: { remindedAt: now } });
    }
    const apps = await this.prisma.opportunityApplication.findMany({
      where: { status: { in: ['SAVED', 'PREPARING'] }, deadline: { gte: now, lte: in3 } },
      include: { opportunity: { select: { title: true } }, notes: { where: { body: { startsWith: '[reminder]' } }, select: { id: true } } },
    });
    let appCount = 0;
    for (const a of apps) {
      if (a.notes.length) continue; // already reminded
      await this.notify.notify(a.userId, 'opportunity.deadline', `3 days left: ${a.opportunity.title}`, 'Your application is still in preparation.', '/dashboard/opportunities');
      await this.prisma.applicationNote.create({ data: { applicationId: a.id, body: `[reminder] Deadline reminder sent ${now.toISOString().slice(0, 10)}` } });
      appCount++;
    }
    if (saved.length || appCount) this.log.log(`Sent ${saved.length} saved + ${appCount} application reminders`);
    return { saved: saved.length, applications: appCount };
  }
}

/** In-process scheduler. Replace with BullMQ/cron when running multiple API instances. */
@Injectable()
export class ReminderJob implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  constructor(private svc: OpportunitiesService) {}
  onModuleInit() {
    if (process.env.JOBS_ENABLED === 'false') return;
    this.timer = setInterval(() => this.svc.runReminders().catch(() => undefined), 60 * 60 * 1000);
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }
}

@ApiTags('opportunities')
@Controller()
export class OpportunitiesController {
  constructor(private svc: OpportunitiesService) {}

  @Get('opportunities') list(@Query() q: OppQuery) { return this.svc.list(q); }

  @Get('opportunities/saved') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  saved(@CurrentUser() u: AuthUser) { return this.svc.saved(u.id); }

  @Get('opportunities/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() u: AuthUser) { return this.svc.mine(u.id); }

  @Get('opportunities/moderation/queue') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('opportunity.moderate') @ApiBearerAuth()
  queue() { return this.svc.queue(); }

  @Get('opportunities/:slug') @UseGuards(OptionalJwtAuthGuard)
  bySlug(@Param('slug') slug: string, @CurrentUser() u?: AuthUser) { return this.svc.bySlug(slug, u); }

  @Post('opportunities') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() u: AuthUser, @Body() d: OpportunityDto) { return this.svc.create(u, d); }

  @Patch('opportunities/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: UpdateOpportunityDto) { return this.svc.update(u, id, d); }

  @Delete('opportunities/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.remove(u, id); }

  @Post('opportunities/:id/submit') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  submit(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.submit(u, id); }

  @Post('opportunities/:id/moderate') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('opportunity.moderate') @ApiBearerAuth()
  moderate(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: ModerateDto) { return this.svc.moderate(u, id, d); }

  @Post('opportunities/:id/save') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  save(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.toggleSave(u, id); }

  @Get('applications') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  applications(@CurrentUser() u: AuthUser) { return this.svc.applications(u.id); }

  @Post('applications') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  startApplication(@CurrentUser() u: AuthUser, @Body() d: ApplicationDto) { return this.svc.startApplication(u, d); }

  @Patch('applications/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  updateApplication(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: ApplicationUpdateDto) { return this.svc.updateApplication(u, id, d); }

  @Post('applications/:id/notes') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addNote(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: NoteDto) { return this.svc.addNote(u, id, d); }

  @Delete('applications/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeApplication(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.removeApplication(u, id); }
}

@Module({ controllers: [OpportunitiesController], providers: [OpportunitiesService, ReminderJob], exports: [OpportunitiesService] })
export class OpportunitiesModule {}
