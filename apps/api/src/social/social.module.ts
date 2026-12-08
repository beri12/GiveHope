import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FollowKind, ReportStatus, SubjectType } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions, can } from '../auth/decorators';
import { AuditService } from '../platform/audit.service';
import { withSubjects } from '../common/subjects';

const COMMENTABLE: SubjectType[] = ['CAMPAIGN', 'INNOVATION', 'PROJECT'];
const FOLLOWABLE: SubjectType[] = ['CAMPAIGN', 'INNOVATION', 'PROJECT', 'ORGANIZATION', 'OPPORTUNITY'];

class CommentDto {
  @IsEnum(SubjectType) subjectType!: SubjectType;
  @IsString() subjectId!: string;
  @IsString() @Length(2, 2000) body!: string;
}
class FollowDto {
  @IsEnum(SubjectType) subjectType!: SubjectType;
  @IsString() subjectId!: string;
  @IsOptional() @IsEnum(FollowKind) kind?: FollowKind;
}
class ReportDto {
  @IsEnum(SubjectType) subjectType!: SubjectType;
  @IsString() subjectId!: string;
  @IsIn(['fraud', 'misleading', 'spam', 'abuse', 'privacy', 'ip_violation', 'prohibited', 'other']) reason!: string;
  @IsOptional() @IsString() @MaxLength(2000) details?: string;
}
class ResolveReportDto {
  @IsIn(['REVIEWING', 'ACTIONED', 'DISMISSED']) status!: ReportStatus;
  @IsString() @Length(3, 2000) resolution!: string;
}

/** Confirms the subject exists and is publicly visible before users can interact with it. */
@Injectable()
export class SubjectsService {
  constructor(private prisma: PrismaService) {}

  async assertPublic(type: SubjectType, id: string) {
    const ok = await ({
      CAMPAIGN: () => this.prisma.campaign.count({ where: { id, deletedAt: null, status: { in: ['ACTIVE', 'COMPLETED', 'CLOSED'] } } }),
      INNOVATION: () => this.prisma.innovation.count({ where: { id, deletedAt: null, status: 'PUBLISHED', visibility: { not: 'PRIVATE' } } }),
      PROJECT: () => this.prisma.project.count({ where: { id, deletedAt: null, status: 'PUBLISHED' } }),
      ORGANIZATION: () => this.prisma.organization.count({ where: { id, deletedAt: null } }),
      OPPORTUNITY: () => this.prisma.opportunity.count({ where: { id, deletedAt: null, status: 'PUBLISHED' } }),
    } as Partial<Record<SubjectType, () => Promise<number>>>)[type]?.();
    if (!ok) throw new NotFoundException('Not found');
  }

  async ownerOf(type: SubjectType, id: string): Promise<string | null> {
    const pick = async () => {
      switch (type) {
        case 'CAMPAIGN': return (await this.prisma.campaign.findUnique({ where: { id }, select: { organizerId: true } }))?.organizerId;
        case 'INNOVATION': return (await this.prisma.innovation.findUnique({ where: { id }, select: { ownerId: true } }))?.ownerId;
        case 'PROJECT': return (await this.prisma.project.findUnique({ where: { id }, select: { ownerId: true } }))?.ownerId;
        default: return null;
      }
    };
    return (await pick()) ?? null;
  }
}

@ApiTags('social')
@Controller()
export class SocialController {
  constructor(private prisma: PrismaService, private subjects: SubjectsService, private audit: AuditService) {}

