/**
 * Development seed. FICTIONAL DEMONSTRATION DATA ONLY.
 * - Every public record is flagged isDemo = true and the UI labels it "Demo".
 * - Nothing is marked VERIFIED: verification only happens through the moderator workflow.
 * - Opportunities are invented examples with fictional providers — not real grants.
 * - Seeded donations have no Payment row, so they are excluded from provider-confirmed money metrics.
 */
import { BudgetCategory, Category, InnovationCategory, InnovationStage, OpportunityType, PrismaClient, ProjectCategory, RoleKey, ServiceCategory } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const prisma = new PrismaClient();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const days = (n: number) => new Date(Date.now() + n * 864e5);
const PASSWORD = 'Password123!';

async function wipe() {
  // Child tables first.
  const tables = [
    'applicationNote', 'opportunityApplication', 'savedOpportunity', 'collaborationFeedback', 'collaborationDeliverable', 'collaboration',
    'partnershipProposal', 'partnerMatch', 'introductionRecord', 'facilitationRequest', 'serviceListing', 'serviceProviderProfile',
    'projectInterest', 'projectExpenseRecord', 'projectFundingSource', 'projectUpdate', 'projectDocument', 'projectMilestone', 'projectBudgetItem', 'project',
    'innovationFeedback', 'innovationSupportRequest', 'innovationUpdate', 'innovationTeamMember', 'innovationDocument', 'innovation',
    'transaction', 'refund', 'payment', 'webhookEvent', 'withdrawal', 'donation', 'campaignUpdate', 'campaign',
    'opportunity', 'invoice', 'subscription', 'subscriptionPlan', 'organizationMember', 'organization',
    'messageAttachment', 'message', 'conversationParticipant', 'conversation', 'userBlock', 'notification',
    'verification', 'comment', 'follow', 'review', 'report', 'activityEvent', 'auditLog', 'partnership', 'platformSetting',
    'userSession', 'userRole', 'userProfile', 'user',
  ] as const;
  for (const t of tables) await (prisma[t] as unknown as { deleteMany: () => Promise<unknown> }).deleteMany();
}

