import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Partnership, PartnershipStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser, can } from '../auth/decorators';
import { assertCanManage, assertOrgRole } from '../common/access';
import { NotificationsService } from '../platform/notifications.service';
import { ActivityService } from '../platform/activity.service';

class PartnershipDto {
  @IsString() @Length(5, 140) title!: string;
  @IsString() @Length(20, 4000) message!: string;
  @IsOptional() @IsString() toUserId?: string;
  @IsOptional() @IsString() toOrgId?: string;
  @IsOptional() @IsString() fromOrgId?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsString() innovationId?: string;
}
class StatusDto {
  @IsEnum(PartnershipStatus) status!: PartnershipStatus;
  @IsOptional() @IsString() @MaxLength(4000) note?: string;
}

/**
 * Allowed transitions and who may make them. An introduction is never a partnership:
 * only ACTIVE (confirmed by the recipient) counts as an agreed collaboration.
 */
const FLOW: Record<PartnershipStatus, Partial<Record<PartnershipStatus, 'either' | 'recipient' | 'sender' | 'facilitator'>>> = {
  REQUESTED: { INTRODUCED: 'facilitator', DISCUSSION: 'recipient', DECLINED: 'recipient', WITHDRAWN: 'sender' },
  INTRODUCED: { DISCUSSION: 'either', DECLINED: 'either', WITHDRAWN: 'sender' },
  DISCUSSION: { PROPOSAL: 'either', DECLINED: 'either', WITHDRAWN: 'sender' },
  PROPOSAL: { AGREEMENT_PENDING: 'either', DISCUSSION: 'either', DECLINED: 'either', WITHDRAWN: 'sender' },
  AGREEMENT_PENDING: { ACTIVE: 'recipient', DISCUSSION: 'either', DECLINED: 'either' },
  ACTIVE: { COMPLETED: 'either' },
  COMPLETED: {},
  DECLINED: {},
  WITHDRAWN: {},
};

@Injectable()
export class PartnershipsService {
  constructor(private prisma: PrismaService, private notify: NotificationsService, private activity: ActivityService) {}

  private async recipientsOf(p: Pick<Partnership, 'toUserId' | 'toOrgId'>) {
    if (!p.toOrgId) return [p.toUserId];
    const admins = await this.prisma.organizationMember.findMany({ where: { organizationId: p.toOrgId, role: { in: ['OWNER', 'ADMIN'] } }, select: { userId: true } });
    return [p.toUserId, ...admins.map((a) => a.userId)];
  }

  async create(user: AuthUser, d: PartnershipDto) {
    if (!d.toUserId && !d.toOrgId) throw new BadRequestException('Choose a person or organization');
    if (d.fromOrgId) await assertOrgRole(this.prisma, d.fromOrgId, user, 'EDITOR');
    if (d.projectId) await assertCanManage(this.prisma, user, await this.prisma.project.findUnique({ where: { id: d.projectId } }));
    if (d.innovationId) await assertCanManage(this.prisma, user, await this.prisma.innovation.findUnique({ where: { id: d.innovationId } }));
    let toUserId = d.toUserId;
    if (d.toOrgId) {
      const owner = await this.prisma.organizationMember.findFirst({ where: { organizationId: d.toOrgId, role: 'OWNER' } });
      if (!owner) throw new NotFoundException('Organization not found');
      toUserId = toUserId ?? owner.userId;
    }
    if (!toUserId || toUserId === user.id) throw new BadRequestException('Invalid recipient');
    if (!(await this.prisma.user.findUnique({ where: { id: toUserId } }))) throw new NotFoundException('Recipient not found');
    const p = await this.prisma.partnership.create({ data: { ...d, toUserId, fromUserId: user.id } });
    await this.activity.record('PARTNERSHIP', p.id, user.id, 'partnership.requested');
    await this.notify.notifyMany(await this.recipientsOf(p), 'partnership.proposal', `Partnership request: ${d.title}`, `From ${user.name}`, '/dashboard/partnerships');
    return p;
  }

