import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { EmailService } from '../platform/email.service';
import { AuthUser } from '../auth/decorators';
import { InvalidSignatureError, PaymentProvider, ProviderEvent } from './providers/provider';
import { SandboxProvider } from './providers/sandbox.provider';
import { StripeProvider } from './providers/stripe.provider';
import { sign } from './providers/signature';

const money = (c: number, cur: string) => `${(c / 100).toFixed(2)} ${cur.toUpperCase()}`;

@Injectable()
export class PaymentsService implements OnModuleInit {
  private log = new Logger(PaymentsService.name);
  private providers = new Map<string, PaymentProvider>();

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private audit: AuditService,
    private notify: NotificationsService,
    private email: EmailService,
  ) {}

  onModuleInit() {
    const enabled = this.config.get<string>('PAYMENT_PROVIDERS', 'sandbox').split(',').map((s) => s.trim()).filter(Boolean);
    const web = this.config.get<string>('PUBLIC_WEB_URL', 'http://localhost:3000');
    for (const key of enabled) {
      if (key === 'sandbox') this.providers.set(key, new SandboxProvider(this.sandboxSecret, web));
      else if (key === 'stripe') this.providers.set(key, new StripeProvider(this.config.get('STRIPE_SECRET_KEY', ''), this.config.get('STRIPE_WEBHOOK_SECRET', '')));
      else throw new Error(`Unknown payment provider "${key}"`);
    }
    if (!this.providers.size) this.log.warn('No payment providers enabled — donations are disabled');
  }

  private get sandboxSecret() {
    return this.config.get<string>('SANDBOX_WEBHOOK_SECRET', 'dev-sandbox-webhook-secret');
  }

  available() {
    return [...this.providers.values()].map((p) => ({ key: p.key, testMode: p.testMode }));
  }

  provider(key?: string) {
    const p = key ? this.providers.get(key) : this.providers.values().next().value;
    if (!p) throw new BadRequestException('Payment provider not available');
    return p;
  }

  /** Creates (or returns, for a repeated idempotency key) a checkout for a pending donation. */
  async startCheckout(donationId: string, idempotencyKey: string, providerKey?: string) {
    const existing = await this.prisma.payment.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (existing.donationId !== donationId) throw new BadRequestException('Idempotency key already used for another donation');
      return existing;
    }
    const d = await this.prisma.donation.findUniqueOrThrow({ where: { id: donationId }, include: { campaign: { select: { title: true, slug: true } } } });
    const provider = this.provider(providerKey);
    const amountCents = d.amountCents + d.tipCents;
    const payment = await this.prisma.payment.create({
      data: { donationId, provider: provider.key, idempotencyKey, amountCents, currency: d.currency, status: 'REQUIRES_ACTION' },
    });
    const web = this.config.get<string>('PUBLIC_WEB_URL', 'http://localhost:3000');
    try {
      const r = await provider.createCheckout({
        paymentId: payment.id, amountCents, currency: d.currency, email: d.donorEmail,
        description: `Donation to ${d.campaign.title}`,
        successUrl: `${web}/checkout/return?payment=${payment.id}`,
        cancelUrl: `${web}/campaigns/${d.campaign.slug}/donate?canceled=1`,
        idempotencyKey: `checkout_${payment.id}`,
      });
      return this.prisma.payment.update({ where: { id: payment.id }, data: { providerRef: r.providerRef, checkoutUrl: r.checkoutUrl } });
    } catch (e) {
      await this.prisma.$transaction([
        this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failureReason: (e as Error).message.slice(0, 300) } }),
        this.prisma.donation.update({ where: { id: donationId }, data: { status: 'FAILED' } }),
      ]);
      throw new BadRequestException('Could not start checkout with the payment provider');
    }
  }

  async status(paymentId: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { donation: { select: { id: true, status: true, amountCents: true, tipCents: true, currency: true, receiptNumber: true, campaign: { select: { title: true, slug: true } } } } },
    });
    if (!p) throw new NotFoundException();
    const provider = this.providers.get(p.provider);
    return {
      id: p.id, status: p.status, provider: p.provider, testMode: provider?.testMode ?? false,
      amountCents: p.amountCents, currency: p.currency, failureReason: p.failureReason, donation: p.donation,
    };
  }

  /** Entry point for provider webhooks. Signature-verified, de-duplicated, transactional. */
  async handleWebhook(providerKey: string, rawBody: Buffer | undefined, headers: Record<string, string | string[] | undefined>) {
    const provider = this.providers.get(providerKey);
    if (!provider) throw new NotFoundException('Unknown provider');
    if (!rawBody?.length) throw new BadRequestException('Empty body');
    let evt: ProviderEvent;
    try {
      evt = provider.parseWebhook(rawBody, headers);
    } catch (e) {
      await this.audit.log(null, 'payment.webhook_rejected', 'Payment', null, { provider: providerKey, reason: (e as Error).message });
      throw new BadRequestException(e instanceof InvalidSignatureError ? e.message : 'Invalid webhook');
    }
    return this.apply(provider, evt);
  }

  private async apply(provider: PaymentProvider, evt: ProviderEvent) {
    let after: (() => Promise<void>) | null = null;
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        await tx.webhookEvent.create({ data: { provider: provider.key, eventId: evt.id, type: evt.kind === 'ignored' ? evt.type : evt.kind } });
        if (evt.kind === 'ignored') return { ok: true, ignored: true };

        const payment = await tx.payment.findUnique({ where: { id: evt.paymentId }, include: { donation: { include: { campaign: true } } } });
        if (!payment || payment.provider !== provider.key) return { ok: true, unknownPayment: true };

        if (evt.kind === 'payment.failed') {
          if (payment.status === 'SUCCEEDED') return { ok: true, alreadySucceeded: true };
          await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failureReason: evt.reason } });
          await tx.donation.update({ where: { id: payment.donationId }, data: { status: 'FAILED' } });
          return { ok: true, status: 'FAILED' };
        }

        // payment.succeeded — amount and currency must match what we asked for.
        if (evt.amountCents !== payment.amountCents || evt.currency?.toLowerCase() !== payment.currency.toLowerCase()) {
          await tx.payment.update({ where: { id: payment.id }, data: { failureReason: `Amount mismatch: got ${evt.amountCents} ${evt.currency}` } });
          after = () => this.audit.log(null, 'payment.amount_mismatch', 'Payment', payment.id, { expected: payment.amountCents, got: evt.amountCents });
          return { ok: false, mismatch: true };
        }
        // Conditional transition makes the effect idempotent even if two different events arrive.
        const moved = await tx.payment.updateMany({
          where: { id: payment.id, status: { in: ['REQUIRES_ACTION', 'PROCESSING', 'FAILED'] } },
          data: { status: 'SUCCEEDED', providerRef: evt.providerRef ?? payment.providerRef, failureReason: null },
        });
        if (!moved.count) return { ok: true, alreadySucceeded: true };

        const d = payment.donation;
        const receiptNumber = `GV-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
        await tx.donation.update({
          where: { id: d.id },
          data: { status: 'SUCCEEDED', provider: provider.key, providerRef: evt.providerRef, receiptNumber, succeededAt: new Date() },
        });
        await tx.campaign.update({ where: { id: d.campaignId }, data: { raisedCents: { increment: d.amountCents }, supporterCount: { increment: 1 } } });
        const ledger: Prisma.TransactionCreateManyInput[] = [
          { type: 'DONATION', amountCents: d.amountCents, currency: d.currency, campaignId: d.campaignId, donationId: d.id },
        ];
        if (d.tipCents) ledger.push({ type: 'TIP', amountCents: d.tipCents, currency: d.currency, campaignId: d.campaignId, donationId: d.id });
        if (d.platformFeeCents) ledger.push({ type: 'PLATFORM_FEE', amountCents: -d.platformFeeCents, currency: d.currency, campaignId: d.campaignId, donationId: d.id });
        await tx.transaction.createMany({ data: ledger });

        after = async () => {
          const c = d.campaign;
          await this.notify.notify(c.organizerId, 'donation.received', `New donation to ${c.title}`,
            `${d.anonymous ? 'An anonymous supporter' : d.donorName} gave ${money(d.amountCents, d.currency)}.`, `/dashboard/fundraising`);
          if (d.userId) await this.notify.notify(d.userId, 'donation.receipt', `Receipt ${receiptNumber}`, `Thank you for supporting ${c.title}.`, `/receipts/${payment.id}`);
          await this.email.send({
            to: d.donorEmail, subject: `Your Givora receipt ${receiptNumber}`,
            text: `Thank you for your donation of ${money(d.amountCents, d.currency)} to "${c.title}".` +
              (d.tipCents ? ` Optional tip to Givora: ${money(d.tipCents, d.currency)}.` : '') +
              `\nReceipt: ${receiptNumber}${provider.testMode ? '\n(TEST MODE — no money was charged.)' : ''}` +
              `\nThis receipt confirms payment. It is not a tax receipt unless the recipient is a registered charity that issues one.`,
          });
        };
        return { ok: true, status: 'SUCCEEDED' };
      });
      if (after) await (after as () => Promise<void>)();
      return result;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return { ok: true, duplicate: true };
      throw e;
    }
  }

  /** Test mode only: emits a signed sandbox webhook for a payment, through the real webhook path. */
  async completeSandbox(paymentId: string, outcome: 'succeed' | 'fail') {
    const sandbox = this.providers.get('sandbox');
    if (!sandbox) throw new ForbiddenException('Sandbox payments are disabled');
    const p = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!p || p.provider !== 'sandbox') throw new NotFoundException();
    const body = JSON.stringify(outcome === 'succeed'
      ? { id: `evt_${randomBytes(8).toString('hex')}`, type: 'payment.succeeded', paymentId, providerRef: p.providerRef, amountCents: p.amountCents, currency: p.currency }
      : { id: `evt_${randomBytes(8).toString('hex')}`, type: 'payment.failed', paymentId, providerRef: p.providerRef, reason: 'Declined in sandbox' });
    return this.handleWebhook('sandbox', Buffer.from(body), { 'x-sandbox-signature': sign(this.sandboxSecret, body) });
  }

  async refund(user: AuthUser, donationId: string, amountCents: number | undefined, reason: string) {
    const d = await this.prisma.donation.findUnique({ where: { id: donationId }, include: { payment: true, campaign: true } });
    if (!d || !d.payment) throw new NotFoundException('Donation not found');
    if (!['SUCCEEDED', 'PARTIALLY_REFUNDED'].includes(d.status) || !['SUCCEEDED', 'PARTIALLY_REFUNDED'].includes(d.payment.status)) {
      throw new BadRequestException('Only successful donations can be refunded');
    }
    const remaining = d.amountCents - d.refundedCents;
    const amount = amountCents ?? remaining;
    if (amount < 1 || amount > remaining) throw new BadRequestException(`Refund must be between 1 and ${remaining} cents`);
    const provider = this.provider(d.payment.provider);
    // Reserve the amount atomically so two concurrent refunds cannot exceed the donation.
    const reserved = await this.prisma.donation.updateMany({ where: { id: d.id, refundedCents: d.refundedCents }, data: { refundedCents: { increment: amount } } });
    if (reserved.count !== 1) throw new ConflictException('Another refund for this donation is in progress — reload and try again');
    const refund = await this.prisma.refund.create({ data: { paymentId: d.payment.id, amountCents: amount, reason, requestedById: user.id } });
    let r: Awaited<ReturnType<typeof provider.refund>>;
    try {
      r = await provider.refund(d.payment.providerRef ?? '', amount, `refund_${refund.id}`);
    } catch (e) {
      r = { status: 'FAILED', error: (e as Error).message };
    }
    if (r.status !== 'SUCCEEDED') {
      await this.prisma.refund.update({ where: { id: refund.id }, data: { status: r.status, providerRef: r.providerRef } });
      // A failed refund releases the reservation; a pending one keeps it until the provider confirms.
      if (r.status === 'FAILED') await this.prisma.donation.update({ where: { id: d.id }, data: { refundedCents: { decrement: amount } } });
      await this.audit.log(user.id, 'donation.refund_' + r.status.toLowerCase(), 'Donation', d.id, { amount, error: r.error ?? null });
      if (r.status === 'FAILED') throw new BadRequestException(r.error ?? 'Refund failed at the provider');
      return { refundId: refund.id, status: r.status };
    }
    const full = amount === remaining;
    await this.prisma.$transaction([
      this.prisma.refund.update({ where: { id: refund.id }, data: { status: 'SUCCEEDED', providerRef: r.providerRef } }),
      this.prisma.donation.update({ where: { id: d.id }, data: { status: full ? 'REFUNDED' : 'PARTIALLY_REFUNDED' } }),
      this.prisma.payment.update({ where: { id: d.payment.id }, data: { status: full ? 'REFUNDED' : 'PARTIALLY_REFUNDED' } }),
      this.prisma.campaign.update({ where: { id: d.campaignId }, data: { raisedCents: { decrement: amount }, ...(full ? { supporterCount: { decrement: 1 } } : {}) } }),
      this.prisma.transaction.create({ data: { type: 'REFUND', amountCents: -amount, currency: d.currency, campaignId: d.campaignId, donationId: d.id, refundId: refund.id } }),
    ]);
    await this.audit.log(user.id, 'donation.refund', 'Donation', d.id, { amount, reason });
    await this.email.send({ to: d.donorEmail, subject: 'Your Givora donation was refunded', text: `${money(amount, d.currency)} was refunded for your donation to "${d.campaign.title}".` });
    return { refundId: refund.id, status: 'SUCCEEDED' };
  }
}