async function user(email: string, name: string, roles: RoleKey[], headline?: string, country?: string) {
  return prisma.user.create({
    data: {
      email, name, passwordHash: await bcrypt.hash(PASSWORD, 10),
      roles: { create: [...new Set<RoleKey>(['INDIVIDUAL', ...roles])].map((role) => ({ role })) },
      profile: { create: { headline, country } },
    },
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_FORCE !== 'true') throw new Error('Refusing to wipe and seed a production database');
  await wipe();

  // ── Staff accounts (one per admin role, for testing permissions) ──
  const admin = await user('admin@givora.dev', 'Avery Admin', ['SUPER_ADMIN']);
  await user('moderator@givora.dev', 'Morgan Moderator', ['CAMPAIGN_MODERATOR', 'INNOVATION_MODERATOR', 'PROJECT_MODERATOR']);
  await user('finance@givora.dev', 'Frankie Finance', ['FINANCE_MANAGER']);
  const facilitator = await user('facilitator@givora.dev', 'Fatima Facilitator', ['FACILITATOR']);
  await user('verifier@givora.dev', 'Victor Verifier', ['ORGANIZATION_VERIFIER']);
  await user('support@givora.dev', 'Sam Support', ['SUPPORT_AGENT']);

  // ── Members ──
  const jordan = await user('jordan@givora.dev', 'Jordan Lee', [], 'Community organizer', 'United States');
  const amina = await user('amina@givora.dev', 'Amina Wanjiru', ['FOUNDER'], 'Agritech founder', 'Kenya');
  const tomas = await user('tomas@givora.dev', 'Tomás Herrera', ['FOUNDER'], 'EdTech builder', 'Colombia');
  const ngoLead = await user('ngo@givora.dev', 'Grace Mbeki', ['NGO'], 'Programme director', 'Malawi');
  const school = await user('school@givora.dev', 'Daniel Osei', ['NGO'], 'Head teacher', 'Ghana');
  const biz = await user('business@givora.dev', 'Priya Shah', ['BUSINESS', 'INVESTOR'], 'CSR lead', 'India');

  // ── Organizations (none verified; two awaiting review) ──
  const org = async (name: string, type: 'NGO' | 'SCHOOL' | 'STARTUP' | 'COMPANY', country: string, ownerId: string, mission: string) =>
    prisma.organization.create({
      data: { slug: slugify(name), name, type, country, mission, description: mission, isDemo: true, createdById: ownerId, members: { create: { userId: ownerId, role: 'OWNER' } } },
    });
  const wellspring = await org('WellSpring Trust', 'NGO', 'Malawi', ngoLead.id, 'Safe water and sanitation for rural communities, run with local water committees.');
  const lakeside = await org('Lakeside Community School', 'SCHOOL', 'Ghana', school.id, 'A community secondary school serving 640 students in the Volta region.');
  const kijani = await org('Kijani Soil Labs', 'STARTUP', 'Kenya', amina.id, 'Low-cost soil testing so smallholder farmers can fertilise precisely.');
  await org('Northwind Components', 'COMPANY', 'India', biz.id, 'Electronics manufacturer with an employee-giving and CSR programme.');
  for (const o of [wellspring, lakeside]) {
    await prisma.verification.create({ data: { subjectType: 'ORGANIZATION', subjectId: o.id, requesterId: o.createdById, status: 'PENDING', notes: 'Demo request — registration certificate reference supplied for review.', evidence: { registrationRef: 'DEMO-REF-0001' } } });
    await prisma.organization.update({ where: { id: o.id }, data: { verificationStatus: 'PENDING' } });
  }

  // ── Campaigns (carried over from the original GiveHope seed, now labelled demo + unverified) ──
  const campaigns: Array<[string, Category, string, string, string, number, number, number, number, string]> = [
    ['Help Amara get life-saving heart surgery', 'MEDICAL', 'Ngozi Okafor', 'Houston, TX', 'United States', 38420, 50000, 612, 12, 'Amara is seven and needs open-heart surgery this spring. Insurance covers part of it; the rest is on us.'],
    ['Rebuild the Riverside Community Garden', 'COMMUNITY', 'Jordan Lee', 'Portland, OR', 'United States', 12850, 20000, 214, 21, 'A winter storm flattened the beds and greenhouse that feed 40 families each summer.'],
    ['Scholarships for first-generation engineers', 'EDUCATION', 'Priya Raman', 'Austin, TX', 'United States', 46200, 60000, 388, 30, 'Ten full-year scholarships for students who are the first in their families to attend college.'],
    ['Emergency relief for flooded families in Valencia', 'EMERGENCY', 'Lucía Martín', 'Valencia, Spain', 'Europe', 91300, 100000, 2140, 5, 'Food, clean water and temporary housing for 300 households displaced by the floods.'],
    ['A second-chance shelter for senior dogs', 'ANIMALS', 'Paws & Patience Rescue', 'Denver, CO', 'United States', 8740, 15000, 167, 40, 'Older dogs are the last to be adopted. We are building a quiet space where they can wait comfortably.'],
    ['Plant 10,000 trees along the Tana River', 'ENVIRONMENT', 'GreenBelt Youth', 'Garissa, Kenya', 'Africa', 27500, 40000, 503, 18, 'Local students will plant and care for native trees to slow erosion and restore the riverbank.'],
    ['Help the Nguyen family after the house fire', 'FAMILY', 'Thao Nguyen', 'San Jose, CA', 'United States', 19900, 25000, 341, 9, 'The family of five lost everything in a kitchen fire. Funds cover rent, clothes and school supplies.'],
    ["Open Mama Rosa's bakery in our neighborhood", 'BUSINESS', 'Rosa Alvarez', 'Chicago, IL', 'United States', 6200, 30000, 88, 45, 'Three generations of recipes, one small storefront. Help us buy the oven and open our doors.'],
    ['Clean water for 12 villages in Malawi', 'NONPROFIT', 'Grace Mbeki', 'Lilongwe, Malawi', 'Africa', 72400, 80000, 1290, 14, 'Each borehole serves around 500 people and is maintained by a trained local committee.'],
    ['Legal aid for tenants facing eviction', 'SOCIAL_CAUSES', 'Tenant Voice Collective', 'Brooklyn, NY', 'United States', 15600, 35000, 276, 26, "Free representation in housing court for families who can't afford a lawyer."],
    ['A digital learning lab for Lakeside School', 'EDUCATION', 'Daniel Osei', 'Ho, Volta Region', 'Africa', 4100, 18000, 52, 50, 'Forty refurbished laptops, solar backup and teacher training so 640 students can learn digital skills.'],
  ];
  const organizers = new Map<string, string>([['Jordan Lee', jordan.id], ['Grace Mbeki', ngoLead.id], ['Daniel Osei', school.id]]);
  const created: Record<string, string> = {};
  for (const [i, [title, category, organizer, location, region, raised, goal, supporters, daysLeft, summary]] of campaigns.entries()) {
    let organizerId = organizers.get(organizer);
    if (!organizerId) {
      organizerId = (await user(`${slugify(organizer)}@givora.dev`, organizer, [])).id;
      organizers.set(organizer, organizerId);
    }
    const story = [summary,
      `We started this fundraiser after talking with the people closest to the situation. Every dollar raised goes to ${organizer}, and we will post receipts and updates here as funds are spent.`,
      "If you can't give, sharing this page with a few friends helps just as much. Thank you for reading and for being part of this."].join('\n\n');
    const c = await prisma.campaign.create({
      data: {
        slug: slugify(title), title, summary, story, category, location, region, goalCents: goal * 100, raisedCents: raised * 100,
        supporterCount: supporters, endsAt: days(daysLeft), organizerId, isDemo: true, status: 'ACTIVE', publishedAt: days(-(60 - i * 5)),
        organizationId: title.includes('Malawi') ? wellspring.id : title.includes('Lakeside') ? lakeside.id : null,
        beneficiaryName: title.includes('Amara') ? 'Amara (patient)' : null, createdAt: days(-(60 - i * 5)),
      },
    });
    created[title] = c.id;
    const donors: Array<[string, number, string]> = [['Sofia R.', 100, 'Sending love from Seattle.'], ['Anonymous', 25, 'Hope this helps.'], ['Marcus T.', 250, "We're all rooting for you."], ['Hannah K.', 50, 'Shared with my running club!']];
    for (const [j, [name, amt, msg]] of donors.entries()) {
      await prisma.donation.create({
        data: { campaignId: c.id, amountCents: amt * 100, donorName: name, donorEmail: `demo-donor${j}@example.com`, anonymous: name === 'Anonymous', message: msg, status: 'SUCCEEDED', provider: 'demo-seed', createdAt: new Date(Date.now() - (j + 1) * 36e5 * (i + 1)) },
      });
    }
  }
  await prisma.campaignUpdate.create({ data: { campaignId: created['Rebuild the Riverside Community Garden'], authorId: jordan.id, title: 'Lumber delivered', body: 'The first load of cedar for the raised beds arrived this morning. Volunteers start building on Saturday.' } });
  await prisma.campaign.create({
    data: {
      slug: 'school-meals-for-the-winter-term', title: 'School meals for the winter term', summary: 'Hot lunches for 90 pupils whose families are struggling this winter.',
      story: 'Hot lunches for 90 pupils whose families are struggling this winter.\n\nThe school kitchen can cook for everyone; we need to cover ingredients for twelve weeks.',
      category: 'EDUCATION', location: 'Leeds, UK', region: 'Europe', goalCents: 600000, organizerId: jordan.id, status: 'PENDING_REVIEW', submittedAt: new Date(), isDemo: true, currency: 'gbp',
    },
  });

  // ── Innovations ──
  const innovation = async (ownerId: string, title: string, category: InnovationCategory, stage: InnovationStage, country: string, summary: string, problem: string, solution: string, targetUsers: string, support: string[], status: 'PUBLISHED' | 'PENDING_REVIEW', orgId?: string) =>
    prisma.innovation.create({
      data: {
        slug: slugify(title), title, category, stage, country, summary, problem, solution, targetUsers, supportNeeded: support as never, status, ownerId, organizationId: orgId,
        isDemo: true, publishedAt: status === 'PUBLISHED' ? days(-20) : null, confidentialNotes: 'Demo: sensor calibration constants and supplier pricing are kept private.', draftStep: 11,
        followerCount: status === 'PUBLISHED' ? 12 : 0, supportCount: status === 'PUBLISHED' ? 31 : 0,
      },
    });
  const soil = await innovation(amina.id, 'Pocket soil lab for smallholder farmers', 'AGRITECH', 'PROTOTYPE', 'Kenya',
    'A $30 handheld soil tester that tells farmers exactly how much fertiliser each plot needs.',
    'Smallholder farmers over- or under-fertilise because lab soil tests cost more than a season of fertiliser and take weeks.',
    'A handheld colorimetric reader paired with a phone app gives nitrogen, phosphorus and pH readings in ten minutes, with a plot-level recommendation.',
    'Smallholder maize and bean farmers in East Africa, and the agrovets who advise them.', ['MENTORSHIP', 'PROTOTYPE_DEVELOPMENT', 'FUNDING_INTRODUCTION', 'PRODUCT_TESTING'], 'PUBLISHED', kijani.id);
  await prisma.innovationTeamMember.createMany({ data: [{ innovationId: soil.id, name: 'Amina Wanjiru', role: 'Founder, agronomist' }, { innovationId: soil.id, name: 'Kevin Otieno', role: 'Hardware engineer' }] });
  await prisma.innovationUpdate.create({ data: { innovationId: soil.id, authorId: amina.id, title: 'Field test with 25 farmers', body: 'Readings matched lab results within 10% on 22 of 25 plots. Next: a ruggedised enclosure.' } });
  await prisma.innovationDocument.createMany({ data: [{ innovationId: soil.id, name: 'One-page overview (public)', url: 'https://example.com/demo/overview.pdf', isPublic: true }, { innovationId: soil.id, name: 'Calibration data (private)', url: 'https://example.com/demo/private.xlsx', isPublic: false }] });
  await innovation(tomas.id, 'Offline-first maths tutor for rural classrooms', 'EDTECH', 'MVP', 'Colombia',
    'An Android tutor that works without internet and syncs progress when a teacher\'s phone connects.',
    'Students in rural schools fall behind in maths because practice apps need constant data connections they don\'t have.',
    'Lessons and adaptive exercises run fully offline on low-end Android tablets; a teacher app syncs progress over local Wi-Fi.',
    'Grades 4–8 students and teachers in schools with unreliable connectivity.', ['MARKET_ACCESS', 'DISTRIBUTION', 'MENTORSHIP'], 'PUBLISHED');
  await innovation(biz.id, 'Solar cold box for village clinics', 'HEALTHTECH', 'CONCEPT', 'India',
    'A solar-powered vaccine cold box that logs temperature and alerts health workers by SMS.',
    'Clinics without reliable power lose vaccines when cold chains fail.',
    'Phase-change cooling with a small solar panel and an SMS temperature logger.',
    'Rural primary health clinics.', ['TECHNICAL', 'RESEARCH', 'COLLABORATOR'], 'PENDING_REVIEW');

  // ── Projects ──
  const project = async (ownerId: string, orgId: string | null, title: string, category: ProjectCategory, country: string, summary: string, extra: object) =>
    prisma.project.create({ data: { slug: slugify(title), title, category, country, summary, ownerId, organizationId: orgId, isDemo: true, status: 'PUBLISHED', publishedAt: days(-30), ...extra } });
  const water = await project(ngoLead.id, wellspring.id, 'Twelve boreholes for Dedza district', 'WATER_SANITATION', 'Malawi',
    'Drill and equip twelve boreholes, each run by a trained local water committee.', {
      location: 'Dedza, Malawi', stage: 'IMPLEMENTATION', problem: 'Families walk up to two hours a day for water from unprotected sources.',
      objectives: '1. Drill 12 boreholes\n2. Train 12 water committees\n3. Cut walking time to under 20 minutes', description: 'Each site is chosen with the village and handed over to a trained committee that collects a small maintenance fee.',
      targetBeneficiaries: 'About 6,000 people in 12 villages', beneficiaryCount: 6000, expectedResults: 'Safe water within 500 m for every household in the 12 villages.',
      startDate: days(-90), endDate: days(240), requiredPartners: ['IMPLEMENTATION', 'FUNDING'], requiredSkills: ['Hydrogeology', 'Community training'],
      risks: 'Dry boreholes in two candidate sites; mitigated by a hydrogeological survey before drilling.', indicators: 'Boreholes functional after 12 months; litres per person per day.',
      campaignId: created['Clean water for 12 villages in Malawi'],
    });
  const items: Array<[BudgetCategory, string, string]> = [['CONSTRUCTION', 'Drilling, 12 sites', '54000.00'], ['EQUIPMENT', 'Hand pumps and spares', '14400.00'], ['TRAINING', 'Water committee training', '4800.00'], ['MONITORING_EVALUATION', '12-month functionality checks', '3600.00'], ['ADMINISTRATION', 'Project administration', '3200.00']];
  await prisma.projectBudgetItem.createMany({ data: items.map(([category, description, amount]) => ({ projectId: water.id, category, description, amount })) });
  await prisma.project.update({ where: { id: water.id }, data: { totalBudget: '80000.00' } });
  await prisma.projectFundingSource.createMany({ data: [{ projectId: water.id, name: 'Demo family foundation (fictional)', type: 'GRANT', amount: '20000.00', status: 'RECEIVED', receivedAt: days(-60) }, { projectId: water.id, name: 'Local council contribution (pledge)', type: 'CONTRIBUTION', amount: '5000.00', status: 'PLEDGED' }] });
  await prisma.projectMilestone.createMany({ data: [
    { projectId: water.id, title: 'Hydrogeological survey', status: 'COMPLETED', startDate: days(-90), dueDate: days(-60), completedAt: days(-58), budget: '3000.00', sortOrder: 1 },
    { projectId: water.id, title: 'Drill first six boreholes', status: 'IN_PROGRESS', startDate: days(-50), dueDate: days(30), budget: '27000.00', sortOrder: 2 },
    { projectId: water.id, title: 'Drill remaining six boreholes', status: 'NOT_STARTED', startDate: days(40), dueDate: days(150), budget: '27000.00', sortOrder: 3 },
    { projectId: water.id, title: 'Committee training and handover', status: 'NOT_STARTED', dueDate: days(220), budget: '4800.00', sortOrder: 4 },
  ] });
  await prisma.projectExpenseRecord.create({ data: { projectId: water.id, category: 'CONSTRUCTION', description: 'Survey contractor invoice', amount: '2850.00', spentAt: days(-58), status: 'REPORTED' } });
  await prisma.projectUpdate.create({ data: { projectId: water.id, authorId: ngoLead.id, title: 'Survey complete — 11 of 12 sites confirmed', body: 'The survey confirmed water at 11 sites. We are assessing an alternative location for the twelfth with the village chief.' } });
  await prisma.projectDocument.create({ data: { projectId: water.id, name: 'Budget breakdown', url: 'https://example.com/demo/budget.pdf', isPublic: true } });

  const lab = await project(school.id, lakeside.id, 'Digital learning lab at Lakeside School', 'EDUCATION', 'Ghana',
    'Equip a 40-seat computer lab with solar backup and train six teachers to run digital skills classes.', {
      location: 'Ho, Volta Region', stage: 'PLANNING', problem: 'Students sit national ICT exams without ever having used a computer.',
      objectives: 'Install 40 workstations, solar backup and internet; train 6 teachers; timetable weekly lab time for every class.',
      targetBeneficiaries: '640 students and 32 teachers', beneficiaryCount: 640, startDate: days(30), endDate: days(210), totalBudget: '18000.00',
      requiredPartners: ['SUPPLIER', 'TECHNICAL', 'FUNDING'], requiredSkills: ['Network installation', 'Teacher training'], campaignId: created['A digital learning lab for Lakeside School'],
    });
  await prisma.projectBudgetItem.createMany({ data: [
    { projectId: lab.id, category: 'EQUIPMENT', description: '40 refurbished laptops', amount: '10000.00' },
    { projectId: lab.id, category: 'EQUIPMENT', description: 'Solar backup system', amount: '4500.00' },
    { projectId: lab.id, category: 'TRAINING', description: 'Teacher training (6 teachers)', amount: '2000.00' },
    { projectId: lab.id, category: 'TECHNOLOGY', description: 'Router and first-year connectivity', amount: '1500.00' },
  ] });
  await prisma.projectMilestone.createMany({ data: [{ projectId: lab.id, title: 'Select hardware supplier', status: 'IN_PROGRESS', dueDate: days(20), sortOrder: 1 }, { projectId: lab.id, title: 'Install lab', status: 'NOT_STARTED', dueDate: days(90), sortOrder: 2 }] });

  await prisma.project.create({ data: {
    slug: 'mangrove-nursery-for-coastal-schools', title: 'Mangrove nursery run by coastal schools', summary: 'Five schools raise and plant 20,000 mangrove seedlings over two years.',
    problem: 'Mangrove loss exposes the coastline to erosion.', objectives: 'Nurseries in 5 schools; 20,000 seedlings planted; survival monitoring.',
    category: 'ENVIRONMENT', country: 'Kenya', ownerId: amina.id, status: 'PENDING_REVIEW', isDemo: true, totalBudget: '12000.00',
  } });

  // ── Opportunities (fictional) ──
  const opp = async (title: string, type: OpportunityType, providerName: string, description: string, extra: object) =>
    prisma.opportunity.create({ data: { slug: slugify(title), title, type, providerName, description: `Demonstration listing — this is not a real opportunity. ${description}`, status: 'PUBLISHED', isDemo: true, createdById: admin.id, ...extra } });
  await opp('Smallholder Innovation Grant (demo)', 'GRANT', 'Example Agri Foundation (fictional)', 'Grants for early-stage agricultural tools that raise smallholder yields.', {
    eligibility: 'Registered startups or research teams under 5 years old working on smallholder agriculture.', countries: ['Kenya', 'Uganda', 'Tanzania', 'Malawi'], applicantTypes: ['Startup', 'Research team'],
    sectors: ['Agriculture'], stages: ['PROTOTYPE', 'PILOT'], amountMin: '10000.00', amountMax: '50000.00', currency: 'usd', deadline: days(24), requiredDocuments: ['Pitch deck', 'Budget', 'Registration certificate'],
  });
  await opp('Youth EdTech Accelerator (demo)', 'ACCELERATOR', 'Example Learning Ventures (fictional)', 'A 12-week accelerator with mentoring and a demo day.', {
    eligibility: 'Founders aged 18–35 with a working education product.', countries: ['Global'], applicantTypes: ['Startup'], sectors: ['Education'], stages: ['MVP', 'EARLY_TESTING'],
    benefit: 'Mentoring, workspace and a showcase to education buyers', deadline: days(9),
  });
  await opp('Community Water Challenge (demo)', 'CORPORATE_CHALLENGE', 'Example Utilities Co. (fictional)', 'Prize for community-run water maintenance models.', {
    countries: ['Global'], applicantTypes: ['NGO', 'Community organization'], sectors: ['Water and sanitation'], amountMax: '25000.00', deadline: days(60),
  });
  await opp('Climate Research Fellowship (demo, closed)', 'FELLOWSHIP', 'Example Institute (fictional)', 'A one-year research fellowship.', {
    countries: ['Global'], applicantTypes: ['Researcher'], sectors: ['Climate'], deadline: days(-5),
  });

  // ── Service providers ──
  const provider = async (email: string, name: string, headline: string, categories: ServiceCategory[], country: string, description: string, skills: string[], isMentor = false) => {
    const u = await user(email, name, isMentor ? ['SERVICE_PROVIDER', 'MENTOR'] : ['SERVICE_PROVIDER'], headline, country);
    return prisma.serviceProviderProfile.create({
      data: { slug: slugify(name), userId: u.id, displayName: name, headline, categories, country, description, skills, isMentor, isDemo: true, experienceYears: 8, availability: 'AVAILABLE', pricing: 'Quoted per project', certifications: isMentor ? [] : ['Self-reported: professional certification (not verified)'] },
    });
  };
  const devshop = await provider('devshop@givora.dev', 'Baobab Software Studio', 'Mobile and offline-first apps for low-connectivity markets', ['SOFTWARE_DEVELOPMENT'], 'Kenya', 'A ten-person studio building Android and web apps that work offline and on low-end devices.', ['Android', 'React', 'Offline sync']);
  await provider('me@givora.dev', 'Clearline M&E', 'Monitoring and evaluation for community projects', ['MONITORING_EVALUATION', 'RESEARCH'], 'Uganda', 'Baseline surveys, indicator design and independent evaluations for NGOs and funders.', ['Survey design', 'KoboToolbox', 'Impact evaluation']);
  const techSupply = await provider('supply@givora.dev', 'Volta Tech Supply', 'Refurbished computers, solar and installation', ['EQUIPMENT_SUPPLY', 'ENGINEERING', 'TRAINING'], 'Ghana', 'Supplies and installs refurbished laptops, solar backup and school networks, with teacher training.', ['Solar', 'Networking', 'Teacher training']);
  await provider('grants@givora.dev', 'Okoye Grant Writing', 'Proposals and budgets for NGOs', ['GRANT_WRITING', 'FUNDRAISING'], 'Nigeria', 'Writes grant proposals, logframes and budgets for small and mid-sized NGOs.', ['Proposals', 'Logframes', 'Budgets']);
  await provider('mentor@givora.dev', 'Dr. Lena Fischer', 'Hardware product mentor, ex-medical devices', ['MENTORSHIP', 'ENGINEERING'], 'Germany', 'Twenty years taking hardware from prototype to certified product. Mentors two founders at a time.', ['Hardware', 'Certification', 'Manufacturing'], true);
  await prisma.serviceListing.create({ data: { providerId: techSupply.id, title: 'School computer lab package', description: 'Supply, installation and two days of teacher training for a 20–40 seat lab.', category: 'EQUIPMENT_SUPPLY', priceFrom: '6000.00', priceUnit: 'per lab' } });

  // ── Facilitation ──
  const labReq = await prisma.facilitationRequest.create({ data: {
    title: 'Set up a 40-seat digital learning lab', description: 'Lakeside Community School needs a supplier and installer for a 40-seat computer lab with solar backup, plus teacher training.',
    objectives: 'Working lab by the start of next term; 6 teachers able to run classes independently.', partnerType: 'SUPPLIER', serviceCategories: ['EQUIPMENT_SUPPLY', 'TRAINING'],
    budgetMin: '12000.00', budgetMax: '18000.00', timeline: 'Install within 3 months', country: 'Ghana', location: 'Ho, Volta Region',
    details: { students: 640, computers: 40, internet: 'None on site — needs a connectivity plan' }, status: 'MATCHING', ownerId: school.id, organizationId: lakeside.id, projectId: lab.id, assignedFacilitatorId: facilitator.id,
  } });
  await prisma.partnerMatch.create({ data: { requestId: labReq.id, providerId: techSupply.id, suggestedById: facilitator.id, note: 'Has installed similar labs in the region (self-reported).', status: 'PROPOSAL_SUBMITTED' } });
  await prisma.partnershipProposal.create({ data: {
    requestId: labReq.id, providerId: techSupply.id, submittedById: techSupply.userId, solution: 'Refurbished business laptops with 3-year batteries, a 3 kW solar backup and a managed router.',
    scope: 'Supply 40 laptops, install furniture-mounted power, solar backup and network; two days of teacher training.', deliverables: '40 working seats; solar system; trained teachers; maintenance guide',
    timeline: '10 weeks from order', estimatedCost: '15400.00', experience: 'Similar labs at three schools (self-reported).',
  } });
  await prisma.activityEvent.createMany({ data: [
    { subjectType: 'FACILITATION_REQUEST', subjectId: labReq.id, actorId: school.id, action: 'request.published' },
    { subjectType: 'FACILITATION_REQUEST', subjectId: labReq.id, actorId: facilitator.id, action: 'request.assigned' },
    { subjectType: 'FACILITATION_REQUEST', subjectId: labReq.id, actorId: facilitator.id, action: 'match.suggested', detail: { provider: techSupply.displayName } },
    { subjectType: 'FACILITATION_REQUEST', subjectId: labReq.id, actorId: techSupply.userId, action: 'proposal.submitted', detail: { provider: techSupply.displayName } },
  ] });
  await prisma.facilitationRequest.create({ data: {
    title: 'Software partner for soil-lab companion app', description: 'We need an Android developer to turn our prototype app into a field-ready product that works offline and syncs readings.',
    partnerType: 'TECHNICAL', serviceCategories: ['SOFTWARE_DEVELOPMENT'], budgetMin: '8000.00', budgetMax: '15000.00', timeline: '4 months', country: 'Kenya', status: 'OPEN', ownerId: amina.id, innovationId: soil.id,
  } });
  await prisma.innovationSupportRequest.create({ data: { innovationId: soil.id, fromUserId: (await prisma.user.findUniqueOrThrow({ where: { email: 'mentor@givora.dev' } })).id, type: 'MENTORSHIP', message: 'I mentor hardware founders through certification and manufacturing. Happy to do monthly calls for six months.' } });

  // ── Partnership ──
  await prisma.partnership.create({ data: { title: 'CSR sponsorship for the Lakeside lab', message: 'Northwind would like to discuss sponsoring part of the lab equipment through our employee-giving programme.', fromUserId: biz.id, toUserId: school.id, toOrgId: lakeside.id, projectId: lab.id } });

  // ── Plans (example tiers; all prices are configurable in the admin console) ──
  await prisma.subscriptionPlan.createMany({ data: [
    { code: 'ngo-starter', name: 'Starter', audience: 'NGO', priceCents: 0, features: ['Organization profile', 'Up to 2 active campaigns', 'Basic dashboard'], limits: { activeCampaigns: 2, teamMembers: 2 }, sortOrder: 1 },
    { code: 'ngo-professional', name: 'Professional', audience: 'NGO', priceCents: 4900, features: ['Unlimited campaigns', 'Donor management', 'Advanced reporting', 'Up to 10 team members', 'Branded campaign pages'], limits: { teamMembers: 10 }, sortOrder: 2 },
    { code: 'ngo-enterprise', name: 'Enterprise', audience: 'NGO', priceCents: 0, features: ['Custom pricing', 'Custom branding', 'Departments', 'API access', 'Dedicated support', 'Custom reports'], sortOrder: 3 },
    { code: 'provider-premium', name: 'Provider Premium', audience: 'SERVICE_PROVIDER', priceCents: 1900, features: ['Highlighted profile (labelled “Sponsored”)', 'Unlimited service listings', 'Proposal templates'], sortOrder: 1 },
  ] });

  // ── Sample covers: AI-generated images in apps/web/public/images/demo (scripts/images), labelled on the site ──
  const demoDir = join(__dirname, '../../web/public/images/demo');
  const cover = (slug: string) => (existsSync(join(demoDir, `${slug}.sample.jpg`)) ? `/images/demo/${slug}.sample.jpg` : null);
  let covers = 0;
  for (const model of ['campaign', 'innovation', 'project'] as const) {
    const delegate = prisma[model] as unknown as { findMany: (a: object) => Promise<Array<{ id: string; slug: string }>>; update: (a: object) => Promise<unknown> };
    for (const r of await delegate.findMany({ where: { isDemo: true }, select: { id: true, slug: true } })) {
      const url = cover(r.slug);
      if (url) { await delegate.update({ where: { id: r.id }, data: { coverUrl: url } }); covers++; }
    }
  }
  console.log(`Sample covers attached: ${covers}`);
  console.log(`Seeded demo data. Password for every account: ${PASSWORD}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
