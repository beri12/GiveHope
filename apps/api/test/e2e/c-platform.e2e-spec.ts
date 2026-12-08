/** Platform services: support contact, verification queue context, provider listings, follows. */
import { NestExpressApplication } from '@nestjs/platform-express';
import { client, makeApp, makeUser, prisma, resetDb } from './harness';

type U = Awaited<ReturnType<typeof makeUser>>;
let app: NestExpressApplication;
let member: U, support: U, verifier: U, provider: U;

const ok = (res: { status: number; body: unknown }, code = [200, 201]) => {
  if (!code.includes(res.status)) throw new Error(`HTTP ${res.status}: ${JSON.stringify(res.body)}`);
  return res.body as any;
};

beforeAll(async () => {
  await resetDb();
  app = await makeApp();
  member = await makeUser(app, 'Mia Member', { accountTypes: ['NGO'] });
  support = await makeUser(app, 'Sam Support', { staff: ['SUPPORT_AGENT'] });
  verifier = await makeUser(app, 'Vera Verifier', { staff: ['ORGANIZATION_VERIFIER'] });
  provider = await makeUser(app, 'Pia Provider', { accountTypes: ['SERVICE_PROVIDER'] });
});
afterAll(async () => { await app.close(); await prisma.$disconnect(); });

describe('Support contact form', () => {
  it('delivers to support staff; anonymous senders must give an email', async () => {
    expect((await client(app).post('/support/contact', { topic: 'general', name: 'Visitor', message: 'Hello, I have a question about fees.' })).status).toBe(400);
    expect((await client(app).post('/support/contact', { topic: 'nonsense', name: 'Visitor', email: 'v@example.com', message: 'Hello, I have a question.' })).status).toBe(400);
    const r = ok(await client(app).post('/support/contact', { topic: 'donation', name: 'Visitor', email: 'v@example.com', message: 'Where can I find my receipt?' }));
    expect(r.delivered).toBe(true);
    ok(await member.api.post('/support/contact', { topic: 'account', name: 'Mia', message: 'Please help me change my email address.' }));
    const notes = ok(await support.api.get('/notifications')) as any[];
    expect(notes.length).toBe(2);
    expect(notes.some((n) => n.body.includes('v@example.com'))).toBe(true);
    expect((ok(await member.api.get('/notifications')) as any[]).length).toBe(0);
  });
});

describe('Verification queue context', () => {
  it('shows reviewers the subject name and requester, and requesters their own subjects', async () => {
    const org = ok(await member.api.post('/organizations', { name: 'Riverbank Learning Trust', type: 'NGO', country: 'Kenya' }));
    ok(await member.api.post('/verifications', { subjectType: 'ORGANIZATION', subjectId: org.id, evidence: { registrationNumber: 'TEST-123' } }));
    const queue = ok(await verifier.api.get('/verifications/queue')) as any[];
    expect(queue).toHaveLength(1);
    expect(queue[0].subject).toEqual({ name: 'Riverbank Learning Trust', href: `/organizations/${org.slug}` });
    expect(queue[0].requester.email).toBe(member.email);
    expect(queue[0].evidence.registrationNumber).toBe('TEST-123');
    const mine = ok(await member.api.get('/verifications/mine')) as any[];
    expect(mine[0].subject.name).toBe('Riverbank Learning Trust');
    expect(mine[0].evidence).toBeUndefined();
    expect((await member.api.get('/verifications/queue')).status).toBe(403);
  });
});

describe('Provider listings', () => {
  it('can be hidden with a partial update, only by their owner', async () => {
    ok(await provider.api.post('/providers', { displayName: 'Pia Solar', headline: 'Solar installs for clinics', categories: ['ENGINEERING'], country: 'Kenya', description: 'Design and installation of small solar systems for rural clinics.' }));
    const l = ok(await provider.api.post('/providers/me/listings', { title: 'Site survey', description: 'One-day site survey and load assessment.', category: 'ENGINEERING', priceFrom: '250.00' }));
    expect(ok(await provider.api.patch(`/providers/me/listings/${l.id}`, { active: false })).active).toBe(false);
    expect((await provider.api.patch(`/providers/me/listings/${l.id}`, { priceFrom: '12.345' })).status).toBe(400);
    expect([403, 404]).toContain((await member.api.patch(`/providers/me/listings/${l.id}`, { active: true })).status);
  });
});

describe('Follows', () => {
  it('lists followed items with their names', async () => {
    const org = await prisma.organization.findFirstOrThrow();
    ok(await provider.api.post('/follows', { subjectType: 'ORGANIZATION', subjectId: org.id }));
    const f = ok(await provider.api.get('/follows/mine')) as any[];
    expect(f[0].subject.name).toBe(org.name);
  });
});
