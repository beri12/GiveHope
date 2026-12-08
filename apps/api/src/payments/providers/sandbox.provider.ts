import { PaymentProvider, CheckoutInput, ProviderEvent, RefundResult } from './provider';
import { verify } from './signature';

/**
 * Development-only provider. No money moves. Checkout redirects to the web app's
 * /checkout/sandbox page, which asks the API to emit a *signed* webhook — so the
 * confirmation path is the same code that handles real provider webhooks.
 * Refuses to construct when NODE_ENV=production.
 */
export class SandboxProvider implements PaymentProvider {
  readonly key = 'sandbox';
  readonly testMode = true;

  constructor(private secret: string, private webUrl: string) {
    if (process.env.NODE_ENV === 'production') throw new Error('The sandbox payment provider cannot be used in production');
  }

  async createCheckout(input: CheckoutInput) {
    return { providerRef: `sbx_${input.paymentId}`, checkoutUrl: `${this.webUrl}/checkout/sandbox/${input.paymentId}` };
  }

  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): ProviderEvent {
    verify(this.secret, headers['x-sandbox-signature'] as string | undefined, rawBody);
    const e = JSON.parse(rawBody.toString('utf8'));
    if (e.type === 'payment.succeeded') {
      return { id: e.id, kind: 'payment.succeeded', paymentId: e.paymentId, providerRef: e.providerRef, amountCents: e.amountCents, currency: e.currency };
    }
    if (e.type === 'payment.failed') return { id: e.id, kind: 'payment.failed', paymentId: e.paymentId, providerRef: e.providerRef, reason: e.reason ?? 'Declined' };
    return { id: e.id, kind: 'ignored', type: String(e.type) };
  }

  async refund(providerRef: string): Promise<RefundResult> {
    return { status: 'SUCCEEDED', providerRef: `sbx_re_${providerRef}_${Date.now().toString(36)}` };
  }
}
