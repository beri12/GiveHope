/** Journeys B–F: innovation, project funding, facilitation, opportunities, NGO partnership. */
import { NestExpressApplication } from '@nestjs/platform-express';
import { client, makeApp, makeUser, prisma, resetDb } from './harness';

type U = Awaited<ReturnType<typeof makeUser>>;
let app: NestExpressApplication;
let founder: U, mentor: U, stranger: U, mod: U, ngo: U, biz: U, facilitator: U, provider: U, verifier: U;

beforeAll(async () => {
  await resetDb();
  app = await makeApp();
  founder = await makeUser(app, 'Fay Founder', { accountTypes: ['FOUNDER'] });
  mentor = await makeUser(app, 'Mel Mentor', { accountTypes: ['MENTOR'] });
  stranger = await makeUser(app, 'Stan Stranger');
  mod = await makeUser(app, 'Max Moderator', { staff: ['INNOVATION_MODERATOR', 'PROJECT_MODERATOR'] });
  ngo = await makeUser(app, 'Nia NGO', { accountTypes: ['NGO'] });
  biz = await makeUser(app, 'Bo Business', { accountTypes: ['BUSINESS'] });
  facilitator = await makeUser(app, 'Faye Facilitator', { staff: ['FACILITATOR'] });
  provider = await makeUser(app, 'Pat Provider', { accountTypes: ['SERVICE_PROVIDER'] });
  verifier = await makeUser(app, 'Vic Verifier', { staff: ['ORGANIZATION_VERIFIER'] });
});
afterAll(async () => { await app.close(); await prisma.$disconnect(); });

const ok = (res: { status: number; body: unknown }, code = [200, 201]) => {
  if (!code.includes(res.status)) throw new Error(`HTTP ${res.status}: ${JSON.stringify(res.body)}`);
  return res.body as Record<string, any>;
};

describe('Journey B: innovation → review → publish → support → project', () => {
  let inv: Record<string, any>;
  it('saves a draft that only the owner can see', async () => {
    inv = ok(await founder.api.post('/innovations', { title: 'Solar grain dryer', draftStep: 1 }));
    expect(inv.status).toBe('DRAFT');
    expect((await stranger.api.get(`/innovations/${inv.slug}`)).status).toBe(404);
    expect((await stranger.api.patch(`/innovations/${inv.id}`, { summary: 'hijack' })).status).toBe(403);
  });
  it('refuses to submit an incomplete draft', async () => {
    expect((await founder.api.post(`/innovations/${inv.id}/submit`)).status).toBe(400);
  });
  it('completes the wizard, adds private material, and submits', async () => {
    ok(await founder.api.patch(`/innovations/${inv.id}`, {
      summary: 'A solar dryer that cuts post-harvest maize losses.', category: 'AGRITECH', stage: 'PROTOTYPE', country: 'Kenya',
      problem: 'Farmers lose grain to mould because sun-drying is slow and weather-dependent.', solution: 'A low-cost solar dryer that halves drying time.',
      targetUsers: 'Smallholder maize farmers', supportNeeded: ['MENTORSHIP'], confidentialNotes: 'TOP-SECRET-SUPPLIER-PRICING', draftStep: 11,
    }));
    ok(await founder.api.post(`/innovations/${inv.id}/documents`, { name: 'Private CAD files', url: 'https://example.com/private-cad', isPublic: false }));
    expect(ok(await founder.api.post(`/innovations/${inv.id}/submit`)).status).toBe('PENDING_REVIEW');
  });
  it('is published only by an innovation moderator', async () => {
    expect((await stranger.api.post(`/innovations/${inv.id}/moderate`, { decision: 'APPROVE' })).status).toBe(403);
    expect(ok(await mod.api.post(`/innovations/${inv.id}/moderate`, { decision: 'APPROVE' })).status).toBe('PUBLISHED');
  });
  it('never exposes confidential notes or private documents publicly', async () => {
    const pub = JSON.stringify(ok(await client(app).get(`/innovations/${inv.slug}`)));
    expect(pub).not.toContain('TOP-SECRET-SUPPLIER-PRICING');
    expect(pub).not.toContain('private-cad');
    const own = JSON.stringify(ok(await founder.api.get(`/innovations/${inv.slug}`)));
    expect(own).toContain('TOP-SECRET-SUPPLIER-PRICING');
    expect(own).toContain('private-cad');
  });
  it('a mentor offers support, the founder accepts, and people follow it', async () => {
    const offer = ok(await mentor.api.post(`/innovations/${inv.id}/support`, { type: 'MENTORSHIP', message: 'Happy to do monthly calls on manufacturing and pricing.' }));
    expect((await stranger.api.patch(`/innovations/support/${offer.id}`, { status: 'ACCEPTED' })).status).toBe(403);
    expect(ok(await founder.api.patch(`/innovations/support/${offer.id}`, { status: 'ACCEPTED' })).status).toBe('ACCEPTED');
    ok(await stranger.api.post('/follows', { subjectType: 'INNOVATION', subjectId: inv.id }));
    ok(await stranger.api.post(`/innovations/${inv.id}/feedback`, { body: 'Have you looked at drying rates in the long rains?' }));
    expect((await stranger.api.get(`/innovations/${inv.id}/feedback`)).status).toBe(403);
  });
  it('converts into a draft project for the owner', async () => {
    expect((await stranger.api.post(`/innovations/${inv.id}/project`)).status).toBe(403);
    const p = ok(await founder.api.post(`/innovations/${inv.id}/project`));
    expect(p.status).toBe('DRAFT');
    expect(p.ownerId).toBe(founder.id);
  });
});

