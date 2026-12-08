/** Journey A — fundraising, plus payment integrity and money-movement controls. */
import { NestExpressApplication } from '@nestjs/platform-express';
import { sign } from '../../src/payments/providers/signature';
import { client, makeApp, makeUser, prisma, resetDb } from './harness';

let app: NestExpressApplication;
let organizer: Awaited<ReturnType<typeof makeUser>>;
let moderator: Awaited<ReturnType<typeof makeUser>>;
let finance: Awaited<ReturnType<typeof makeUser>>;
let campaign: { id: string; slug: string };

const donate = (body: object = {}) =>
  client(app).post('/donations', { campaignId: campaign.id, amount: 50, tipPercent: 10, donorName: 'Test Donor', donorEmail: 'donor@example.com', provider: 'sandbox', ...body });
const webhook = (payload: object, secret = process.env.SANDBOX_WEBHOOK_SECRET!) => {
  const body = JSON.stringify(payload);
  return client(app).raw().post('/api/v1/payments/webhooks/sandbox').set('Content-Type', 'application/json').set('x-sandbox-signature', sign(secret, body)).send(body);
};
const raised = async () => (await prisma.campaign.findUniqueOrThrow({ where: { id: campaign.id } })).raisedCents;

beforeAll(async () => {
  await resetDb();
  app = await makeApp();
  organizer = await makeUser(app, 'Olu Organizer');
  moderator = await makeUser(app, 'Mo Moderator', { staff: ['CAMPAIGN_MODERATOR'] });
  finance = await makeUser(app, 'Fin Manager', { staff: ['FINANCE_MANAGER'] });
});
afterAll(async () => { await app.close(); await prisma.$disconnect(); });

