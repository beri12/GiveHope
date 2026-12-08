import { BadRequestException, Body, Controller, Get, Module, NotFoundException, Param, Patch, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoleKey } from '@prisma/client';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { publicUser } from '../auth/auth.service';
import { SELF_ASSIGNABLE } from '../common/rbac';

class UpdateProfileDto {
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) avatarUrl?: string;
  @IsOptional() @IsString() @MaxLength(140) headline?: string;
  @IsOptional() @IsString() @MaxLength(4000) bio?: string;
  @IsOptional() @IsString() @MaxLength(60) country?: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) website?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) @MaxLength(40, { each: true }) skills?: string[];
  @IsOptional() @IsBoolean() isPublic?: boolean;
}

class AccountTypesDto {
  @IsArray() @ArrayMaxSize(7) @IsEnum(RoleKey, { each: true })
  types!: RoleKey[];
}

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async me(@CurrentUser() auth: AuthUser) {
    const user = await this.prisma.user.findUnique({ where: { id: auth.id }, include: { roles: true, profile: true } });
    if (!user) throw new NotFoundException();
    const mine = { organizerId: user.id, deletedAt: null };
    const [raised, active, orgs, unread, provider] = await Promise.all([
      this.prisma.campaign.aggregate({ where: mine, _sum: { raisedCents: true, shareCount: true, supporterCount: true } }),
      this.prisma.campaign.count({ where: { ...mine, status: 'ACTIVE' } }),
      this.prisma.organizationMember.findMany({ where: { userId: user.id }, include: { organization: { select: { id: true, slug: true, name: true, type: true, verificationStatus: true } } } }),
      this.prisma.notification.count({ where: { userId: user.id, readAt: null } }),
      this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id }, select: { id: true, slug: true, displayName: true, verificationStatus: true } }),
    ]);
    return {
      ...publicUser(user),
      profile: user.profile,
      organizations: orgs.map((m) => ({ ...m.organization, memberRole: m.role })),
      providerProfile: provider,
      unreadNotifications: unread,
      stats: {
        raisedCents: raised._sum.raisedCents ?? 0,
        shares: raised._sum.shareCount ?? 0,
        supporters: raised._sum.supporterCount ?? 0,
        activeCampaigns: active,
      },
    };
  }

  @Patch('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async updateMe(@CurrentUser() auth: AuthUser, @Body() dto: UpdateProfileDto) {
    const { name, avatarUrl, ...profile } = dto;
    await this.prisma.user.update({
      where: { id: auth.id },
      data: { ...(name ? { name } : {}), ...(avatarUrl !== undefined ? { avatarUrl } : {}), profile: { upsert: { create: profile, update: profile } } },
    });
    return this.me(auth);
  }

  /** Replace self-selected account types. Admin roles are never touched here. */
  @Put('me/account-types') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async setTypes(@CurrentUser() auth: AuthUser, @Body() dto: AccountTypesDto) {
    const bad = dto.types.filter((t) => !SELF_ASSIGNABLE.includes(t));
    if (bad.length) throw new BadRequestException(`Not self-assignable: ${bad.join(', ')}`);
    const keep = new Set<RoleKey>(['INDIVIDUAL', ...dto.types]);
    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: auth.id, role: { in: SELF_ASSIGNABLE.filter((r) => !keep.has(r)) } } }),
      this.prisma.userRole.createMany({ data: [...keep].map((role) => ({ userId: auth.id, role })), skipDuplicates: true }),
    ]);
    return this.me(auth);
  }

  /** Public profile — only fields the user chose to make public. Never email. */
  @Get(':id')
  async profile(@Param('id') id: string) {
    const u = await this.prisma.user.findUnique({
      where: { id },
      include: { profile: true, roles: true, providerProfile: { select: { slug: true, displayName: true, deletedAt: true } } },
    });
    if (!u || u.deletedAt || u.status !== 'ACTIVE') throw new NotFoundException();
    const visible = u.profile?.isPublic !== false;
    const [campaigns, innovations, projects, orgs] = await Promise.all([
      this.prisma.campaign.findMany({ where: { organizerId: id, status: 'ACTIVE', deletedAt: null }, select: { id: true, slug: true, title: true, raisedCents: true, goalCents: true, currency: true }, take: 6 }),
      this.prisma.innovation.findMany({ where: { ownerId: id, status: 'PUBLISHED', visibility: 'PUBLIC', deletedAt: null }, select: { id: true, slug: true, title: true, stage: true }, take: 6 }),
      this.prisma.project.findMany({ where: { ownerId: id, status: 'PUBLISHED', deletedAt: null }, select: { id: true, slug: true, title: true, stage: true }, take: 6 }),
      this.prisma.organizationMember.findMany({ where: { userId: id }, select: { role: true, organization: { select: { slug: true, name: true } } } }),
    ]);
    return {
      id: u.id, name: u.name, avatarUrl: u.avatarUrl, createdAt: u.createdAt,
      accountTypes: u.roles.map((r) => r.role).filter((r) => SELF_ASSIGNABLE.includes(r)),
      profile: visible ? { headline: u.profile?.headline, bio: u.profile?.bio, country: u.profile?.country, location: u.profile?.location, website: u.profile?.website, skills: u.profile?.skills ?? [] } : null,
      provider: u.providerProfile && !u.providerProfile.deletedAt ? { slug: u.providerProfile.slug, displayName: u.providerProfile.displayName } : null,
      campaigns, innovations, projects,
      organizations: orgs.map((o) => o.organization),
    };
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}
