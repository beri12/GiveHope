# Payments

> Givora never stores card details. Card entry happens on the provider’s hosted page; the API stores only the provider’s reference IDs.

## Providers

`apps/api/src/payments/providers/`:

| Provider | Status | Notes |
|---|---|---|
| `sandbox` | Working, tested (e2e + browser) | Development only. Refuses to load when `NODE_ENV=production`. Checkout opens `/checkout/sandbox/[paymentId]`, labelled “Test mode — no money moves”. “Simulate successful payment” calls `POST /api/payments/sandbox/:id/complete`, which **builds and signs a webhook** and feeds it through the same handler a real provider uses. |
| `stripe` | Implemented, **not tested against Stripe** | Uses Stripe’s REST API directly (no SDK): Checkout Sessions, refunds with idempotency keys, `stripe-signature` webhook verification (`t=…,v1=…` HMAC-SHA256, 5-minute tolerance — the verifier is unit-tested). Handles `checkout.session.completed` / `async_payment_succeeded` (when `payment_status = paid`) and `async_payment_failed` / `expired`. |

Enable with `PAYMENT_PROVIDERS=sandbox` or `PAYMENT_PROVIDERS=stripe` (comma-separated for both).

### Trying Stripe in test mode (not yet done)

1. Set `PAYMENT_PROVIDERS=stripe`, `STRIPE_SECRET_KEY=sk_test_…`.
2. `stripe listen --forward-to http://localhost:4000/api/payments/webhooks/stripe` and put the printed `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
3. Donate with a Stripe test card; confirm the donation becomes `SUCCEEDED` only after the webhook arrives, then test a refund from Admin → Finance.

Until this has been done, do not describe Stripe payments as working.

## Donation flow

1. `POST /api/donations` with `{ campaignId, amountCents, tipCents, currency, provider, anonymous, message, idempotencyKey }`. The campaign must be `ACTIVE`. Creates `Donation (PENDING)` and `Payment (REQUIRES_ACTION)`; the platform fee is computed now in basis points from settings (`fees.defaultBps` or an override for `country:category`, `country:*`, `*:category`). Re-sending the same idempotency key returns the same payment.
2. The browser is sent to the provider’s checkout URL.
3. The provider calls `POST /api/payments/webhooks/:provider`. The handler:
   * verifies the signature against the raw body (bad signature → 400);
   * de-duplicates by provider event id (`WebhookEvent` unique) — a repeated delivery is acknowledged and ignored;
   * checks amount and currency against the stored payment (mismatch → payment not confirmed);
   * in one database transaction: `Payment → SUCCEEDED`, `Donation → SUCCEEDED`, campaign `raisedCents`/`donorCount` incremented, ledger rows written (`DONATION`, `TIP`, `PLATFORM_FEE` negative), receipt available.
4. The return page (`/checkout/return`) **polls the payment status**; it never assumes success from the redirect.

A failed or expired payment never changes totals.

## Ledger

`Transaction` rows, integer cents, signed:

| Type | Sign | Written when |
|---|---|---|
| `DONATION` | + | Webhook confirms |
| `TIP` | + | Webhook confirms (platform revenue, not campaign balance) |
| `PLATFORM_FEE` | − | Webhook confirms |
| `REFUND` | − | Refund succeeds |
| `WITHDRAWAL` | − | Withdrawal marked paid |

Campaign balance = DONATION + PLATFORM_FEE + REFUND + WITHDRAWAL. Available = balance − requested/approved withdrawals.

## Refunds

Finance staff only (`finance.manage`), from Admin → Finance or `POST /api/donations/:id/refund { amountCents?, reason }`.

* Maximum is `amountCents − refundedCents` of the donation. **Tips are not refundable through the product**; handle a tip refund manually in the provider dashboard.
* The amount is reserved with a conditional update so concurrent refunds cannot exceed the donation (tested). A failed provider refund releases the reservation.
* Success updates donation/payment status (`PARTIALLY_REFUNDED` / `REFUNDED`), campaign totals and the ledger.

## Withdrawals

* Requested by the organizer, or by an organization’s `OWNER`/`ADMIN`/`FINANCE` member for an org fundraiser: **Dashboard → Fundraising → Finance**. Requests are serialised per campaign so concurrent requests cannot overdraw (tested). The campaign must be verified before a withdrawal can be approved.
* The destination is a masked label (e.g. “Bank ••4821”); anything that looks like a full account number is rejected.
* Reviewed by `finance.manage` staff in Admin → Finance: `APPROVE` → `MARK_PAID` (writes the ledger row once; double submits are rejected) or `REJECT`. Staff cannot review their own request.
* Paying out is a **manual** step outside the platform (bank transfer etc.); “Mark paid” records it. There is no automated payout integration.

## Fees and plans

* Admin → Settings → Fees: default basis points (0–2000) and a required public disclosure, shown on donation pages. Overrides by country/category are supported by the API.
* Subscription plans, subscriptions and invoices can be recorded by staff (Admin → Settings / API). **There is no online billing**: nothing charges a card for a plan.

## What is deliberately not here

* No storage of card numbers or bank details beyond a masked withdrawal destination.
* No investment, equity, lending or profit-sharing transactions. Opportunities of type `INVESTMENT` are informational listings.
* No claim of compliance with fundraising, payments or tax-receipt law; that needs a legal review per country before launch.
