import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SubjectType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsOptional, IsString, IsUrl, Length, MaxLength, ValidateNested } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { NotificationsService } from '../platform/notifications.service';

class AttachmentDto {
  @IsString() @Length(1, 120) name!: string;
  @IsUrl({ require_protocol: true, protocols: ['https'] }) url!: string;
}
class MessageDto {
  @IsString() @Length(1, 5000) body!: string;
  @IsOptional() @IsArray() @ArrayMaxSize(5) @ValidateNested({ each: true }) @Type(() => AttachmentDto) attachments?: AttachmentDto[];
}
class StartDto extends MessageDto {
  @IsString() recipientId!: string;
  @IsOptional() @IsString() @MaxLength(140) subject?: string;
  @IsOptional() @IsEnum(SubjectType) contextType?: SubjectType;
  @IsOptional() @IsString() contextId?: string;
}

/** Max new conversations a member can start per 24 h with people they have never talked to. */
const NEW_CONVERSATION_LIMIT = Number(process.env.NEW_CONVERSATION_LIMIT ?? 15);

@Injectable()
export class MessagingService {
  constructor(private prisma: PrismaService, private notify: NotificationsService) {}

  private async blocked(a: string, b: string) {
    return !!(await this.prisma.userBlock.findFirst({ where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] } }));
  }

  async start(user: AuthUser, d: StartDto) {
    if (d.recipientId === user.id) throw new BadRequestException('You cannot message yourself');
    const to = await this.prisma.user.findUnique({ where: { id: d.recipientId } });
    if (!to || to.deletedAt || to.status !== 'ACTIVE') throw new NotFoundException('Recipient not found');
    if (await this.blocked(user.id, to.id)) throw new ForbiddenException('You cannot message this member');
    // Reuse an existing 1:1 thread with the same context.
    const existing = await this.prisma.conversation.findFirst({
      where: {
        contextType: d.contextType ?? null, contextId: d.contextId ?? null,
        AND: [{ participants: { some: { userId: user.id } } }, { participants: { some: { userId: to.id } } }],
        participants: { every: { userId: { in: [user.id, to.id] } } },
      },
    });
    if (existing) { await this.send(user, existing.id, d); return { id: existing.id }; }
    const hadContact = await this.prisma.conversation.count({ where: { AND: [{ participants: { some: { userId: user.id } } }, { participants: { some: { userId: to.id } } }] } });
    if (!hadContact) {
      const recent = await this.prisma.conversation.count({ where: { createdAt: { gte: new Date(Date.now() - 864e5) }, messages: { some: { senderId: user.id } }, participants: { some: { userId: user.id } } } });
      if (recent >= NEW_CONVERSATION_LIMIT) throw new BadRequestException('Daily limit for new conversations reached. Please try again tomorrow.');
    }
    const c = await this.prisma.conversation.create({
      data: {
        subject: d.subject, contextType: d.contextType, contextId: d.contextId,
        participants: { create: [{ userId: user.id, lastReadAt: new Date() }, { userId: to.id }] },
      },
    });
    await this.send(user, c.id, d);
    return { id: c.id };
  }

  async list(user: AuthUser) {
    const parts = await this.prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      include: {
        conversation: {
          include: {
            participants: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
            messages: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: 'desc' } },
    });
    return Promise.all(parts.map(async (p) => ({
      id: p.conversationId, subject: p.conversation.subject, contextType: p.conversation.contextType, contextId: p.conversation.contextId,
      lastMessageAt: p.conversation.lastMessageAt,
      others: p.conversation.participants.filter((x) => x.userId !== user.id).map((x) => x.user),
      last: p.conversation.messages[0] ?? null,
      unread: await this.prisma.message.count({ where: { conversationId: p.conversationId, senderId: { not: user.id }, deletedAt: null, ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}) } }),
    })));
  }

  private async participant(user: AuthUser, id: string) {
    const p = await this.prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId: id, userId: user.id } } });
    if (!p) throw new NotFoundException('Conversation not found');
    return p;
  }

  async messages(user: AuthUser, id: string) {
    await this.participant(user, id);
    const [c, msgs] = await Promise.all([
      this.prisma.conversation.findUnique({ where: { id }, include: { participants: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } } } }),
      this.prisma.message.findMany({ where: { conversationId: id }, orderBy: { createdAt: 'asc' }, take: 500, include: { attachments: true } }),
    ]);
    await this.prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId: user.id } }, data: { lastReadAt: new Date() } });
    const others = c!.participants.filter((p) => p.userId !== user.id);
    return {
      id, subject: c!.subject, participants: c!.participants.map((p) => ({ ...p.user, lastReadAt: p.lastReadAt })),
      messages: msgs.map((m) => ({
        ...m, body: m.deletedAt ? '' : m.body, attachments: m.deletedAt ? [] : m.attachments,
        readByAll: m.senderId === user.id && others.every((o) => o.lastReadAt && o.lastReadAt >= m.createdAt),
      })),
    };
  }

  async send(user: AuthUser, id: string, d: MessageDto) {
    await this.participant(user, id);
    const others = await this.prisma.conversationParticipant.findMany({ where: { conversationId: id, userId: { not: user.id } } });
    for (const o of others) if (await this.blocked(user.id, o.userId)) throw new ForbiddenException('You cannot message this member');
    const m = await this.prisma.message.create({
      data: { conversationId: id, senderId: user.id, body: d.body.trim(), attachments: d.attachments?.length ? { create: d.attachments } : undefined },
      include: { attachments: true },
    });
    await this.prisma.conversation.update({ where: { id }, data: { lastMessageAt: m.createdAt } });
    await this.prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId: user.id } }, data: { lastReadAt: m.createdAt } });
    await this.notify.notifyMany(others.map((o) => o.userId), 'message.new', `New message from ${user.name}`, d.body.slice(0, 120), `/messages/${id}`);
    return m;
  }

  async deleteMessage(user: AuthUser, mid: string) {
    const m = await this.prisma.message.findUnique({ where: { id: mid } });
    if (!m || m.senderId !== user.id) throw new NotFoundException();
    await this.prisma.message.update({ where: { id: mid }, data: { deletedAt: new Date() } });
    return { ok: true };
  }

  async block(user: AuthUser, targetId: string) {
    if (targetId === user.id) throw new BadRequestException();
    await this.prisma.userBlock.upsert({ where: { blockerId_blockedId: { blockerId: user.id, blockedId: targetId } }, create: { blockerId: user.id, blockedId: targetId }, update: {} });
    return { blocked: true };
  }
  async unblock(user: AuthUser, targetId: string) {
    await this.prisma.userBlock.deleteMany({ where: { blockerId: user.id, blockedId: targetId } });
    return { blocked: false };
  }
  async blocks(user: AuthUser) {
    const rows = await this.prisma.userBlock.findMany({ where: { blockerId: user.id } });
    return this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.blockedId) } }, select: { id: true, name: true } });
  }
}

@ApiTags('messaging')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class MessagingController {
  constructor(private svc: MessagingService) {}
  @Get('conversations') list(@CurrentUser() u: AuthUser) { return this.svc.list(u); }
  @Post('conversations') @Throttle({ default: { limit: 20, ttl: 60_000 } }) start(@CurrentUser() u: AuthUser, @Body() d: StartDto) { return this.svc.start(u, d); }
  @Get('conversations/:id') messages(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.messages(u, id); }
  @Post('conversations/:id/messages') @Throttle({ default: { limit: 60, ttl: 60_000 } }) send(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: MessageDto) { return this.svc.send(u, id, d); }
  @Delete('messages/:id') del(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.deleteMessage(u, id); }
  @Get('blocks') blocks(@CurrentUser() u: AuthUser) { return this.svc.blocks(u); }
  @Post('blocks/:userId') @HttpCode(200) block(@CurrentUser() u: AuthUser, @Param('userId') id: string) { return this.svc.block(u, id); }
  @Delete('blocks/:userId') unblock(@CurrentUser() u: AuthUser, @Param('userId') id: string) { return this.svc.unblock(u, id); }
}

@Module({ controllers: [MessagingController], providers: [MessagingService] })
export class MessagingModule {}