describe('Journey C: NGO project with budget, milestones and funding', () => {
  let org: Record<string, any>, project: Record<string, any>;
  it('creates an organization (unverified) and a project under it', async () => {
    org = ok(await ngo.api.post('/organizations', { name: 'Test River Trust', type: 'NGO', country: 'Malawi', registrationNumber: 'REG-PRIVATE-123' }));
    expect(org.verificationStatus).toBe('NOT_SUBMITTED');
    expect(JSON.stringify(ok(await stranger.api.get(`/organizations/${org.slug}`)))).not.toContain('REG-PRIVATE-123');
    expect((await stranger.api.post('/projects', { title: 'Hijack project', summary: 'Using someone else\'s organization.', category: 'EDUCATION', country: 'Malawi', organizationId: org.id })).status).toBe(403);
    project = ok(await ngo.api.post('/projects', { title: 'Community water points', summary: 'Six protected water points for riverside villages.', category: 'WATER_SANITATION', country: 'Malawi', organizationId: org.id, problem: 'Families collect water from the river, which is unsafe.', objectives: 'Six protected water points with trained committees.' }));
  });
  it('adds budget items with exact decimal totals and milestones', async () => {
    ok(await ngo.api.post(`/projects/${project.id}/budget`, { category: 'CONSTRUCTION', description: 'Drilling', amount: '1000.10' }));
    ok(await ngo.api.post(`/projects/${project.id}/budget`, { category: 'TRAINING', description: 'Committee training', amount: '0.20' }));
    expect((await ngo.api.post(`/projects/${project.id}/budget`, { category: 'TRAINING', description: 'Bad', amount: '1e3' })).status).toBe(400);
    ok(await ngo.api.post(`/projects/${project.id}/milestones`, { title: 'Survey sites' }));
    const fresh = ok(await ngo.api.get(`/projects/${project.slug}`));
    expect(fresh.totalBudget).toBe('1000.30');
    expect(fresh.funding.fundingStatus).toBe('SEEKING_FUNDING');
  });
  it('submits for review; moderator publishes', async () => {
    ok(await ngo.api.post(`/projects/${project.id}/submit`));
    expect((await client(app).get(`/projects/${project.slug}`)).status).toBe(404);
    ok(await mod.api.post(`/projects/${project.id}/moderate`, { decision: 'APPROVE' }));
    expect(ok(await client(app).get(`/projects/${project.slug}`)).status).toBe('PUBLISHED');
  });
  it('records funding; investment offers are refused; status is computed', async () => {
    expect((await ngo.api.post(`/projects/${project.id}/funding`, { name: 'Equity round', type: 'INVESTMENT_INFO', amount: '500.00', status: 'RECEIVED' })).status).toBe(400);
    const src = ok(await ngo.api.post(`/projects/${project.id}/funding`, { name: 'Test grant', type: 'GRANT', amount: '400.00', status: 'RECEIVED' }));
    expect(src.verified).toBe(false);
    ok(await ngo.api.post(`/projects/${project.id}/funding`, { name: 'Pledge', type: 'CONTRIBUTION', amount: '600.30', status: 'PLEDGED' }));
    let p = ok(await client(app).get(`/projects/${project.slug}`));
    expect(p.funding).toMatchObject({ fundingStatus: 'PARTIALLY_FUNDED', received: '400.00', pledged: '600.30', gap: '600.30', verifiedReceived: '0.00' });
    expect((await ngo.api.patch(`/projects/funding/${src.id}/verify`, { verified: true })).status).toBe(403);
    ok(await mod.api.patch(`/projects/funding/${src.id}/verify`, { verified: true }));
    p = ok(await client(app).get(`/projects/${project.slug}`));
    expect(p.funding.verifiedReceived).toBe('400.00');
  });
  it('a business registers interest; the owner sees it', async () => {
    ok(await biz.api.post(`/projects/${project.id}/interest`, { type: 'FUND', message: 'We could cover the training budget through CSR.' }));
    expect((await stranger.api.get(`/projects/${project.id}/interests`)).status).toBe(403);
    expect(ok(await ngo.api.get(`/projects/${project.id}/interests`))).toHaveLength(1);
  });
  it('organization verification is decided by a verifier, never the requester', async () => {
    const v = ok(await ngo.api.post('/verifications', { subjectType: 'ORGANIZATION', subjectId: org.id, notes: 'Certificate attached' }));
    expect((await ngo.api.patch(`/verifications/${v.id}`, { status: 'VERIFIED', decisionNote: 'self approve' })).status).toBe(403);
    expect((await mod.api.patch(`/verifications/${v.id}`, { status: 'VERIFIED', decisionNote: 'wrong reviewer' })).status).toBe(403);
    ok(await verifier.api.patch(`/verifications/${v.id}`, { status: 'VERIFIED', decisionNote: 'Registration confirmed in test' }));
    expect(ok(await client(app).get(`/organizations/${org.slug}`)).verificationStatus).toBe('VERIFIED');
  });
});

