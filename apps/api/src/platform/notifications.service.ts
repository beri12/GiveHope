import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';

export type NotificationType =
  | 'donation.received' | 'donation.receipt' | 'campaign.update' | 'campaign.approved' | 'campaign.rejected'
  | 'innovation.feedback' | 'innovation.support' | 'collaboration.request' | 'partnership.proposal'
  | 'partnership.status' | 'opportunity.deadline' | 'project.milestone' | 'project.status' | 'project.interest'
  | 'facilitation.request' | 'proposal.received' | 'proposal.status' | 'verification.decision'
  | 'moderation.decision' | 'withdrawal.status' | 'message.new' | 'admin.message';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService, private email: EmailService) {}

  async notify(userId: string, type: NotificationType, title: string, body?: string, link?: string, opts: { email?: boolean } = {}) {
    const n = await this.prisma.notification.create({ data: { userId, type, title, body, link } });
    if (opts.email) {
      const u = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
      if (u && (await this.email.send({ to: u.email, subject: title, text: [body, link].filter(Boolean).join('\n\n') }))) {
        await this.prisma.notification.update({ where: { id: n.id }, data: { emailedAt: new Date() } });
      }
    }
    return n;
  }

  async notifyMany(userIds: string[], type: NotificationType, title: string, body?: string, link?: string) {
    const ids = [...new Set(userIds)];
    if (!ids.length) return;
    await this.prisma.notification.createMany({ data: ids.map((userId) => ({ userId, type, title, body, link })) });
  }
}