  @Get('comments')
  async comments(@Query('subjectType') subjectType: SubjectType, @Query('subjectId') subjectId: string) {
    if (!COMMENTABLE.includes(subjectType)) throw new BadRequestException('Comments are not supported here');
    const rows = await this.prisma.comment.findMany({ where: { subjectType, subjectId, hidden: false }, orderBy: { createdAt: 'desc' }, take: 100 });
    const authors = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.authorId) } }, select: { id: true, name: true, avatarUrl: true } });
    const byId = new Map(authors.map((a) => [a.id, a]));
    return rows.map((r) => ({ ...r, author: byId.get(r.authorId) ?? { id: r.authorId, name: 'Former member', avatarUrl: null } }));
  }

  @Post('comments') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async comment(@CurrentUser() user: AuthUser, @Body() dto: CommentDto) {
    if (!COMMENTABLE.includes(dto.subjectType)) throw new BadRequestException('Comments are not supported here');
    await this.subjects.assertPublic(dto.subjectType, dto.subjectId);
    return this.prisma.comment.create({ data: { ...dto, body: dto.body.trim(), authorId: user.id } });
  }

  /** Authors can delete their comment; subject owners and moderators can hide any. */
  @Delete('comments/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async hideComment(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const c = await this.prisma.comment.findUnique({ where: { id } });
    if (!c) throw new NotFoundException();
    const owner = await this.subjects.ownerOf(c.subjectType, c.subjectId);
    if (c.authorId !== user.id && owner !== user.id && !can(user, 'reports.manage')) throw new ForbiddenException();
    await this.prisma.comment.update({ where: { id }, data: { hidden: true } });
    if (c.authorId !== user.id) await this.audit.log(user.id, 'comment.hide', 'Comment', id);
    return { ok: true };
  }

  @Get('follows/status') @UseGuards(OptionalJwtAuthGuard)
  async followStatus(@CurrentUser() user: AuthUser | undefined, @Query('subjectType') subjectType: SubjectType, @Query('subjectId') subjectId: string) {
    const [followers, supporters, mine] = await Promise.all([
      this.prisma.follow.count({ where: { subjectType, subjectId, kind: 'FOLLOW' } }),
      this.prisma.follow.count({ where: { subjectType, subjectId, kind: 'SUPPORT' } }),
      user ? this.prisma.follow.findMany({ where: { subjectType, subjectId, userId: user.id }, select: { kind: true } }) : Promise.resolve([] as { kind: FollowKind }[]),
    ]);
    return { followers, supporters, following: mine.some((m) => m.kind === 'FOLLOW'), supporting: mine.some((m) => m.kind === 'SUPPORT') };
  }

  @Post('follows') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async follow(@CurrentUser() user: AuthUser, @Body() dto: FollowDto) {
    if (!FOLLOWABLE.includes(dto.subjectType)) throw new BadRequestException('Cannot follow this');
    await this.subjects.assertPublic(dto.subjectType, dto.subjectId);
    const kind = dto.kind ?? 'FOLLOW';
    const existing = await this.prisma.follow.findUnique({ where: { userId_subjectType_subjectId_kind: { userId: user.id, subjectType: dto.subjectType, subjectId: dto.subjectId, kind } } });
    const delta = existing ? -1 : 1;
    if (existing) await this.prisma.follow.delete({ where: { id: existing.id } });
    else await this.prisma.follow.create({ data: { userId: user.id, subjectType: dto.subjectType, subjectId: dto.subjectId, kind } });
    if (dto.subjectType === 'INNOVATION') {
      await this.prisma.innovation.update({ where: { id: dto.subjectId }, data: kind === 'FOLLOW' ? { followerCount: { increment: delta } } : { supportCount: { increment: delta } } });
    }
    return { active: !existing };
  }

  @Get('follows/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  async myFollows(@CurrentUser() user: AuthUser) {
    return withSubjects(this.prisma, await this.prisma.follow.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } }));
  }

  /** Anyone may report; signed-in reporters are recorded. */
  @Post('reports') @UseGuards(OptionalJwtAuthGuard)
  async report(@CurrentUser() user: AuthUser | undefined, @Body() dto: ReportDto) {
    const r = await this.prisma.report.create({ data: { ...dto, reporterId: user?.id ?? null } });
    return { id: r.id, status: r.status };
  }

  @Get('reports') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('reports.manage') @ApiBearerAuth()
  async reports(@Query('status') status?: ReportStatus) {
    return withSubjects(this.prisma, await this.prisma.report.findMany({ where: status ? { status } : { status: { in: ['OPEN', 'REVIEWING'] } }, orderBy: { createdAt: 'asc' }, take: 200 }));
  }

  @Patch('reports/:id') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('reports.manage') @ApiBearerAuth()
  async resolve(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ResolveReportDto) {
    const r = await this.prisma.report.update({ where: { id }, data: { status: dto.status, resolution: dto.resolution, resolverId: user.id } });
    await this.audit.log(user.id, `report.${dto.status.toLowerCase()}`, 'Report', id, { resolution: dto.resolution });
    return r;
  }
}

@Module({ controllers: [SocialController], providers: [SubjectsService], exports: [SubjectsService] })
export class SocialModule {}