describe('Journey D: facilitation request → match → introduction → proposal → collaboration', () => {
  let req: Record<string, any>, prof: Record<string, any>, proposal: Record<string, any>;
  it('provider creates a profile; school publishes a request', async () => {
    prof = ok(await provider.api.post('/providers', {
      displayName: 'Test Lab Installers', headline: 'Computer labs for schools', categories: ['EQUIPMENT_SUPPLY'], country: 'Ghana',
      description: 'We supply and install computer labs, including solar backup and teacher training.',
    }));
    req = ok(await ngo.api.post('/facilitation', {
      title: 'Set up a computer lab', description: 'Our school needs a supplier to install a 20-seat computer lab with solar backup.',
      partnerType: 'SUPPLIER', country: 'Ghana', budgetMin: '5000.00', budgetMax: '9000.00', submit: true,
    }));
    expect(req.status).toBe('OPEN');
    expect((await ngo.api.post('/facilitation', { title: 'Bad budget', description: 'Minimum budget is larger than the maximum budget here.', partnerType: 'SUPPLIER', country: 'Ghana', budgetMin: '10.00', budgetMax: '9.00' })).status).toBe(400);
  });
  it('only facilitators manage matching', async () => {
    expect((await stranger.api.get('/facilitation/admin/queue')).status).toBe(403);
    expect((await stranger.api.post(`/facilitation/${req.id}/matches`, { providerId: prof.id })).status).toBe(403);
    ok(await facilitator.api.post(`/facilitation/${req.id}/assign`, {}));
    ok(await facilitator.api.post(`/facilitation/${req.id}/matches`, { providerId: prof.id, note: 'Good regional fit' }));
    const intro = ok(await facilitator.api.post(`/facilitation/${req.id}/introductions`, { providerId: prof.id, note: 'Introducing you both to discuss the lab.' }));
    expect(intro.id).toBeTruthy();
    const convs = ok(await provider.api.get('/conversations')) as unknown as unknown[];
    expect(convs.length).toBeGreaterThan(0);
  });
  it('provider proposes; owner accepts; a collaboration starts', async () => {
    proposal = ok(await provider.api.post(`/facilitation/${req.id}/proposals`, {
      solution: 'Refurbished laptops, solar backup and a managed router installed in two weeks.', scope: 'Supply, install and train.',
      deliverables: '20 seats, solar, training', timeline: '6 weeks', estimatedCost: '8200.00',
    }));
    expect((await provider.api.patch(`/proposals/${proposal.id}`, { status: 'ACCEPTED' })).status).toBe(403);
    const accepted = ok(await ngo.api.patch(`/proposals/${proposal.id}`, { status: 'ACCEPTED' }));
    const collabId = accepted.collaborationId ?? accepted.collaboration?.id ?? (await prisma.collaboration.findFirstOrThrow({ where: { proposalId: proposal.id } })).id;
    const d = ok(await ngo.api.post(`/collaborations/${collabId}/deliverables`, { title: 'Lab installed' }));
    ok(await provider.api.patch(`/collaborations/${collabId}/deliverables/${d.id}`, { status: 'DELIVERED', evidenceUrl: 'https://example.com/photos' }));
    ok(await ngo.api.post(`/collaborations/${collabId}/complete`, { outcome: 'Lab installed and teachers trained.' }));
    ok(await ngo.api.post(`/collaborations/${collabId}/feedback`, { rating: 5, comment: 'Installed on time.' }));
    // Duplicate feedback is a conflict, and deliverables are frozen once the collaboration is completed.
    expect((await ngo.api.post(`/collaborations/${collabId}/feedback`, { rating: 1 })).status).toBe(409);
    expect((await provider.api.patch(`/collaborations/${collabId}/deliverables/${d.id}`, { status: 'IN_PROGRESS' })).status).toBe(400);
    expect([403, 404]).toContain((await stranger.api.get(`/collaborations/${collabId}`)).status);
    expect(await prisma.review.count({ where: { subjectId: prof.id } })).toBe(1);
  });
});

