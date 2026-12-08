import { BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, PartialType } from '@nestjs/swagger';
import { OrgMemberRole, OrgType, Prisma } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, IsUrl, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { assertOrgRole, orgRole } from '../common/access';
import { PageQuery, paged, skipTake } from '../common/pagination';
import { uniqueSlug } from '../common/util';
import { AuditService } from '../platform/audit.service';
import { present as presentCampaign } from '../campaigns/campaigns.service';

class OrgDto {
  @IsString() @Length(2, 120) name!: string;
  @IsEnum(OrgType) type!: OrgType;
  @IsString() @Length(2, 60) country!: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsString() @MaxLength(80) registrationNumber?: string;
  @IsOptional() @IsString() @MaxLength(2000) mission?: string;
  @IsOptional() @IsString() @MaxLength(8000) description?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) website?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) logoUrl?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
}
class UpdateOrgDto extends PartialType(OrgDto) {}
class OrgQuery extends PageQuery {
  @IsOptional() @IsEnum(OrgType) type?: OrgType;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsString() verified?: string;
}
class MemberDto {
  @IsEmail() email!: string;
  @IsEnum(OrgMemberRole) role!: OrgMemberRole;
  @IsOptional() @IsString() @MaxLength(80) title?: string;
}
class MemberRoleDto {
  @IsEnum(OrgMemberRole) role!: OrgMemberRole;
}

