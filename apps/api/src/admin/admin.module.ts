import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, Module, NotFoundException, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BillingInterval, InvoiceStatus, PlanAudience, Prisma, RoleKey, SubscriptionStatus, UserStatus } from '@prisma/client';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsObject, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions, can } from '../auth/decorators';
import { ADMIN_ROLES, SELF_ASSIGNABLE } from '../common/rbac';
import { PageQuery, paged, skipTake } from '../common/pagination';
import { AuditService } from '../platform/audit.service';
import { SettingsService, DEFAULT_SETTINGS } from '../platform/settings.service';
import { NotificationsService } from '../platform/notifications.service';
import { OpportunitiesModule, OpportunitiesService } from '../opportunities/opportunities.module';

class UsersQuery extends PageQuery {
  @IsOptional() @IsEnum(RoleKey) role?: RoleKey;
  @IsOptional() @IsEnum(UserStatus) status?: UserStatus;
}
class RolesDto {
  @IsArray() @ArrayMaxSize(16) @IsEnum(RoleKey, { each: true }) roles!: RoleKey[];
}
class StatusDto {
  @IsEnum(UserStatus) status!: UserStatus;
  @IsString() @Length(3, 500) reason!: string;
}
class SettingDto {
  @IsObject() value!: Record<string, unknown>;
}
class PlanDto {
  @IsString() @Matches(/^[a-z0-9_-]{2,40}$/) code!: string;
  @IsString() @Length(2, 60) name!: string;
  @IsEnum(PlanAudience) audience!: PlanAudience;
  @IsInt() @Min(0) @Max(100_000_00) priceCents!: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsEnum(BillingInterval) interval?: BillingInterval;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) features?: string[];
  @IsOptional() @IsObject() limits?: Record<string, number>;
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}
class SubscriptionDto {
  @IsString() planId!: string;
  @IsOptional() @IsString() organizationId?: string;
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsEnum(SubscriptionStatus) status?: SubscriptionStatus;
  @IsOptional() @IsDateString() currentPeriodEnd?: string;
}
class InvoiceDto {
  @IsOptional() @IsInt() @Min(0) amountCents?: number;
}
class InvoiceStatusDto {
  @IsEnum(InvoiceStatus) status!: InvoiceStatus;
}
class FeatureDto {
  @IsIn(['CAMPAIGN', 'PROJECT', 'OPPORTUNITY']) subjectType!: 'CAMPAIGN' | 'PROJECT' | 'OPPORTUNITY';
  @IsString() id!: string;
  @IsBoolean() sponsored!: boolean;
}
class BroadcastDto {
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) userIds?: string[];
  @IsOptional() @IsEnum(RoleKey) role?: RoleKey;
  @IsString() @Length(3, 140) title!: string;
  @IsString() @Length(3, 2000) body!: string;
  @IsOptional() @IsString() @MaxLength(200) link?: string;
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private prisma: PrismaService, private audit: AuditService, private settings: SettingsService,
    private notify: NotificationsService, private opportunities: OpportunitiesService,
  ) {}

  /** Real counts from the database. Demo rows are reported separately; money is split into provider-confirmed vs. other. */
  @Get('analytics') @RequirePermissions('admin.access')
  async analytics() {
    const since30 = new Date(Date.now() - 30 * 864e5);
    const c = (p: Promise<number>) => p;
    const [
      users, activeUsers, orgs, verifiedOrgs, campaigns, demoCampaigns, pendingCampaigns, donationsCount,
      confirmed, seededRaised, innovations, projects, opportunities, facilitation, introductions, completedCollabs,
      activePartnerships, subRevenue, openReports, pendingVerifications, pendingWithdrawals,
    ] = await Promise.all([
      c(this.prisma.user.count({ where: { deletedAt: null } })),
      c(this.prisma.userSession.groupBy({ by: ['userId'], where: { lastUsedAt: { gte: since30 } } }).then((r) => r.length)),
      c(this.prisma.organization.count({ where: { deletedAt: null } })),
      c(this.prisma.organization.count({ where: { deletedAt: null, verificationStatus: 'VERIFIED' } })),
      c(this.prisma.campaign.count({ where: { deletedAt: null } })),
      c(this.prisma.campaign.count({ where: { deletedAt: null, isDemo: true } })),
      c(this.prisma.campaign.count({ where: { status: 'PENDING_REVIEW' } })),
      c(this.prisma.donation.count({ where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] }, payment: { isNot: null } } })),
      this.prisma.payment.groupBy({ by: ['provider'], where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] } }, _sum: { amountCents: true } }),
      this.prisma.campaign.aggregate({ where: { deletedAt: null }, _sum: { raisedCents: true } }),
      c(this.prisma.innovation.count({ where: { deletedAt: null, status: 'PUBLISHED' } })),
      c(this.prisma.project.count({ where: { deletedAt: null, status: 'PUBLISHED' } })),
      c(this.prisma.opportunity.count({ where: { deletedAt: null, status: 'PUBLISHED' } })),
      c(this.prisma.facilitationRequest.count()),
      c(this.prisma.introductionRecord.count()),
      c(this.prisma.collaboration.count({ where: { status: 'COMPLETED' } })),
      c(this.prisma.partnership.count({ where: { status: { in: ['ACTIVE', 'COMPLETED'] } } })),
      this.prisma.invoice.aggregate({ where: { status: 'PAID' }, _sum: { amountCents: true } }),
      c(this.prisma.report.count({ where: { status: { in: ['OPEN', 'REVIEWING'] } } })),
      c(this.prisma.verification.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } } })),
      c(this.prisma.withdrawal.count({ where: { status: { in: ['REQUESTED', 'APPROVED'] } } })),
    ]);
    const byProvider = Object.fromEntries(confirmed.map((r) => [r.provider, r._sum.amountCents ?? 0]));
    const liveConfirmed = Object.entries(byProvider).filter(([k]) => k !== 'sandbox').reduce((a, [, v]) => a + v, 0);
    return {
      generatedAt: new Date(),
      users: { total: users, activeLast30Days: activeUsers },
      organizations: { total: orgs, verified: verifiedOrgs },
      campaigns: { total: campaigns, demo: demoCampaigns, pendingReview: pendingCampaigns },
      money: {
        /** Payments confirmed by a live (non-sandbox) provider webhook. The only figure suitable for financial reporting. */
        liveProviderConfirmedCents: liveConfirmed,
        /** Sandbox/test payments — no money moved. */
        sandboxConfirmedCents: byProvider.sandbox ?? 0,
        /** Sum of campaign totals, including seeded demo data and pre-Givora history. Not a financial figure. */
        campaignTotalsCents: seededRaised._sum.raisedCents ?? 0,
        confirmedDonationCount: donationsCount,
        subscriptionRevenuePaidCents: subRevenue._sum.amountCents ?? 0,
      },
      innovations: { published: innovations },
      projects: { published: projects },
      opportunities: { published: opportunities },
      facilitation: { requests: facilitation, introductions, completedCollaborations: completedCollabs, activeOrCompletedPartnerships: activePartnerships },
      queues: { openReports, pendingVerifications, pendingWithdrawals, pendingCampaigns },
    };
  }

  @Get('users') @RequirePermissions('users.read')
  async users(@Query() q: UsersQuery) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status } : {}),
      ...(q.role ? { roles: { some: { role: q.role } } } : {}),
      ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { email: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, status: true, role: true, createdAt: true, roles: { select: { role: true } } } }),
      this.prisma.user.count({ where }),
    ]);
    return paged(items.map((u) => ({ ...u, roles: u.roles.map((r) => r.role) })), total, q);
  }

  @Put('users/:id/roles') @RequirePermissions('roles.manage')
  async setRoles(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() d: RolesDto) {
    const target = await this.prisma.user.findUnique({ where: { id }, include: { roles: true } });
    if (!target) throw new NotFoundException();
    const current = target.roles.map((r) => r.role);
    const touchesSuper = current.includes('SUPER_ADMIN') !== d.roles.includes('SUPER_ADMIN');
    if (touchesSuper && !me.roles.includes('SUPER_ADMIN')) throw new ForbiddenException('Only a super admin can grant or revoke SUPER_ADMIN');
    if (id === me.id && current.includes('SUPER_ADMIN') && !d.roles.includes('SUPER_ADMIN')) throw new BadRequestException('You cannot remove your own super admin role');
    const next = new Set<RoleKey>(['INDIVIDUAL', ...d.roles]);
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: id, role: { notIn: [...next] } } }),
      this.prisma.userRole.createMany({ data: [...next].map((role) => ({ userId: id, role, grantedById: me.id })), skipDuplicates: true }),
    ]);
    await this.audit.log(me.id, 'user.roles', 'User', id, { from: current, to: [...next] });
    return { id, roles: [...next] };
  }

  @Patch('users/:id/status') @RequirePermissions('users.manage')
  async setStatus(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() d: StatusDto) {
    if (id === me.id) throw new BadRequestException('You cannot change your own status');
    const target = await this.prisma.userRole.findFirst({ where: { userId: id, role: 'SUPER_ADMIN' } });
    if (target && !me.roles.includes('SUPER_ADMIN')) throw new ForbiddenException('Only a super admin can change the status of a super admin');
    await this.prisma.user.update({ where: { id }, data: { status: d.status } });
    if (d.status === 'SUSPENDED') await this.prisma.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await this.audit.log(me.id, `user.${d.status.toLowerCase()}`, 'User', id, { reason: d.reason });
    return { ok: true };
  }

  @Get('roles') @RequirePermissions('users.read')
  roles() {
    return { selfAssignable: SELF_ASSIGNABLE, administrative: ADMIN_ROLES };
  }

  @Get('settings') @RequirePermissions('admin.access')
  allSettings() { return this.settings.all(); }

  @Put('settings/:key') @RequirePermissions('settings.manage')
  async setSetting(@CurrentUser() me: AuthUser, @Param('key') key: string, @Body() d: SettingDto) {
    if (!(key in DEFAULT_SETTINGS)) throw new BadRequestException(`Unknown setting "${key}"`);
    if (key === 'fees') {
      const v = d.value as { defaultBps?: unknown; overrides?: Record<string, unknown>; disclosure?: unknown };
      const ok = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 2000;
      if (!ok(v.defaultBps) || Object.values(v.overrides ?? {}).some((x) => !ok(x)) || typeof v.disclosure !== 'string' || !v.disclosure.trim()) {
        throw new BadRequestException('Fees need integer basis points between 0 and 2000 and a non-empty disclosure');
      }
    }
    const r = await this.settings.set(key, d.value as Prisma.InputJsonValue, me.id);
    await this.audit.log(me.id, 'setting.update', 'PlatformSetting', key, d.value as Prisma.InputJsonValue);
    return r;
  }

  @Get('audit') @RequirePermissions('audit.read')
  auditLog(@Query('entityType') entityType?: string, @Query('actorId') actorId?: string, @Query('action') action?: string) {
    return this.prisma.auditLog.findMany({
      where: { ...(entityType ? { entityType } : {}), ...(actorId ? { actorId } : {}), ...(action ? { action: { startsWith: action } } : {}) },
      orderBy: { createdAt: 'desc' }, take: 300,
    });
  }

  @Get('payments') @RequirePermissions('finance.manage')
  payments(@Query('status') status?: string) {
    return this.prisma.payment.findMany({
      where: status ? { status: status as never } : {},
      orderBy: { createdAt: 'desc' }, take: 200,
      include: { donation: { select: { id: true, donorName: true, amountCents: true, tipCents: true, refundedCents: true, status: true, campaign: { select: { title: true, slug: true } } } }, refunds: true },
    });
  }

  // ── Plans & subscriptions (records only; billing collection is a separate integration) ──
  @Get('plans') @RequirePermissions('admin.access')
  plans() { return this.prisma.subscriptionPlan.findMany({ orderBy: [{ audience: 'asc' }, { sortOrder: 'asc' }] }); }

  @Post('plans') @RequirePermissions('settings.manage')
  async createPlan(@CurrentUser() me: AuthUser, @Body() d: PlanDto) {
    const p = await this.prisma.subscriptionPlan.create({ data: { ...d, limits: d.limits as Prisma.InputJsonValue } });
    await this.audit.log(me.id, 'plan.create', 'SubscriptionPlan', p.id);
    return p;
  }

  @Patch('plans/:id') @RequirePermissions('settings.manage')
  async updatePlan(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() d: PlanDto) {
    const p = await this.prisma.subscriptionPlan.update({ where: { id }, data: { ...d, limits: d.limits as Prisma.InputJsonValue } });
    await this.audit.log(me.id, 'plan.update', 'SubscriptionPlan', id);
    return p;
  }

  @Get('subscriptions') @RequirePermissions('finance.manage')
  subscriptions() {
    return this.prisma.subscription.findMany({ orderBy: { createdAt: 'desc' }, include: { plan: true, organization: { select: { name: true, slug: true } }, invoices: true } });
  }

  @Post('subscriptions') @RequirePermissions('finance.manage')
  async createSubscription(@CurrentUser() me: AuthUser, @Body() d: SubscriptionDto) {
    if (!d.organizationId === !d.userId) throw new BadRequestException('Give exactly one of organizationId or userId');
    const s = await this.prisma.subscription.create({ data: { ...d, currentPeriodEnd: d.currentPeriodEnd ? new Date(d.currentPeriodEnd) : null } });
    await this.audit.log(me.id, 'subscription.create', 'Subscription', s.id);
    return s;
  }

  @Post('subscriptions/:id/invoices') @RequirePermissions('finance.manage')
  async invoice(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() d: InvoiceDto) {
    const s = await this.prisma.subscription.findUnique({ where: { id }, include: { plan: true } });
    if (!s) throw new NotFoundException();
    const inv = await this.prisma.invoice.create({
      data: { subscriptionId: id, amountCents: d.amountCents ?? s.plan.priceCents, currency: s.plan.currency, status: 'OPEN', number: `INV-${new Date().getUTCFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}` },
    });
    await this.audit.log(me.id, 'invoice.create', 'Invoice', inv.id);
    return inv;
  }

  @Patch('invoices/:id') @RequirePermissions('finance.manage')
  async invoiceStatus(@CurrentUser() me: AuthUser, @Param('id') id: string, @Body() d: InvoiceStatusDto) {
    const inv = await this.prisma.invoice.update({ where: { id }, data: { status: d.status, ...(d.status === 'PAID' ? { paidAt: new Date() } : {}) } });
    await this.audit.log(me.id, `invoice.${d.status.toLowerCase()}`, 'Invoice', id);
    return inv;
  }

  /** Sponsored placement is always labelled and never changes verification. */
  @Patch('featured') @RequirePermissions('content.feature')
  async feature(@CurrentUser() me: AuthUser, @Body() d: FeatureDto) {
    const data = { sponsored: d.sponsored };
    if (d.subjectType === 'CAMPAIGN') await this.prisma.campaign.update({ where: { id: d.id }, data });
    if (d.subjectType === 'PROJECT') await this.prisma.project.update({ where: { id: d.id }, data });
    if (d.subjectType === 'OPPORTUNITY') await this.prisma.opportunity.update({ where: { id: d.id }, data });
    await this.audit.log(me.id, d.sponsored ? 'content.sponsor' : 'content.unsponsor', d.subjectType, d.id);
    return { ok: true };
  }

  @Post('broadcast') @HttpCode(200) @RequirePermissions('users.manage')
  async broadcast(@CurrentUser() me: AuthUser, @Body() d: BroadcastDto) {
    const ids = d.userIds?.length ? d.userIds : d.role ? (await this.prisma.userRole.findMany({ where: { role: d.role }, select: { userId: true } })).map((r) => r.userId) : [];
    if (!ids.length) throw new BadRequestException('No recipients');
    await this.notify.notifyMany(ids, 'admin.message', d.title, d.body, d.link);
    await this.audit.log(me.id, 'admin.broadcast', 'Notification', null, { count: ids.length, role: d.role ?? null });
    return { sent: ids.length };
  }

  @Post('jobs/reminders') @HttpCode(200) @RequirePermissions('settings.manage')
  reminders() { return this.opportunities.runReminders(); }
}

@ApiTags('plans')
@Controller('plans')
export class PlansController {
  constructor(private prisma: PrismaService) {}
  @Get() list() { return this.prisma.subscriptionPlan.findMany({ where: { active: true }, orderBy: [{ audience: 'asc' }, { sortOrder: 'asc' }] }); }
}

@ApiTags('settings')
@Controller('settings')
export class PublicSettingsController {
  constructor(private settings: SettingsService) {}
  /** Public, non-sensitive settings: the fee disclosure and homepage content. */
  @Get('public')
  async publicSettings() {
    const [fees, homepage] = await Promise.all([this.settings.get<{ disclosure: string; defaultBps: number }>('fees'), this.settings.get('homepage')]);
    return { fees: { disclosure: fees.disclosure, defaultBps: fees.defaultBps }, homepage };
  }
}

@Module({ imports: [OpportunitiesModule], controllers: [AdminController, PlansController, PublicSettingsController] })
export class AdminModule {}
