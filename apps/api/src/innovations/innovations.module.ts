import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InnovationCategory, InnovationStage, Prisma, RequestStatus, SupportType, Visibility } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, Length, Max, MaxLength, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { assertCanManage, assertOrgRole, canManage } from '../common/access';
import { PageQuery, paged, skipTake } from '../common/pagination';
import { uniqueSlug } from '../common/util';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };

class InnovationDto {
  @IsOptional() @IsString() @Length(4, 140) title?: string;
  @IsOptional() @IsString() @MaxLength(300) summary?: string;
  @IsOptional() @IsEnum(InnovationCategory) category?: InnovationCategory;
  @IsOptional() @IsString() @MaxLength(6000) problem?: string;
  @IsOptional() @IsString() @MaxLength(6000) solution?: string;
  @IsOptional() @IsString() @MaxLength(3000) targetUsers?: string;
  @IsOptional() @IsString() @MaxLength(60) country?: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsEnum(InnovationStage) stage?: InnovationStage;
  @IsOptional() @IsEnum(Visibility) visibility?: Visibility;
  @IsOptional() @IsString() @MaxLength(6000) confidentialNotes?: string;
  @IsOptional() @IsUrl(URL_OPTS) prototypeUrl?: string;
  @IsOptional() @IsUrl(URL_OPTS) videoUrl?: string;
  @IsOptional() @IsUrl(URL_OPTS) coverUrl?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsUrl(URL_OPTS, { each: true }) images?: string[];
  @IsOptional() @IsArray() @IsEnum(SupportType, { each: true }) supportNeeded?: SupportType[];
  @IsOptional() @IsInt() @Min(0) @Max(100_000_000) fundingNeeded?: number;
  @IsOptional() @IsString() @MaxLength(4000) teamDescription?: string;
  @IsOptional() @IsInt() @Min(1) @Max(11) draftStep?: number;
  @IsOptional() @IsString() organizationId?: string;
}
class CreateInnovationDto extends InnovationDto {
  @IsString() @Length(4, 140) declare title: string;
}
class InnovationQuery extends PageQuery {
  @IsOptional() @IsEnum(InnovationCategory) category?: InnovationCategory;
  @IsOptional() @IsEnum(InnovationStage) stage?: InnovationStage;
  @IsOptional() @IsEnum(SupportType) support?: SupportType;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsIn(['recent', 'trending', 'followed']) sort?: string;
}
class TeamDto {
  @IsString() @Length(2, 80) name!: string;
  @IsString() @Length(2, 80) role!: string;
  @IsOptional() @IsString() @MaxLength(500) bio?: string;
}
class DocDto {
  @IsString() @Length(2, 120) name!: string;
  @IsUrl(URL_OPTS) url!: string;
  @IsOptional() @IsBoolean() isPublic?: boolean;
}
class PostDto {
  @IsString() @Length(3, 140) title!: string;
  @IsString() @Length(10, 8000) body!: string;
}
class FeedbackDto {
  @IsString() @Length(10, 4000) body!: string;
}
class SupportDto {
  @IsEnum(SupportType) type!: SupportType;
  @IsString() @Length(20, 3000) message!: string;
}
class RespondDto {
  @IsIn(['ACCEPTED', 'DECLINED', 'COMPLETED', 'WITHDRAWN']) status!: RequestStatus;
  @IsOptional() @IsString() @MaxLength(1000) responseNote?: string;
}
class ModerateDto {
  @IsIn(['APPROVE', 'REJECT', 'ARCHIVE']) decision!: 'APPROVE' | 'REJECT' | 'ARCHIVE';
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

const REQUIRED_FOR_SUBMIT = ['title', 'summary', 'category', 'problem', 'solution', 'targetUsers', 'country', 'stage'] as const;
const listSelect = {
  id: true, slug: true, title: true, summary: true, category: true, stage: true, country: true, location: true, coverUrl: true,
  supportNeeded: true, fundingNeededCents: true, currency: true, followerCount: true, supportCount: true, isDemo: true, publishedAt: true,
  owner: { select: { id: true, name: true, avatarUrl: true } },
} satisfies Prisma.InnovationSelect;

@Injectable()
export class InnovationsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService) {}

  private visibleWhere(user?: AuthUser): Prisma.InnovationWhereInput {
    return { status: 'PUBLISHED', deletedAt: null, visibility: user ? { in: ['PUBLIC', 'REGISTERED'] } : 'PUBLIC' };
  }

  async list(q: InnovationQuery, user?: AuthUser) {
    const where: Prisma.InnovationWhereInput = {
      ...this.visibleWhere(user),
      ...(q.category ? { category: q.category } : {}),
      ...(q.stage ? { stage: q.stage } : {}),
      ...(q.support ? { supportNeeded: { has: q.support } } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.q ? { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { summary: { contains: q.q, mode: 'insensitive' } }, { problem: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const orderBy: Prisma.InnovationOrderByWithRelationInput =
      q.sort === 'trending' ? { supportCount: 'desc' } : q.sort === 'followed' ? { followerCount: 'desc' } : { publishedAt: 'desc' };
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.innovation.findMany({ where, orderBy, skip, take, select: listSelect }),
      this.prisma.innovation.count({ where }),
    ]);
    return paged(items, total, q);
  }

  mine(userId: string) {
    return this.prisma.innovation.findMany({
      where: { ownerId: userId, deletedAt: null }, orderBy: { updatedAt: 'desc' },
      select: { ...listSelect, status: true, draftStep: true, visibility: true, moderationNote: true, updatedAt: true, _count: { select: { supportRequests: { where: { status: 'PENDING' } } } } },
    });
  }

  async bySlug(slug: string, user?: AuthUser) {
    const i = await this.prisma.innovation.findUnique({
      where: { slug },
      include: {
        owner: { select: { id: true, name: true, avatarUrl: true } },
        organization: { select: { id: true, slug: true, name: true, verificationStatus: true } },
        team: true, documents: true, updates: { orderBy: { createdAt: 'desc' } },
        projects: { where: { status: 'PUBLISHED', deletedAt: null }, select: { id: true, slug: true, title: true } },
      },
    });
    if (!i || i.deletedAt) throw new NotFoundException('Innovation not found');
    const manager = await canManage(this.prisma, user, i, 'innovation.moderate');
    const isOwner = user?.id === i.ownerId;
    if (!manager) {
      if (i.status !== 'PUBLISHED' || i.visibility === 'PRIVATE') throw new NotFoundException('Innovation not found');
      if (i.visibility === 'REGISTERED' && !user) throw new ForbiddenException('Sign in to view this innovation');
    }
    const { confidentialNotes, moderationNote, documents, ...rest } = i;
    return {
      ...rest,
      documents: manager ? documents : documents.filter((d) => d.isPublic),
      ...(isOwner || manager ? { confidentialNotes, moderationNote } : {}),
      canManage: manager,
    };
  }

  async create(user: AuthUser, dto: CreateInnovationDto) {
    if (dto.organizationId) await assertOrgRole(this.prisma, dto.organizationId, user, 'EDITOR');
    const slug = await uniqueSlug(dto.title, (s) => this.prisma.innovation.findUnique({ where: { slug: s } }));
    const { fundingNeeded, ...rest } = dto;
    const i = await this.prisma.innovation.create({
      data: { ...rest, slug, ownerId: user.id, fundingNeededCents: fundingNeeded != null ? fundingNeeded * 100 : null },
    });
    if (!user.roles.includes('FOUNDER')) await this.prisma.userRole.createMany({ data: [{ userId: user.id, role: 'FOUNDER' }], skipDuplicates: true });
    return i;
  }

  private async load(id: string) {
    const i = await this.prisma.innovation.findUnique({ where: { id } });
    if (!i || i.deletedAt) throw new NotFoundException('Innovation not found');
    return i;
  }

  async update(user: AuthUser, id: string, dto: InnovationDto) {
    const i = await this.load(id);
    await assertCanManage(this.prisma, user, i);
    if (dto.organizationId) await assertOrgRole(this.prisma, dto.organizationId, user, 'EDITOR');
    const { fundingNeeded, ...rest } = dto;
    return this.prisma.innovation.update({
      where: { id },
      data: { ...rest, ...(fundingNeeded !== undefined ? { fundingNeededCents: fundingNeeded * 100 } : {}) },
    });
  }

  async submit(user: AuthUser, id: string) {
    const i = await this.load(id);
    await assertCanManage(this.prisma, user, i);
    if (!['DRAFT', 'REJECTED'].includes(i.status)) throw new BadRequestException(`Cannot submit an innovation that is ${i.status}`);
    const missing = REQUIRED_FOR_SUBMIT.filter((k) => !i[k]);
    if (missing.length) throw new BadRequestException(`Complete these fields before submitting: ${missing.join(', ')}`);
    return this.prisma.innovation.update({ where: { id }, data: { status: 'PENDING_REVIEW' } });
  }

  queue() {
    return this.prisma.innovation.findMany({ where: { status: 'PENDING_REVIEW', deletedAt: null }, orderBy: { updatedAt: 'asc' }, select: { ...listSelect, status: true, problem: true, solution: true, visibility: true } });
  }

  async moderate(user: AuthUser, id: string, dto: ModerateDto) {
    const i = await this.load(id);
    if (dto.decision !== 'ARCHIVE' && i.status !== 'PENDING_REVIEW') throw new BadRequestException('Not awaiting review');
    if (dto.decision !== 'APPROVE' && !dto.note?.trim()) throw new BadRequestException('A note explaining the decision is required');
    const status = ({ APPROVE: 'PUBLISHED', REJECT: 'REJECTED', ARCHIVE: 'ARCHIVED' } as const)[dto.decision];
    const updated = await this.prisma.innovation.update({
      where: { id }, data: { status, moderationNote: dto.note ?? null, ...(status === 'PUBLISHED' && !i.publishedAt ? { publishedAt: new Date() } : {}) },
    });
    await this.audit.log(user.id, `innovation.${dto.decision.toLowerCase()}`, 'Innovation', id, { note: dto.note ?? null });
    await this.notify.notify(i.ownerId, 'moderation.decision', `"${i.title}" was ${status.toLowerCase()}`, dto.note, `/innovations/${i.slug}`, { email: true });
    return updated;
  }

  async remove(user: AuthUser, id: string) {
    const i = await this.load(id);
    await assertCanManage(this.prisma, user, i, 'innovation.moderate');
    await this.prisma.innovation.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }

  async addTeam(user: AuthUser, id: string, dto: TeamDto) {
    await assertCanManage(this.prisma, user, await this.load(id));
    return this.prisma.innovationTeamMember.create({ data: { ...dto, innovationId: id } });
  }
  async removeTeam(user: AuthUser, id: string, memberId: string) {
    await assertCanManage(this.prisma, user, await this.load(id));
    await this.prisma.innovationTeamMember.deleteMany({ where: { id: memberId, innovationId: id } });
    return { ok: true };
  }
  async addDoc(user: AuthUser, id: string, dto: DocDto) {
    await assertCanManage(this.prisma, user, await this.load(id));
    return this.prisma.innovationDocument.create({ data: { ...dto, isPublic: dto.isPublic ?? false, innovationId: id } });
  }
  async removeDoc(user: AuthUser, id: string, docId: string) {
    await assertCanManage(this.prisma, user, await this.load(id));
    await this.prisma.innovationDocument.deleteMany({ where: { id: docId, innovationId: id } });
    return { ok: true };
  }

  async postUpdate(user: AuthUser, id: string, dto: PostDto) {
    const i = await this.load(id);
    await assertCanManage(this.prisma, user, i);
    const u = await this.prisma.innovationUpdate.create({ data: { ...dto, innovationId: id, authorId: user.id } });
    const followers = await this.prisma.follow.findMany({ where: { subjectType: 'INNOVATION', subjectId: id }, select: { userId: true } });
    await this.notify.notifyMany(followers.map((f) => f.userId).filter((x) => x !== user.id), 'campaign.update', `Update: ${i.title}`, dto.title, `/innovations/${i.slug}`);
    return u;
  }

  private async assertInteractable(id: string, user: AuthUser) {
    const i = await this.load(id);
    if (i.status !== 'PUBLISHED' || i.visibility === 'PRIVATE') throw new NotFoundException('Innovation not found');
    if (i.ownerId === user.id) throw new BadRequestException('This is your own innovation');
    return i;
  }

  async feedback(user: AuthUser, id: string, dto: FeedbackDto) {
    const i = await this.assertInteractable(id, user);
    const f = await this.prisma.innovationFeedback.create({ data: { innovationId: id, authorId: user.id, body: dto.body } });
    await this.notify.notify(i.ownerId, 'innovation.feedback', `New feedback on ${i.title}`, dto.body.slice(0, 140), `/dashboard/innovations`);
    return f;
  }

  async listFeedback(user: AuthUser, id: string) {
    await assertCanManage(this.prisma, user, await this.load(id), 'innovation.moderate');
    const rows = await this.prisma.innovationFeedback.findMany({ where: { innovationId: id }, orderBy: { createdAt: 'desc' } });
    const authors = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.authorId) } }, select: { id: true, name: true } });
    return rows.map((r) => ({ ...r, author: authors.find((a) => a.id === r.authorId) }));
  }

  async offerSupport(user: AuthUser, id: string, dto: SupportDto) {
    const i = await this.assertInteractable(id, user);
    const open = await this.prisma.innovationSupportRequest.count({ where: { innovationId: id, fromUserId: user.id, type: dto.type, status: 'PENDING' } });
    if (open) throw new BadRequestException('You already have a pending offer of this kind');
    const r = await this.prisma.innovationSupportRequest.create({ data: { innovationId: id, fromUserId: user.id, ...dto } });
    await this.notify.notify(i.ownerId, 'innovation.support', `${user.name} offered ${dto.type.toLowerCase().replace(/_/g, ' ')}`, dto.message.slice(0, 140), `/dashboard/innovations`, { email: true });
    return r;
  }

  async supportRequests(user: AuthUser, id: string) {
    await assertCanManage(this.prisma, user, await this.load(id));
    const rows = await this.prisma.innovationSupportRequest.findMany({ where: { innovationId: id }, orderBy: { createdAt: 'desc' } });
    const from = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.fromUserId) } }, select: { id: true, name: true, avatarUrl: true } });
    return rows.map((r) => ({ ...r, from: from.find((u) => u.id === r.fromUserId) }));
  }

  async mySupportOffers(userId: string) {
    return this.prisma.innovationSupportRequest.findMany({
      where: { fromUserId: userId }, orderBy: { createdAt: 'desc' },
      include: { innovation: { select: { title: true, slug: true } } },
    });
  }

  async respond(user: AuthUser, reqId: string, dto: RespondDto) {
    const r = await this.prisma.innovationSupportRequest.findUnique({ where: { id: reqId }, include: { innovation: true } });
    if (!r) throw new NotFoundException();
    if (dto.status === 'WITHDRAWN') {
      if (r.fromUserId !== user.id) throw new ForbiddenException();
    } else {
      await assertCanManage(this.prisma, user, r.innovation);
    }
    if (r.status !== 'PENDING' && !(r.status === 'ACCEPTED' && dto.status === 'COMPLETED')) throw new BadRequestException(`Request is already ${r.status}`);
    const updated = await this.prisma.innovationSupportRequest.update({ where: { id: reqId }, data: { status: dto.status, responseNote: dto.responseNote } });
    if (dto.status !== 'WITHDRAWN') {
      await this.notify.notify(r.fromUserId, 'collaboration.request', `Your offer to ${r.innovation.title} was ${dto.status.toLowerCase()}`, dto.responseNote, `/innovations/${r.innovation.slug}`);
    }
    return updated;
  }

  /** Journey B: turn a published innovation into a structured project draft. */
  async toProject(user: AuthUser, id: string) {
    const i = await this.load(id);
    await assertCanManage(this.prisma, user, i);
    if (i.status !== 'PUBLISHED') throw new BadRequestException('Publish the innovation before creating a project from it');
    const slug = await uniqueSlug(i.title, (s) => this.prisma.project.findUnique({ where: { slug: s } }));
    const category = ({ AGRITECH: 'AGRICULTURE', EDTECH: 'EDUCATION', HEALTHTECH: 'HEALTHCARE', CLIMATE: 'RENEWABLE_ENERGY', MANUFACTURING: 'MANUFACTURING', RESEARCH: 'RESEARCH', YOUTH: 'YOUTH', COMMUNITY: 'COMMUNITY' } as Record<string, string>)[i.category ?? ''] ?? 'TECHNOLOGY';
    return this.prisma.project.create({
      data: {
        slug, title: i.title, summary: i.summary ?? i.title, problem: i.problem, description: i.solution, category: category as never,
        country: i.country ?? 'Unspecified', location: i.location, targetBeneficiaries: i.targetUsers, ownerId: user.id,
        organizationId: i.organizationId, innovationId: i.id, currency: i.currency, coverUrl: i.coverUrl,
      },
    });
  }
}