const publicOrg = (o: Prisma.OrganizationGetPayload<object>) => {
  const { registrationNumber: _r, createdById: _c, deletedAt: _d, phone: _p, ...rest } = o;
  return rest;
};

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async list(q: OrgQuery) {
    const where: Prisma.OrganizationWhereInput = {
      deletedAt: null,
      ...(q.type ? { type: q.type } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.verified === 'true' ? { verificationStatus: 'VERIFIED' } : {}),
      ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { mission: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.organization.findMany({ where, skip, take, orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }], include: { _count: { select: { campaigns: true, projects: true, members: true } } } }),
      this.prisma.organization.count({ where }),
    ]);
    return paged(items.map((o) => ({ ...publicOrg(o), counts: o._count })), total, q);
  }

  async bySlug(slug: string, user?: AuthUser) {
    const o = await this.prisma.organization.findUnique({ where: { slug } });
    if (!o || o.deletedAt) throw new NotFoundException('Organization not found');
    const myRole = user ? await orgRole(this.prisma, o.id, user.id) : null;
    const [members, campaigns, projects, innovations, opportunities] = await Promise.all([
      this.prisma.organizationMember.findMany({ where: { organizationId: o.id }, include: { user: { select: { id: true, name: true, avatarUrl: true, ...(myRole ? { email: true } : {}) } } } }),
      this.prisma.campaign.findMany({ where: { organizationId: o.id, status: 'ACTIVE', deletedAt: null }, take: 6, include: { organizer: { select: { id: true, name: true, avatarUrl: true } } } }),
      this.prisma.project.findMany({ where: { organizationId: o.id, status: 'PUBLISHED', deletedAt: null }, take: 6, select: { id: true, slug: true, title: true, summary: true, stage: true, category: true, country: true } }),
      this.prisma.innovation.findMany({ where: { organizationId: o.id, status: 'PUBLISHED', visibility: 'PUBLIC', deletedAt: null }, take: 6, select: { id: true, slug: true, title: true, summary: true, stage: true, category: true } }),
      this.prisma.opportunity.findMany({ where: { providerOrgId: o.id, status: 'PUBLISHED', deletedAt: null }, take: 6, select: { id: true, slug: true, title: true, type: true, deadline: true } }),
    ]);
    return {
      ...(myRole ? o : publicOrg(o)),
      myRole,
      members: members.map((m) => ({ id: m.id, role: m.role, title: m.title, user: m.user })),
      campaigns: campaigns.map(presentCampaign), projects, innovations, opportunities,
    };
  }

  async create(user: AuthUser, dto: OrgDto) {
    const slug = await uniqueSlug(dto.name, (s) => this.prisma.organization.findUnique({ where: { slug: s } }));
    const o = await this.prisma.organization.create({
      data: { ...dto, slug, createdById: user.id, members: { create: { userId: user.id, role: 'OWNER' } } },
    });
    await this.audit.log(user.id, 'organization.create', 'Organization', o.id);
    return o;
  }

  async update(user: AuthUser, id: string, dto: UpdateOrgDto) {
    await assertOrgRole(this.prisma, id, user, 'ADMIN', 'organization.verify');
    const before = await this.prisma.organization.findUniqueOrThrow({ where: { id } });
    // Changing legal identity invalidates an earlier verification.
    const identityChanged = (dto.name && dto.name !== before.name) || (dto.registrationNumber && dto.registrationNumber !== before.registrationNumber);
    return this.prisma.organization.update({
      where: { id },
      data: { ...dto, ...(identityChanged && before.verificationStatus === 'VERIFIED' ? { verificationStatus: 'NOT_SUBMITTED' } : {}) },
    });
  }

  async addMember(user: AuthUser, orgId: string, dto: MemberDto) {
    await assertOrgRole(this.prisma, orgId, user, 'ADMIN');
    if (dto.role === 'OWNER') await assertOrgRole(this.prisma, orgId, user, 'OWNER');
    const target = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!target) throw new NotFoundException('No Givora account uses that email. Ask them to sign up first.');
    const m = await this.prisma.organizationMember.create({ data: { organizationId: orgId, userId: target.id, role: dto.role, title: dto.title } });
    await this.audit.log(user.id, 'organization.member_add', 'Organization', orgId, { userId: target.id, role: dto.role });
    return m;
  }

  async setRole(user: AuthUser, orgId: string, memberId: string, role: OrgMemberRole) {
    await assertOrgRole(this.prisma, orgId, user, 'ADMIN');
    const m = await this.prisma.organizationMember.findUnique({ where: { id: memberId } });
    if (!m || m.organizationId !== orgId) throw new NotFoundException();
    if (role === 'OWNER' || m.role === 'OWNER') await assertOrgRole(this.prisma, orgId, user, 'OWNER');
    if (m.role === 'OWNER' && role !== 'OWNER') await this.assertAnotherOwner(orgId, m.userId);
    await this.audit.log(user.id, 'organization.member_role', 'Organization', orgId, { memberId, role });
    return this.prisma.organizationMember.update({ where: { id: memberId }, data: { role } });
  }

  async removeMember(user: AuthUser, orgId: string, memberId: string) {
    const m = await this.prisma.organizationMember.findUnique({ where: { id: memberId } });
    if (!m || m.organizationId !== orgId) throw new NotFoundException();
    if (m.userId !== user.id) await assertOrgRole(this.prisma, orgId, user, m.role === 'OWNER' ? 'OWNER' : 'ADMIN');
    if (m.role === 'OWNER') await this.assertAnotherOwner(orgId, m.userId);
    await this.prisma.organizationMember.delete({ where: { id: memberId } });
    await this.audit.log(user.id, 'organization.member_remove', 'Organization', orgId, { memberId });
    return { ok: true };
  }

  private async assertAnotherOwner(orgId: string, exceptUserId: string) {
    const owners = await this.prisma.organizationMember.count({ where: { organizationId: orgId, role: 'OWNER', userId: { not: exceptUserId } } });
    if (!owners) throw new BadRequestException('An organization must keep at least one owner');
  }
}

@ApiTags('organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private svc: OrganizationsService) {}

  @Get() list(@Query() q: OrgQuery) { return this.svc.list(q); }

  @Get(':slug') @UseGuards(OptionalJwtAuthGuard)
  bySlug(@Param('slug') slug: string, @CurrentUser() user?: AuthUser) { return this.svc.bySlug(slug, user); }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() user: AuthUser, @Body() dto: OrgDto) { return this.svc.create(user, dto); }

  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateOrgDto) { return this.svc.update(user, id, dto); }

  @Post(':id/members') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addMember(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: MemberDto) { return this.svc.addMember(user, id, dto); }

  @Patch(':id/members/:memberId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  setRole(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('memberId') memberId: string, @Body() dto: MemberRoleDto) {
    return this.svc.setRole(user, id, memberId, dto.role);
  }

  @Delete(':id/members/:memberId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeMember(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('memberId') memberId: string) {
    return this.svc.removeMember(user, id, memberId);
  }
}

@Module({ controllers: [OrganizationsController], providers: [OrganizationsService] })
export class OrganizationsModule {}