describe('Journey A: create → review → publish → donate → receipt → update → withdraw', () => {
  it('submits a campaign for review; it is not public until approved', async () => {
    const res = await organizer.api.post('/campaigns', {
      title: 'Repair the village footbridge', story: 'The footbridge washed away in the rains and children now walk an extra hour to school.',
      category: 'COMMUNITY', location: 'Test Village', goal: 1000, submit: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING_REVIEW');
    campaign = res.body;
    expect((await client(app).get(`/campaigns/${campaign.slug}`)).status).toBe(404);
    expect((await client(app).get('/campaigns')).body.items).toHaveLength(0);
  });

  it('cannot set its own status (no mass assignment)', async () => {
    const res = await organizer.api.patch(`/campaigns/${campaign.id}`, { status: 'ACTIVE' });
    expect(res.status).toBe(400);
  });

  it('only moderators can approve', async () => {
    expect((await organizer.api.post(`/campaigns/${campaign.id}/moderate`, { decision: 'APPROVE' })).status).toBe(403);
    const res = await moderator.api.post(`/campaigns/${campaign.id}/moderate`, { decision: 'APPROVE' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ACTIVE');
    expect((await client(app).get(`/campaigns/${campaign.slug}`)).status).toBe(200);
  });

  let paymentId: string;
  it('a donation stays pending until the provider confirms it', async () => {
    const res = await donate({ idempotencyKey: 'idem-key-0001' });
    expect(res.status).toBe(201);
    paymentId = res.body.paymentId;
    expect(res.body.status).toBe('REQUIRES_ACTION');
    expect(res.body.testMode).toBe(true);
    expect(res.body.checkoutUrl).toContain(`/checkout/sandbox/${res.body.paymentId}`);
    paymentId = res.body.paymentId;
    expect(await raised()).toBe(0);
    expect((await client(app).get(`/payments/${paymentId}`)).body.status).not.toBe('SUCCEEDED');
  });

  it('retrying with the same idempotency key returns the same payment', async () => {
    const res = await donate({ idempotencyKey: 'idem-key-0001' });
    expect(res.body.paymentId).toBe(paymentId);
    expect(await prisma.payment.count()).toBe(1);
  });

  it('rejects a webhook with a bad signature', async () => {
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const res = await webhook({ id: 'evt_forged', type: 'payment.succeeded', paymentId, amountCents: p.amountCents, currency: p.currency }, 'wrong-secret');
    expect(res.status).toBe(400);
    expect(await raised()).toBe(0);
  });

  it('rejects a confirmation whose amount does not match', async () => {
    const res = await webhook({ id: 'evt_mismatch', type: 'payment.succeeded', paymentId, amountCents: 1, currency: 'usd' });
    expect(res.body.mismatch).toBe(true);
    expect(await raised()).toBe(0);
  });

  it('confirms through the signed webhook path and issues a receipt', async () => {
    const res = await client(app).post(`/payments/sandbox/${paymentId}/complete`, { outcome: 'succeed' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('SUCCEEDED');
    expect(await raised()).toBe(5000);
    const receipt = await client(app).get(`/receipts/${paymentId}`);
    expect(receipt.status).toBe(200);
    expect(JSON.stringify(receipt.body)).toMatch(/GV-\d{4}-[0-9A-F]{8}/);
    const ledger = await prisma.transaction.findMany({ where: { campaignId: campaign.id } });
    expect(ledger.find((t) => t.type === 'DONATION')?.amountCents).toBe(5000);
    expect(ledger.find((t) => t.type === 'TIP')?.amountCents).toBe(500);
  });

  it('ignores a duplicate webhook delivery', async () => {
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const evt = { id: 'evt_dupe', type: 'payment.succeeded', paymentId, amountCents: p.amountCents, currency: p.currency };
    await webhook(evt);
    const again = await webhook(evt);
    expect(again.body.duplicate).toBe(true);
    expect(await raised()).toBe(5000);
  });

  it('a failed payment never counts', async () => {
    const res = await donate({ amount: 20 });
    await client(app).post(`/payments/sandbox/${res.body.paymentId}/complete`, { outcome: 'fail' });
    expect((await prisma.donation.findUniqueOrThrow({ where: { id: res.body.donationId } })).status).toBe('FAILED');
    expect(await raised()).toBe(5000);
  });

  it('public donation lists hide anonymous donors and never include emails', async () => {
    const res = await donate({ amount: 30, anonymous: true, donorName: 'Secret Person', donorEmail: 'secret@example.com' });
    await client(app).post(`/payments/sandbox/${res.body.paymentId}/complete`, { outcome: 'succeed' });
    const list = await client(app).get(`/campaigns/${campaign.id}/donations`);
    const text = JSON.stringify(list.body);
    expect(text).not.toContain('Secret Person');
    expect(text).not.toContain('@example.com');
    expect(text).toContain('Anonymous');
    expect((await client(app).get(`/campaigns/${campaign.id}/supporters`)).status).toBe(401);
  });

  it('organizer posts an update', async () => {
    const res = await organizer.api.post(`/campaigns/${campaign.id}/updates`, { title: 'Timber ordered', body: 'We have ordered the timber for the new bridge deck.' });
    expect(res.status).toBe(201);
    expect((await client(app).get(`/campaigns/${campaign.id}/updates`)).body).toHaveLength(1);
  });

  it('refunds are finance-only, bounded, and update totals and the ledger', async () => {
    const d = await prisma.donation.findFirstOrThrow({ where: { campaignId: campaign.id, amountCents: 5000 } });
    expect((await organizer.api.post(`/donations/${d.id}/refund`, { reason: 'Donor request' })).status).toBe(403);
    expect((await finance.api.post(`/donations/${d.id}/refund`, { amountCents: 999999, reason: 'Too much' })).status).toBe(400);
    const res = await finance.api.post(`/donations/${d.id}/refund`, { amountCents: 1000, reason: 'Donor request' });
    expect(res.status).toBe(200);
    expect(await raised()).toBe(5000 + 3000 - 1000);
    const after = await prisma.donation.findUniqueOrThrow({ where: { id: d.id } });
    expect(after).toMatchObject({ status: 'PARTIALLY_REFUNDED', refundedCents: 1000 });
  });

  it('concurrent refunds cannot exceed the donation', async () => {
    const d = await prisma.donation.findFirstOrThrow({ where: { campaignId: campaign.id, amountCents: 5000 } });
    const results = await Promise.all([1, 2, 3].map(() => finance.api.post(`/donations/${d.id}/refund`, { amountCents: 4000, reason: 'Race test' })));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await prisma.donation.findUniqueOrThrow({ where: { id: d.id } })).refundedCents).toBe(5000);
  });

  let withdrawalId: string;
  it('withdrawals: masked destination, balance limits, verification, no self-review, no double payout', async () => {
    const w = (body: object) => organizer.api.post(`/campaigns/${campaign.id}/withdrawals`, { destination: 'Bank ••4821', ...body });
    expect((await w({ amountCents: 1000, destination: '12345678901234' })).status).toBe(400);
    expect((await w({ amountCents: 10_000_000 })).status).toBe(400);
    const ok = await w({ amountCents: 1000 });
    expect(ok.status).toBe(201);
    withdrawalId = ok.body.id;

    expect((await finance.api.patch(`/withdrawals/${withdrawalId}`, { action: 'APPROVE' })).status).toBe(400); // campaign not verified
    expect((await organizer.api.patch(`/withdrawals/${withdrawalId}`, { action: 'APPROVE' })).status).toBe(403);
    expect((await moderator.api.patch(`/campaigns/${campaign.id}/verify`, { verified: true, note: 'Documents checked in test' })).status).toBe(200);
    expect((await finance.api.patch(`/withdrawals/${withdrawalId}`, { action: 'APPROVE' })).status).toBe(200);
    const paid = await Promise.all([1, 2].map(() => finance.api.patch(`/withdrawals/${withdrawalId}`, { action: 'MARK_PAID' })));
    expect(paid.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await prisma.transaction.count({ where: { withdrawalId } })).toBe(1);
  });

  it('concurrent withdrawal requests cannot overdraw', async () => {
    const fin = await finance.api.get(`/campaigns/${campaign.id}/finance`);
    const available = fin.body.balance?.availableCents ?? fin.body.availableCents;
    expect(typeof available).toBe('number');
    const reqs = await Promise.all([1, 2, 3].map(() => organizer.api.post(`/campaigns/${campaign.id}/withdrawals`, { amountCents: available, destination: 'Bank ••4821' })));
    expect(reqs.filter((r) => r.status === 201)).toHaveLength(1);
  });
});
