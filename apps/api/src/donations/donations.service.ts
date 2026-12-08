import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/decorators';
import { CreateDonationDto } from './dto/donation.dto';
import { PaymentsService } from './payments.service';

@Injectable()
export class DonationsService {
  constructor(private prisma: PrismaService, private payments: PaymentsService) {}

  async create(dto: CreateDonationDto, user?: AuthUser) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: dto.campaignId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status !== 'ACTIVE') throw new BadRequestException('Campaign is not accepting donations');

    const amountCents = dto.amount * 100;
    const tipCents = Math.round((amountCents * (dto.tipPercent ?? 0)) / 100);

    const pending = await this.prisma.donation.create({
      data: {
        campaignId: campaign.id, userId: user?.id, amountCents, tipCents,
        donorName: dto.anonymous ? 'Anonymous' : dto.donorName, donorEmail: dto.donorEmail,
        anonymous: !!dto.anonymous, message: dto.message, status: 'PENDING',
      },
    });

    const result = await this.payments.charge({
      amountCents: amountCents + tipCents, currency: 'usd', method: dto.method ?? 'card', token: dto.paymentToken, email: dto.donorEmail,
    });

    if (!result.ok) {
      await this.prisma.donation.update({ where: { id: pending.id }, data: { status: 'FAILED', provider: result.provider } });
      throw new HttpException(result.error ?? 'Payment failed', HttpStatus.PAYMENT_REQUIRED);
    }

    const [donation] = await this.prisma.$transaction([
      this.prisma.donation.update({
        where: { id: pending.id },
        data: { status: 'SUCCEEDED', provider: result.provider, providerRef: result.reference },
      }),
      this.prisma.campaign.update({
        where: { id: campaign.id },
        data: { raisedCents: { increment: amountCents }, supporterCount: { increment: 1 } },
      }),
    ]);
    return donation;
  }

  async forCampaign(campaignId: string, take = 20) {
    const rows = await this.prisma.donation.findMany({
      where: { campaignId, status: 'SUCCEEDED' },
      orderBy: { createdAt: 'desc' },
      take,
      select: { id: true, amountCents: true, donorName: true, anonymous: true, message: true, createdAt: true },
    });
    return rows.map((d) => ({ ...d, donorName: d.anonymous ? 'Anonymous' : d.donorName }));
  }

  async daily(campaignId: string, days = 14) {
    const since = new Date(Date.now() - days * 864e5);
    const rows = await this.prisma.donation.findMany({
      where: { campaignId, status: 'SUCCEEDED', createdAt: { gte: since } },
      select: { amountCents: true, createdAt: true },
    });
    const buckets = Array.from({ length: days }, (_, i) => ({
      date: new Date(Date.now() - (days - 1 - i) * 864e5).toISOString().slice(0, 10),
      amountCents: 0,
    }));
    for (const r of rows) {
      const b = buckets.find((x) => x.date === r.createdAt.toISOString().slice(0, 10));
      if (b) b.amountCents += r.amountCents;
    }
    return buckets;
  }

  async mine(userId: string) {
    return this.prisma.donation.findMany({
      where: { userId, status: 'SUCCEEDED' },
      orderBy: { createdAt: 'desc' },
      include: { campaign: { select: { title: true, slug: true } } },
    });
  }
}
