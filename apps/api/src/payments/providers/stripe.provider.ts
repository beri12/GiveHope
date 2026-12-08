import { PaymentProvider, CheckoutInput, ProviderEvent, RefundResult } from './provider';
import { verify } from './signature';

/**
 * Stripe Checkout via the REST API (no SDK).
 * STATUS: implemented against Stripe's documented API, signature verification is unit-tested,
 * but it has NOT been exercised against a live Stripe account from this codebase.
 * Test with Stripe test keys + `stripe listen --forward-to <api>/api/payments/webhooks/stripe` before go-live.
 */
export class StripeProvider implements PaymentProvider {
  readonly key = 'stripe';
  readonly testMode: boolean;

  constructor(private secretKey: string, private webhookSecret: string) {
    if (!secretKey || !webhookSecret) throw new Error('STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are required');
    this.testMode = secretKey.startsWith('sk_test_');
  }

  private async call(path: string, form: Record<string, string>, idempotencyKey: string) {
    const res = await fetch(`https://api.stripe.com/v1/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': idempotencyKey,
      },
      body: new URLSearchParams(form).toString(),
    });
    const json = (await res.json()) as Record<string, any>;
    if (!res.ok) throw new Error(json?.error?.message ?? `Stripe error ${res.status}`);
    return json;
  }

  async createCheckout(i: CheckoutInput) {
    const s = await this.call('checkout/sessions', {
      mode: 'payment',
      success_url: i.successUrl,
      cancel_url: i.cancelUrl,
      customer_email: i.email,
      client_reference_id: i.paymentId,
      'metadata[paymentId]': i.paymentId,
      'payment_intent_data[metadata][paymentId]': i.paymentId,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': i.currency,
      'line_items[0][price_data][unit_amount]': String(i.amountCents),
      'line_items[0][price_data][product_data][name]': i.description.slice(0, 250),
    }, i.idempotencyKey);
    return { providerRef: s.id as string, checkoutUrl: s.url as string };
  }

  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): ProviderEvent {
    verify(this.webhookSecret, headers['stripe-signature'] as string | undefined, rawBody);
    const e = JSON.parse(rawBody.toString('utf8'));
    const o = e.data?.object ?? {};
    const paymentId = o.metadata?.paymentId ?? o.client_reference_id;
    if ((e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') && o.payment_status === 'paid') {
      return { id: e.id, kind: 'payment.succeeded', paymentId, providerRef: o.payment_intent, amountCents: o.amount_total, currency: o.currency };
    }
    if (e.type === 'checkout.session.async_payment_failed' || e.type === 'checkout.session.expired') {
      return { id: e.id, kind: 'payment.failed', paymentId, providerRef: o.payment_intent ?? undefined, reason: e.type };
    }
    return { id: e.id, kind: 'ignored', type: e.type };
  }

  async refund(paymentIntent: string, amountCents: number, idempotencyKey: string): Promise<RefundResult> {
    try {
      const r = await this.call('refunds', { payment_intent: paymentIntent, amount: String(amountCents) }, idempotencyKey);
      return { status: r.status === 'succeeded' ? 'SUCCEEDED' : r.status === 'failed' ? 'FAILED' : 'PENDING', providerRef: r.id };
    } catch (e) {
      return { status: 'FAILED', error: (e as Error).message };
    }
  }
}
