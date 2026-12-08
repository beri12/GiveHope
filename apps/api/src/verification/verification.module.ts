import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Prisma, SubjectType, VerificationStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsIn, IsObject, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions, can } from '../auth/decorators';
import { VERIFY_PERMISSION } from '../common/rbac';
import { orgRole } from '../common/access';
import { withSubjects } from '../common/subjects';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';

const VERIFIABLE = Object.keys(VERIFY_PERMISSION) as SubjectType[];

class RequestVerificationDto {
  @IsIn(VERIFIABLE) subjectType!: SubjectType;
  @IsString() subjectId!: string;
  /** Private evidence: document references, registration numbers, links to files in private storage. */
  @IsOptional() @IsObject() evidence?: Record<string, unknown>;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}
class DecideDto {
  @IsIn(['UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'EXPIRED']) status!: VerificationStatus;
  @IsString() @Length(3, 2000) decisionNote!: string;
  @IsOptional() @IsDateString() expiresAt?: string;
}

@Injectable()
export class VerificationService {
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService) {}

  /** Who may request verification for a subject: its owner / an org admin. */
  private async assertRequester(user: AuthUser, type: SubjectType, id: string) {
    const deny = () => { throw new ForbiddenException('You cannot request verification for this'); };
    switch (type) {
      case 'USER': if (id !== user.id) deny(); return;
      case 'ORGANIZATION': { const r = await orgRole(this.prisma, id, user.id); if (!r || !['OWNER', 'ADMIN'].includes(r)) deny(); return; }
      case 'CAMPAIGN': { const c = await this.prisma.campaign.findUnique({ where: { id } }); if (!c || c.organizerId !== user.id) deny(); return; }
      case 'PROJECT': { const p = await this.prisma.project.findUnique({ where: { id } }); if (!p || p.ownerId !== user.id) deny(); return; }
      case 'INNOVATION': { const p = await this.prisma.innovation.findUnique({ where: { id } }); if (!p || p.ownerId !== user.id) deny(); return; }
      case 'SERVICE_PROVIDER': { const p = await this.prisma.serviceProviderProfile.findUnique({ where: { id } }); if (!p || p.userId !== user.id) deny(); return; }
      case 'OPPORTUNITY': { const o = await this.prisma.opportunity.findUnique({ where: { id } }); if (!o || (o.createdById !== user.id && !can(user, 'opportunity.moderate'))) deny(); return; }
      default: deny();
    }
  }

  /** Mirrors a decision onto the subject's public verification status. */
  private async apply(type: SubjectType, id: string, status: VerificationStatus) {
    const data = { verificationStatus: status };
    switch (type) {
      case 'ORGANIZATION': return this.prisma.organization.update({ where: { id }, data });
      case 'CAMPAIGN': return this.prisma.campaign.update({ where: { id }, data: { ...data, verified: status === 'VERIFIED' } });
      case 'SERVICE_PROVIDER': return this.prisma.serviceProviderProfile.update({ where: { id }, data });
      case 'OPPORTUNITY': return this.prisma.opportunity.update({ where: { id }, data });
      default: return null; // USER / PROJECT / INNOVATION: status read from the Verification table
    }
  }

  async request(user: AuthUser, dto: RequestVerificationDto) {
    await this.assertRequester(user, dto.subjectType, dto.subjectId);
    const open = await this.prisma.verification.findFirst({ where: { subjectType: dto.subjectType, subjectId: dto.subjectId, status: { in: ['PENDING', 'UNDER_REVIEW'] } } });
    if (open) throw new BadRequestException('A verification request is already in progress');
    const v = await this.prisma.verification.create({
      data: { subjectType: dto.subjectType, subjectId: dto.subjectId, requesterId: user.id, evidence: dto.evidence as Prisma.InputJsonValue, notes: dto.notes },
    });
    await this.apply(dto.subjectType, dto.subjectId, 'PENDING');
    await this.audit.log(user.id, 'verification.request', dto.subjectType, dto.subjectId);
    return { id: v.id, status: v.status };
  }

  async status(type: SubjectType, id: string) {
    const v = await this.prisma.verification.findFirst({ where: { subjectType: type, subjectId: id }, orderBy: { createdAt: 'desc' } });
    const status = v?.status ?? 'NOT_SUBMITTED';
    const expired = v?.expiresAt && v.expiresAt < new Date();
    return { status: expired ? 'EXPIRED' : status, decidedAt: v?.decidedAt ?? null };
  }

  async mine(userId: string) {
    const rows = await this.prisma.verification.findMany({
      where: { requesterId: userId }, orderBy: { createdAt: 'desc' },
      select: { id: true, subjectType: true, subjectId: true, status: true, decisionNote: true, decidedAt: true, createdAt: true },
    });
    return this.withSubjects(rows);
  }

  private withSubjects<T extends { subjectType: SubjectType; subjectId: string }>(rows: T[]) {
    return withSubjects(this.prisma, rows);
  }

  /** Queue filtered to the subject types the reviewer may decide. Evidence included (reviewers only). */
  async queue(user: AuthUser, status?: VerificationStatus) {
    const types = VERIFIABLE.filter((t) => can(user, VERIFY_PERMISSION[t]));
    const rows = await this.prisma.verification.findMany({
      where: { subjectType: { in: types }, status: status ?? { in: ['PENDING', 'UNDER_REVIEW'] } },
      orderBy: { createdAt: 'asc' }, take: 200,
    });
    const requesters = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.requesterId) } }, select: { id: true, name: true, email: true } });
    const byId = new Map(requesters.map((u) => [u.id, u]));
    return this.withSubjects(rows.map((r) => ({ ...r, requester: byId.get(r.requesterId) ?? null })));
  }

  async decide(user: AuthUser, id: string, dto: DecideDto) {
    const v = await this.prisma.verification.findUnique({ where: { id } });
    if (!v) throw new NotFoundException();
    if (!can(user, VERIFY_PERMISSION[v.subjectType])) throw new ForbiddenException('You cannot decide this verification type');
    if (v.requesterId === user.id) throw new ForbiddenException('You cannot review your own verification request');
    const updated = await this.prisma.verification.update({
      where: { id },
      data: { status: dto.status, decisionNote: dto.decisionNote, reviewerId: user.id, decidedAt: new Date(), expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null },
    });
    await this.apply(v.subjectType, v.subjectId, dto.status);
    await this.audit.log(user.id, `verification.${dto.status.toLowerCase()}`, v.subjectType, v.subjectId, { verificationId: id, note: dto.decisionNote });
    await this.notify.notify(v.requesterId, 'verification.decision', `Verification ${dto.status.toLowerCase().replace('_', ' ')}`, dto.decisionNote, '/dashboard/verification', { email: true });
    return updated;
  }
}

@ApiTags('verification')
@Controller('verifications')
export class VerificationController {
  constructor(private svc: VerificationService) {}

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  request(@CurrentUser() user: AuthUser, @Body() dto: RequestVerificationDto) {
    return this.svc.request(user, dto);
  }

  @Get('mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() user: AuthUser) {
    return this.svc.mine(user.id);
  }

  @Get('status/:type/:id')
  status(@Param('type') type: SubjectType, @Param('id') id: string) {
    return this.svc.status(type, id);
  }

  @Get('queue') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('admin.access') @ApiBearerAuth()
  queue(@CurrentUser() user: AuthUser, @Query('status') status?: VerificationStatus) {
    return this.svc.queue(user, status);
  }

  @Patch(':id') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('admin.access') @ApiBearerAuth()
  decide(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: DecideDto) {
    return this.svc.decide(user, id, dto);
  }
}

@Module({ controllers: [VerificationController], providers: [VerificationService], exports: [VerificationService] })
export class VerificationModule {}
