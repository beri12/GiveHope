/** Authentication, sessions and admin authorization. */
import { NestExpressApplication } from '@nestjs/platform-express';
import { client, makeApp, makeUser, prisma, resetDb } from './harness';

let app: NestExpressApplication;
beforeAll(async () => { await resetDb(); app = await makeApp(); });
afterAll(async () => { await app.close(); await prisma.$disconnect(); });

describe('auth and sessions', () => {
  it('cannot self-assign admin roles at sign-up', async () => {
    const res = await client(app).post('/auth/register', { name: 'Eve', email: 'eve@test.givora.dev', password: 'Correct-Horse-9', accountTypes: ['SUPER_ADMIN'] });
    expect(res.status).toBe(400);
  });

  it('gives the same error for unknown email and wrong password', async () => {
    await makeUser(app, 'Known Person');
    const a = await client(app).post('/auth/login', { email: 'nobody@test.givora.dev', password: 'whatever-123' });
    const b = await client(app).post('/auth/login', { email: (await prisma.user.findFirstOrThrow({ where: { name: 'Known Person' } })).email, password: 'wrong-password' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('rotates refresh tokens and revokes the session when an old one is reused', async () => {
    const email = 'rotate@test.givora.dev';
    const reg = await client(app).post('/auth/register', { name: 'Ro Tate', email, password: 'Correct-Horse-9' });
    const first = reg.body.refreshToken;
    const r1 = await client(app).post('/auth/refresh', { refreshToken: first });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(first);
    expect((await client(app).post('/auth/refresh', { refreshToken: first })).status).toBe(401); // reuse
    expect((await client(app).post('/auth/refresh', { refreshToken: r1.body.refreshToken })).status).toBe(401); // whole session revoked
  });

  it('never returns password hashes', async () => {
    const u = await makeUser(app, 'Hash Check');
    const me = await u.api.get('/users/me');
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
    const pub = await client(app).get(`/users/${u.id}`);
    expect(JSON.stringify(pub.body)).not.toContain(u.email);
  });
});

describe('admin authorization', () => {
  it('blocks non-staff from the admin API', async () => {
    const u = await makeUser(app, 'Regular User', { accountTypes: ['FOUNDER'] });
    for (const path of ['/admin/analytics', '/admin/users', '/admin/audit', '/admin/payments', '/withdrawals', '/reports']) {
      expect((await u.api.get(path)).status).toBe(403);
    }
    expect((await client(app).get('/admin/analytics')).status).toBe(401);
  });

  it('scopes staff to their permissions', async () => {
    const mod = await makeUser(app, 'Camp Mod', { staff: ['CAMPAIGN_MODERATOR'] });
    expect((await mod.api.get('/admin/analytics')).status).toBe(200);
    expect((await mod.api.get('/admin/payments')).status).toBe(403);
    expect((await mod.api.get('/innovations/moderation/queue')).status).toBe(403);
    expect((await mod.api.put(`/admin/users/${mod.id}/roles`, { roles: ['SUPER_ADMIN'] })).status).toBe(403);
  });

  it('platform admins cannot grant SUPER_ADMIN; super admins can', async () => {
    const pa = await makeUser(app, 'Plat Admin', { staff: ['PLATFORM_ADMIN'] });
    const sa = await makeUser(app, 'Super Admin', { staff: ['SUPER_ADMIN'] });
    const target = await makeUser(app, 'Target User');
    expect((await pa.api.put(`/admin/users/${target.id}/roles`, { roles: ['SUPER_ADMIN'] })).status).toBe(403);
    expect((await pa.api.put(`/admin/users/${target.id}/roles`, { roles: ['CAMPAIGN_MODERATOR'] })).status).toBe(200);
    expect((await pa.api.patch(`/admin/users/${sa.id}/status`, { status: 'SUSPENDED', reason: 'test' })).status).toBe(403);
    expect((await sa.api.put(`/admin/users/${target.id}/roles`, { roles: ['SUPER_ADMIN'] })).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { action: 'user.roles' } })).toBe(2);
  });

  it('suspension takes effect immediately on existing tokens', async () => {
    const sa = await makeUser(app, 'Super Two', { staff: ['SUPER_ADMIN'] });
    const victim = await makeUser(app, 'Soon Suspended');
    expect((await victim.api.get('/users/me')).status).toBe(200);
    expect((await sa.api.patch(`/admin/users/${victim.id}/status`, { status: 'SUSPENDED', reason: 'test' })).status).toBe(200);
    expect((await victim.api.get('/users/me')).status).toBe(401);
  });
});