  async mine(user: AuthUser) {
    const orgIds = (await this.prisma.organizationMember.findMany({ where: { userId: user.id, role: { in: ['OWNER', 'ADMIN', 'EDITOR'] } }, select: { organizationId: true } })).map((m) => m.organizationId);
    const rows = await this.prisma.partnership.findMany({
      where: { OR: [{ fromUserId: user.id }, { toUserId: user.id }, { toOrgId: { in: orgIds } }, { fromOrgId: { in: orgIds } }] },
      orderBy: { updatedAt: 'desc' },
    });
    const ids = [...new Set(rows.flatMap((r) => [r.fromUserId, r.toUserId]))];
    const users = await this.prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
    const orgs = await this.prisma.organization.findMany({ where: { id: { in: rows.flatMap((r) => [r.fromOrgId, r.toOrgId]).filter(Boolean) as string[] } }, select: { id: true, name: true, slug: true } });
    const name = (id: string) => users.find((u) => u.id === id)?.name;
    return rows.map((r) => ({
      ...r, fromName: name(r.fromUserId), toName: name(r.toUserId),
      fromOrg: orgs.find((o) => o.id === r.fromOrgId) ?? null, toOrg: orgs.find((o) => o.id === r.toOrgId) ?? null,
      direction: r.fromUserId === user.id || (r.fromOrgId && orgIds.includes(r.fromOrgId)) ? 'outgoing' : 'incoming',
      nextSteps: this.allowedFor(user, r, orgIds),
    }));
  }

  private side(user: AuthUser, p: Partnership, orgIds: string[]) {
    if (p.fromUserId === user.id || (p.fromOrgId && orgIds.includes(p.fromOrgId))) return 'sender';
    if (p.toUserId === user.id || (p.toOrgId && orgIds.includes(p.toOrgId))) return 'recipient';
    return can(user, 'facilitation.manage') ? 'facilitator' : null;
  }

  private allowedFor(user: AuthUser, p: Partnership, orgIds: string[]) {
    const side = this.side(user, p, orgIds);
    return Object.entries(FLOW[p.status]).filter(([, who]) => who === side || (who === 'either' && (side === 'sender' || side === 'recipient')) || (side === 'facilitator' && who === 'facilitator')).map(([s]) => s);
  }

  async setStatus(user: AuthUser, id: string, d: StatusDto) {
    const p = await this.prisma.partnership.findUnique({ where: { id } });
    if (!p) throw new NotFoundException();
    const orgIds = (await this.prisma.organizationMember.findMany({ where: { userId: user.id, role: { in: ['OWNER', 'ADMIN', 'EDITOR'] } }, select: { organizationId: true } })).map((m) => m.organizationId);
    if (!this.side(user, p, orgIds)) throw new NotFoundException();
    if (!this.allowedFor(user, p, orgIds).includes(d.status)) throw new ForbiddenException(`You cannot move this partnership from ${p.status} to ${d.status}`);
    const updated = await this.prisma.partnership.update({
      where: { id },
      data: { status: d.status, ...(d.status === 'AGREEMENT_PENDING' || d.status === 'ACTIVE' ? { agreementNote: d.note ?? p.agreementNote } : {}), ...(d.status === 'COMPLETED' ? { feedback: d.note } : {}) },
    });
    await this.activity.record('PARTNERSHIP', id, user.id, 'partnership.status', { from: p.status, to: d.status, note: d.note ?? null });
    const others = [p.fromUserId, ...(await this.recipientsOf(p))].filter((u) => u !== user.id);
    await this.notify.notifyMany(others, 'partnership.status', `${p.title}: ${d.status.toLowerCase().replace('_', ' ')}`, d.note, '/dashboard/partnerships');
    return updated;
  }

  async history(user: AuthUser, id: string) {
    const p = await this.prisma.partnership.findUnique({ where: { id } });
    if (!p) throw new NotFoundException();
    const orgIds = (await this.prisma.organizationMember.findMany({ where: { userId: user.id }, select: { organizationId: true } })).map((m) => m.organizationId);
    if (!this.side(user, p, orgIds)) throw new NotFoundException();
    return this.activity.list('PARTNERSHIP', id);
  }
}

@ApiTags('partnerships')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('partnerships')
export class PartnershipsController {
  constructor(private svc: PartnershipsService) {}
  @Post() create(@CurrentUser() u: AuthUser, @Body() d: PartnershipDto) { return this.svc.create(u, d); }
  @Get('mine') mine(@CurrentUser() u: AuthUser) { return this.svc.mine(u); }
  @Patch(':id') status(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: StatusDto) { return this.svc.setStatus(u, id, d); }
  @Get(':id/history') history(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.history(u, id); }
}

@Module({ controllers: [PartnershipsController], providers: [PartnershipsService] })
export class PartnershipsModule {}