@ApiTags('innovations')
@Controller('innovations')
export class InnovationsController {
  constructor(private svc: InnovationsService) {}

  @Get() @UseGuards(OptionalJwtAuthGuard)
  list(@Query() q: InnovationQuery, @CurrentUser() user?: AuthUser) { return this.svc.list(q, user); }

  @Get('mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() user: AuthUser) { return this.svc.mine(user.id); }

  @Get('support/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  myOffers(@CurrentUser() user: AuthUser) { return this.svc.mySupportOffers(user.id); }

  @Patch('support/:reqId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  respond(@CurrentUser() user: AuthUser, @Param('reqId') reqId: string, @Body() dto: RespondDto) { return this.svc.respond(user, reqId, dto); }

  @Get('moderation/queue') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('innovation.moderate') @ApiBearerAuth()
  queue() { return this.svc.queue(); }

  @Get(':slug') @UseGuards(OptionalJwtAuthGuard)
  bySlug(@Param('slug') slug: string, @CurrentUser() user?: AuthUser) { return this.svc.bySlug(slug, user); }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInnovationDto) { return this.svc.create(user, dto); }

  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: InnovationDto) { return this.svc.update(user, id, dto); }

  @Delete(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.svc.remove(user, id); }

  @Post(':id/submit') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  submit(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.svc.submit(user, id); }

  @Post(':id/moderate') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('innovation.moderate') @ApiBearerAuth()
  moderate(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ModerateDto) { return this.svc.moderate(user, id, dto); }

  @Post(':id/team') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addTeam(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: TeamDto) { return this.svc.addTeam(user, id, dto); }

  @Delete(':id/team/:memberId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeTeam(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('memberId') m: string) { return this.svc.removeTeam(user, id, m); }

  @Post(':id/documents') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addDoc(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: DocDto) { return this.svc.addDoc(user, id, dto); }

  @Delete(':id/documents/:docId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeDoc(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('docId') d: string) { return this.svc.removeDoc(user, id, d); }

  @Post(':id/updates') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  postUpdate(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: PostDto) { return this.svc.postUpdate(user, id, dto); }

  @Post(':id/feedback') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  feedback(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: FeedbackDto) { return this.svc.feedback(user, id, dto); }

  @Get(':id/feedback') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  listFeedback(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.svc.listFeedback(user, id); }

  @Post(':id/support') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  support(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SupportDto) { return this.svc.offerSupport(user, id, dto); }

  @Get(':id/support') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  supportList(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.svc.supportRequests(user, id); }

  @Post(':id/project') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  toProject(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.svc.toProject(user, id); }
}

@Module({ controllers: [InnovationsController], providers: [InnovationsService] })
export class InnovationsModule {}
