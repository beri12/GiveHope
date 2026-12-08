import { Injectable, Logger } from '@nestjs/common';

export type ChargeInput = { amountCents: number; currency: string; method: string; token?: string; email: string };
export type ChargeResult = { ok: boolean; provider: string; reference: string; error?: string };

/**
 * Provider-agnostic payment gateway.
 * This stub approves every charge so the full flow works locally.
 * Swap `charge()` for Stripe PaymentIntents / PayPal Orders and confirm via webhook in production.
 */
@Injectable()
export class PaymentsService {
  private log = new Logger(PaymentsService.name);

  async charge(input: ChargeInput): Promise<ChargeResult> {
    this.log.log(`Stub charge ${input.amountCents} ${input.currency} via ${input.method} for ${input.email}`);
    return { ok: true, provider: 'stub', reference: `stub_${Date.now().toString(36)}` };
  }
}
