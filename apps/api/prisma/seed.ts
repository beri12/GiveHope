import { PrismaClient, Category, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const days = (n: number) => new Date(Date.now() + n * 864e5);

const campaigns: Array<{
  title: string; category: Category; org: string; location: string; region: string;
  raised: number; goal: number; supporters: number; daysLeft: number; verified: boolean; summary: string;
}> = [
  { title: 'Help Amara get life-saving heart surgery', category: 'MEDICAL', org: 'Ngozi Okafor', location: 'Houston, TX', region: 'United States', raised: 38420, goal: 50000, supporters: 612, daysLeft: 12, verified: true, summary: 'Amara is seven and needs open-heart surgery this spring. Insurance covers part of it; the rest is on us.' },
  { title: 'Rebuild the Riverside Community Garden', category: 'COMMUNITY', org: 'Jordan Lee', location: 'Portland, OR', region: 'United States', raised: 12850, goal: 20000, supporters: 214, daysLeft: 21, verified: false, summary: 'A winter storm flattened the beds and greenhouse that feed 40 families each summer.' },
  { title: 'Scholarships for first-generation engineers', category: 'EDUCATION', org: 'Priya Raman', location: 'Austin, TX', region: 'United States', raised: 46200, goal: 60000, supporters: 388, daysLeft: 30, verified: true, summary: 'Ten full-year scholarships for students who are the first in their families to attend college.' },
  { title: 'Emergency relief for flooded families in Valencia', category: 'EMERGENCY', org: 'Lucía Martín', location: 'Valencia, Spain', region: 'Europe', raised: 91300, goal: 100000, supporters: 2140, daysLeft: 5, verified: true, summary: 'Food, clean water and temporary housing for 300 households displaced by the floods.' },
  { title: 'A second-chance shelter for senior dogs', category: 'ANIMALS', org: 'Paws & Patience Rescue', location: 'Denver, CO', region: 'United States', raised: 8740, goal: 15000, supporters: 167, daysLeft: 40, verified: false, summary: 'Older dogs are the last to be adopted. We are building a quiet space where they can wait comfortably.' },
  { title: 'Plant 10,000 trees along the Tana River', category: 'ENVIRONMENT', org: 'GreenBelt Youth', location: 'Garissa, Kenya', region: 'Africa', raised: 27500, goal: 40000, supporters: 503, daysLeft: 18, verified: true, summary: 'Local students will plant and care for native trees to slow erosion and restore the riverbank.' },
  { title: 'Help the Nguyen family after the house fire', category: 'FAMILY', org: 'Thao Nguyen', location: 'San Jose, CA', region: 'United States', raised: 19900, goal: 25000, supporters: 341, daysLeft: 9, verified: false, summary: 'The family of five lost everything in a kitchen fire. Funds cover rent, clothes and school supplies.' },
  { title: "Open Mama Rosa's bakery in our neighborhood", category: 'BUSINESS', org: 'Rosa Alvarez', location: 'Chicago, IL', region: 'United States', raised: 6200, goal: 30000, supporters: 88, daysLeft: 45, verified: false, summary: 'Three generations of recipes, one small storefront. Help us buy the oven and open our doors.' },
  { title: 'Clean water for 12 villages in Malawi', category: 'NONPROFIT', org: 'WellSpring Trust', location: 'Lilongwe, Malawi', region: 'Africa', raised: 72400, goal: 80000, supporters: 1290, daysLeft: 14, verified: true, summary: 'Each borehole serves around 500 people and is maintained by a trained local committee.' },
  { title: 'Legal aid for tenants facing eviction', category: 'SOCIAL_CAUSES', org: 'Tenant Voice Collective', location: 'Brooklyn, NY', region: 'United States', raised: 15600, goal: 35000, supporters: 276, daysLeft: 26, verified: false, summary: "Free representation in housing court for families who can't afford a lawyer." },
];

async function main() {
  await prisma.donation.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Password123!', 10);
  await prisma.user.create({ data: { email: 'admin@givehope.dev', name: 'Admin', passwordHash, role: Role.ADMIN } });

  const users = new Map<string, string>();
  for (const c of campaigns) {
    if (users.has(c.org)) continue;
    const email = c.org === 'Jordan Lee' ? 'jordan@givehope.dev' : `${slugify(c.org)}@givehope.dev`;
    const u = await prisma.user.create({ data: { email, name: c.org, passwordHash } });
    users.set(c.org, u.id);
  }

  for (const [i, c] of campaigns.entries()) {
    const story = [
      c.summary,
      `We started this fundraiser after talking with the people closest to the situation. Every dollar raised goes to ${c.org}, and we will post receipts and updates here as funds are spent.`,
      "If you can't give, sharing this page with a few friends helps just as much. Thank you for reading and for being part of this.",
    ].join('\n\n');
    const campaign = await prisma.campaign.create({
      data: {
        slug: slugify(c.title), title: c.title, summary: c.summary, story, category: c.category,
        location: c.location, region: c.region, goalCents: c.goal * 100, raisedCents: c.raised * 100,
        supporterCount: c.supporters, verified: c.verified, endsAt: days(c.daysLeft),
        organizerId: users.get(c.org)!, createdAt: days(-(60 - i * 5)),
      },
    });
    const donors: Array<[string, number, string]> = [
      ['Sofia R.', 100, 'Sending love from Seattle.'], ['Anonymous', 25, 'Hope this helps.'],
      ['Marcus T.', 250, "We're all rooting for you."], ['Hannah K.', 50, 'Shared with my running club!'], ['Leo M.', 40, 'Keep going.'],
    ];
    for (const [j, [name, amt, msg]] of donors.entries()) {
      await prisma.donation.create({
        data: {
          campaignId: campaign.id, amountCents: amt * 100, donorName: name, donorEmail: `donor${j}@example.com`,
          anonymous: name === 'Anonymous', message: msg, status: 'SUCCEEDED', createdAt: new Date(Date.now() - (j + 1) * 36e5),
        },
      });
    }
  }
  console.log('Seeded', campaigns.length, 'campaigns');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
