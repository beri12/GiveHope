export type CheckoutInput = {
  paymentId: string;
  amountCents: number;
  currency: string;
  description: string;
  email: string;
  successUrl: string;
  cancelUrl: string;
  idempotencyKey: string;
};
export type CheckoutResult = { providerRef: string; checkoutUrl: string };

export type ProviderEvent =
  | { id: string; kind: 'payment.succeeded'; paymentId: string; providerRef: string; amountCents: number; currency: string }
  | { id: string; kind: 'payment.failed'; paymentId: string; providerRef?: string; reason: string }
  | { id: string; kind: 'ignored'; type: string };

export type RefundResult = { status: 'SUCCEEDED' | 'PENDING' | 'FAILED'; providerRef?: string; error?: string };

export interface PaymentProvider {
  readonly key: string;
  /** True when no real money moves. Shown on every checkout screen. */
  readonly testMode: boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** Verifies the signature and normalises the event. Must throw on an invalid signature. */
  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): ProviderEvent;
  refund(providerRef: string, amountCents: number, idempotencyKey: string): Promise<RefundResult>;
}

export class InvalidSignatureError extends Error {}