describe('Journey E: opportunity discovery and application tracking', () => {
  let opp: Record<string, any>;
  it('ordinary users cannot publish opportunities; third-party listings need a source', async () => {
    expect((await stranger.api.post('/opportunities', { title: 'Free money grant', providerName: 'Someone', type: 'GRANT', description: 'Totally real opportunity, apply now please.', sourceUrl: 'https://example.com' })).status).toBe(403);
    expect((await mod.api.post('/opportunities', { title: 'Sourced test grant', providerName: 'Example Fund', type: 'GRANT', description: 'A test listing without any source URL attached.' })).status).toBe(400);
    opp = ok(await mod.api.post('/opportunities', {
      title: 'Test water innovation grant', providerName: 'Example Fund (test)', type: 'GRANT', description: 'Grants for water innovations in East Africa, test data.',
      sourceUrl: 'https://example.com/source', amountMin: '1000.00', amountMax: '5000.00', deadline: new Date(Date.now() + 10 * 864e5).toISOString(), submit: true,
    }));
  });
  it('is listed once published, then saved and tracked by a founder', async () => {
    if (opp.status !== 'PUBLISHED') ok(await mod.api.post(`/opportunities/${opp.id}/moderate`, { decision: 'APPROVE' }));
    const list = ok(await client(app).get('/opportunities?type=GRANT'));
    expect(list.items.map((o: { id: string }) => o.id)).toContain(opp.id);
    ok(await founder.api.post(`/opportunities/${opp.id}/save`));
    const appn = ok(await founder.api.post('/applications', { opportunityId: opp.id }));
    ok(await founder.api.post(`/applications/${appn.id}/notes`, { body: 'Need budget annex' }));
    ok(await founder.api.patch(`/applications/${appn.id}`, { status: 'SUBMITTED' }));
    expect([403, 404]).toContain((await stranger.api.patch(`/applications/${appn.id}`, { status: 'SUBMITTED' })).status);
  });
});

describe('Journey F: NGO ↔ business partnership', () => {
  let p: Record<string, any>;
  it('follows the agreed flow; only the recipient can make it active', async () => {
    p = ok(await biz.api.post('/partnerships', { title: 'CSR support for training', message: 'We would like to fund the committee training as part of our CSR programme.', toUserId: ngo.id }));
    expect(p.status).toBe('REQUESTED');
    expect([403, 404]).toContain((await stranger.api.patch(`/partnerships/${p.id}`, { status: 'DISCUSSION' })).status);
    expect((await biz.api.patch(`/partnerships/${p.id}`, { status: 'DISCUSSION' })).status).toBe(403);
    ok(await ngo.api.patch(`/partnerships/${p.id}`, { status: 'DISCUSSION' }));
    ok(await biz.api.patch(`/partnerships/${p.id}`, { status: 'PROPOSAL' }));
    ok(await biz.api.patch(`/partnerships/${p.id}`, { status: 'AGREEMENT_PENDING' }));
    expect((await biz.api.patch(`/partnerships/${p.id}`, { status: 'ACTIVE' })).status).toBe(403);
    expect((await ngo.api.patch(`/partnerships/${p.id}`, { status: 'COMPLETED' })).status).toBe(403);
    expect(ok(await ngo.api.patch(`/partnerships/${p.id}`, { status: 'ACTIVE' })).status).toBe('ACTIVE');
    expect((ok(await biz.api.get(`/partnerships/${p.id}/history`)) as unknown as unknown[]).length).toBeGreaterThanOrEqual(4);
  });
});
