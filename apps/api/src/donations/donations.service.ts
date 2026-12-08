import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser, can } from '../auth/decorators';
import { assertCanManage, canManage } from '../common/access';
import { bpsOf } from '../common/util';
import { PaymentsService } from '../payments/payments.service';
import { SettingsService } from '../platform/settings.service';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { CreateDonationDto, ReviewWithdrawalDto, WithdrawalDto } from './dto/donation.dto';

/** Looks like a full account/card number: 8+ consecutive digits. */
const LOOKS_LIKE_ACCOUNT = /\d[\d\s-]{7,}\d/;

/** Receipts are reachable by payment id alone, so the email is masked: "jo***@example.com". */
const maskEmail = (e: string) => { const [u, dom] = e.split('@'); return `${u.slice(0, 2)}***@${dom ?? ''}`; };

@Injectable()
export class DonationsService {
  constructor(
    private prisma: PrismaService,
    private payments: PaymentsService,
    private settings: SettingsService,
    private audit: AuditService,
    private notify: NotificationsService,
  ) {}

  /**
   * Creates a PENDING donation and a provider checkout. The donation only becomes SUCCEEDED
   * when the provider's signed webhook confirms payment (see PaymentsService.handleWebhook).
   */
  async create(dto: CreateDonationDto, user?: AuthUser) {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: dto.campaignId } });
    if (!campaign || campaign.deletedAt) throw new NotFoundException('Campaign not found');
    if (campaign.status !== 'ACTIVE') throw new BadRequestException('Campaign is not accepting donations');
    if (campaign.endsAt && campaign.endsAt < new Date()) throw new BadRequestException('This campaign has ended');

    const payCfg = await this.settings.get<{ allowTips: boolean }>('payments');
    const amountCents = dto.amount * 100;
    const tipCents = payCfg?.allowTips === false ? 0 : Math.floor((amountCents * (dto.tipPercent ?? 0)) / 100);
    const feeBps = await this.settings.feeBps(campaign.region, campaign.category);
    const idempotencyKey = dto.idempotencyKey ?? `don_${randomBytes(12).toString('hex')}`;

    const prior = await this.prisma.payment.findUnique({ where: { idempotencyKey }, include: { donation: true } });
    if (prior) return this.checkoutResponse(prior.donationId, prior.id);

    const donation = await this.prisma.donation.create({
      data: {
        campaignId: campaign.id, userId: user?.id, amountCents, tipCents, platformFeeCents: bpsOf(amountCents, feeBps),
        currency: campaign.currency, donorName: dto.donorName.trim(), donorEmail: dto.donorEmail.toLowerCase(),
        anonymous: !!dto.anonymous, message: dto.message?.trim() || null, status: 'PENDING',
      },
    });
    const payment = await this.payments.startCheckout(donation.id, idempotencyKey, dto.provider);
    return this.checkoutResponse(donation.id, payment.id);
  }

  private async checkoutResponse(donationId: string, paymentId: string) {
    const p = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const provider = this.payments.available().find((x) => x.key === p.provider);
    return { id: donationId, donationId, paymentId, provider: p.provider, testMode: provider?.testMode ?? false, checkoutUrl: p.checkoutUrl, status: p.status };
  }

  async forCampaign(campaignId: string, take = 20) {
    const rows = await this.prisma.donation.findMany({
      where: { campaignId, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] } },
      orderBy: { createdAt: 'desc' },
      take,
      select: { id: true, amountCents: true, donorName: true, anonymous: true, message: true, createdAt: true },
    });
    return rows.map(({ anonymous, ...d }) => ({ ...d, donorName: anonymous ? 'Anonymous' : d.donorName }));
  }

  async daily(campaignId: string, days = 14) {
    const since = new Date(Date.now() - days * 864e5);
    const rows = await this.prisma.donation.findMany({
      where: { campaignId, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED'] }, createdAt: { gte: since } },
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
      where: { userId, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, amountCents: true, tipCents: true, refundedCents: true, currency: true, status: true, receiptNumber: true, createdAt: true,
        payment: { select: { id: true } }, campaign: { select: { title: true, slug: true } },
      },
    });
  }

  /** Donor management for the campaign team: names/emails of non-anonymous donors only. */
  async supporters(user: AuthUser, campaignId: string) {
    const c = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!c) throw new NotFoundException();
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'finance.manage');
    const rows = await this.prisma.donation.findMany({
      where: { campaignId, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] } }, orderBy: { createdAt: 'desc' }, take: 500,
    });
    return rows.map((d) => ({
      id: d.id, amountCents: d.amountCents, refundedCents: d.refundedCents, currency: d.currency, status: d.status, createdAt: d.createdAt, message: d.message,
      donorName: d.anonymous ? 'Anonymous' : d.donorName,
      donorEmail: d.anonymous ? null : d.donorEmail,
    }));
  }

  /** Receipt visible to: the signed-in donor, anyone holding the (unguessable) payment id, or finance staff. */
  async receipt(paymentId: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { donation: { include: { campaign: { select: { title: true, slug: true, organizer: { select: { name: true } }, organization: { select: { name: true } } } } } } },
    });
    if (!p || !['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(p.status)) throw new NotFoundException('Receipt not available');
    const d = p.donation;
    return {
      receiptNumber: d.receiptNumber, date: d.succeededAt ?? d.createdAt, donorName: d.donorName, donorEmail: maskEmail(d.donorEmail),
      amountCents: d.amountCents, tipCents: d.tipCents, refundedCents: d.refundedCents, currency: d.currency, status: d.status,
      provider: p.provider, testMode: this.payments.available().find((x) => x.key === p.provider)?.testMode ?? false,
      campaign: { title: d.campaign.title, slug: d.campaign.slug, recipient: d.campaign.organization?.name ?? d.campaign.organizer.name },
    };
  }

  // ── Balances & withdrawals ──

  async balance(campaignId: string, db: Pick<PrismaService, 'transaction' | 'withdrawal'> = this.prisma) {
    const [ledger, pending] = await Promise.all([
      db.transaction.groupBy({ by: ['type'], where: { campaignId, type: { in: ['DONATION', 'PLATFORM_FEE', 'REFUND', 'WITHDRAWAL'] } }, _sum: { amountCents: true } }),
      db.withdrawal.aggregate({ where: { campaignId, status: { in: ['REQUESTED', 'APPROVED'] } }, _sum: { amountCents: true } }),
    ]);
    const by = Object.fromEntries(ledger.map((l) => [l.type, l._sum.amountCents ?? 0])) as Record<string, number>;
    const ledgerBalance = (by.DONATION ?? 0) + (by.PLATFORM_FEE ?? 0) + (by.REFUND ?? 0) + (by.WITHDRAWAL ?? 0);
    const pendingCents = pending._sum.amountCents ?? 0;
    return {
      donationsCents: by.DONATION ?? 0, feesCents: -(by.PLATFORM_FEE ?? 0), refundsCents: -(by.REFUND ?? 0), withdrawnCents: -(by.WITHDRAWAL ?? 0),
      ledgerBalanceCents: ledgerBalance, pendingWithdrawalsCents: pendingCents, availableCents: Math.max(0, ledgerBalance - pendingCents),
    };
  }

  async campaignFinance(user: AuthUser, campaignId: string) {
    const c = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!c) throw new NotFoundException();
    await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'finance.manage');
    const [balance, withdrawals] = await Promise.all([
      this.balance(campaignId),
      this.prisma.withdrawal.findMany({ where: { campaignId }, orderBy: { createdAt: 'desc' } }),
    ]);
    return { currency: c.currency, verificationStatus: c.verificationStatus, balance, withdrawals };
  }

  async requestWithdrawal(user: AuthUser, campaignId: string, dto: WithdrawalDto) {
    const c = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!c) throw new NotFoundException();
    if (c.organizerId !== user.id) {
      const m = c.organizationId && (await this.prisma.organizationMember.findUnique({ where: { organizationId_userId: { organizationId: c.organizationId, userId: user.id } } }));
      if (!m || !['OWNER', 'ADMIN', 'FINANCE'].includes(m.role)) throw new ForbiddenException('Only the organizer or organization finance staff can request withdrawals');
    }
    if (LOOKS_LIKE_ACCOUNT.test(dto.destination)) throw new BadRequestException('Enter a masked label (e.g. "Bank ••4821"), not a full account number');
    // Serialise withdrawal requests per campaign so concurrent requests cannot overdraw the balance.
    const w = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${campaignId}))`;
      const { availableCents } = await this.balance(campaignId, tx as never);
      if (dto.amountCents > availableCents) throw new BadRequestException(`Amount exceeds the available balance (${availableCents} cents)`);
      return tx.withdrawal.create({ data: { campaignId, requestedById: user.id, amountCents: dto.amountCents, currency: c.currency, destination: dto.destination } });
    });
    await this.audit.log(user.id, 'withdrawal.request', 'Withdrawal', w.id, { amountCents: dto.amountCents });
    return w;
  }

  listWithdrawals(status?: string) {
    return this.prisma.withdrawal.findMany({
      where: status ? { status: status as never } : {},
      orderBy: { createdAt: 'desc' },
      include: { campaign: { select: { title: true, slug: true, verificationStatus: true } } },
      take: 200,
    });
  }

  async reviewWithdrawal(user: AuthUser, id: string, dto: ReviewWithdrawalDto) {
    if (!can(user, 'finance.manage')) throw new ForbiddenException();
    const w = await this.prisma.withdrawal.findUnique({ where: { id }, include: { campaign: true } });
    if (!w) throw new NotFoundException();
    if (w.requestedById === user.id) throw new ForbiddenException('You cannot review your own withdrawal');
    if (dto.action === 'APPROVE') {
      if (w.status !== 'REQUESTED') throw new BadRequestException('Only requested withdrawals can be approved');
      if (w.campaign.verificationStatus !== 'VERIFIED') throw new BadRequestException('The campaign must be verified before funds can be released');
    }
    if (dto.action === 'REJECT' && !['REQUESTED', 'APPROVED'].includes(w.status)) throw new BadRequestException('Cannot reject at this stage');
    if (dto.action === 'MARK_PAID' && w.status !== 'APPROVED') throw new BadRequestException('Only approved withdrawals can be marked paid');

    const status = ({ APPROVE: 'APPROVED', REJECT: 'REJECTED', MARK_PAID: 'PAID' } as const)[dto.action];
    // Conditional on the status we checked, so a double-submit cannot write the ledger twice.
    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.withdrawal.updateMany({ where: { id, status: w.status }, data: { status, reviewerId: user.id, reviewNote: dto.note ?? null } });
      if (res.count !== 1) throw new ConflictException('This withdrawal was changed by someone else — reload and try again');
      if (status === 'PAID') {
        await tx.transaction.create({ data: { type: 'WITHDRAWAL', amountCents: -w.amountCents, currency: w.currency, campaignId: w.campaignId, withdrawalId: w.id } });
      }
      return tx.withdrawal.findUniqueOrThrow({ where: { id } });
    });
    await this.audit.log(user.id, `withdrawal.${dto.action.toLowerCase()}`, 'Withdrawal', id, { note: dto.note ?? null });
    await this.notify.notify(w.requestedById, 'withdrawal.status', `Withdrawal ${status.toLowerCase()}`, dto.note, '/dashboard/fundraising', { email: true });
    return updated;
  }

  /** Whether a viewer may see the finance panel (used by the UI). */
  async canViewFinance(user: AuthUser | undefined, campaignId: string) {
    const c = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    return !!c && canManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId }, 'finance.manage');
  }
}
