import { BadRequestException, Body, Controller, HttpCode, Module, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { OptionalJwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { NotificationsService } from '../platform/notifications.service';
import { EmailService } from '../platform/email.service';
import { AuditService } from '../platform/audit.service';

export const SUPPORT_TOPICS = ['general', 'account', 'donation', 'fundraiser', 'verification', 'partnership', 'safety', 'story', 'press', 'careers', 'membership', 'support'] as const;

class ContactDto {
  @IsIn(SUPPORT_TOPICS as unknown as string[]) topic!: string;
  @IsString() @Length(2, 80) name!: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @IsString() @Length(10, 4000) message!: string;
}

/**
 * Contact form. Messages are delivered to support staff as in-app notifications and, if
 * SUPPORT_INBOX_EMAIL is set, by email. Nothing is shown publicly.
 */
@ApiTags('support')
@Controller('support')
export class SupportController {
  constructor(private prisma: PrismaService, private notify: NotificationsService, private email: EmailService, private audit: AuditService) {}

  @Post('contact') @HttpCode(200) @UseGuards(OptionalJwtAuthGuard) @Throttle({ default: { limit: 5, ttl: 60 * 60_000 } })
  async contact(@CurrentUser() user: AuthUser | undefined, @Body() d: ContactDto) {
    const replyTo = user?.email ?? d.email;
    if (!replyTo) throw new BadRequestException('Give an email address so we can reply');
    const staff = await this.prisma.userRole.findMany({ where: { role: { in: ['SUPPORT_AGENT', 'PLATFORM_ADMIN', 'SUPER_ADMIN'] }, user: { status: 'ACTIVE', deletedAt: null } }, select: { userId: true } });
    const title = `Contact form (${d.topic}) from ${d.name}`;
    const body = `${d.message}\n\nReply to: ${replyTo}${user ? ` (member ${user.id})` : ' (not signed in)'}`;
    await this.notify.notifyMany(staff.map((s) => s.userId), 'admin.message', title, body.slice(0, 4000));
    const inbox = process.env.SUPPORT_INBOX_EMAIL;
    if (inbox) await this.email.send({ to: inbox, subject: title, text: body });
    await this.audit.log(user?.id ?? null, 'support.contact', 'Support', null, { topic: d.topic });
    return { ok: true, delivered: staff.length > 0 || !!inbox };
  }
}

@Module({ controllers: [SupportController] })
export class SupportModule {}
