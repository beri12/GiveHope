import type { Campaign, CampaignQuery, CategoryKey, MyDonation, Paged, PublicDonation, User } from './types';

/** Offline data used when the API is unreachable, so the UI works standalone. */
const rows: Array<[string, CategoryKey, string, string, string, number, number, number, number, boolean, string]> = [
  ['Help Amara get life-saving heart surgery', 'MEDICAL', 'Ngozi Okafor', 'Houston, TX', 'United States', 38420, 50000, 612, 12, true, 'Amara is seven and needs open-heart surgery this spring. Insurance covers part of it; the rest is on us.'],
  ['Rebuild the Riverside Community Garden', 'COMMUNITY', 'Jordan Lee', 'Portland, OR', 'United States', 12850, 20000, 214, 21, false, 'A winter storm flattened the beds and greenhouse that feed 40 families each summer.'],
  ['Scholarships for first-generation engineers', 'EDUCATION', 'Priya Raman', 'Austin, TX', 'United States', 46200, 60000, 388, 30, true, 'Ten full-year scholarships for students who are the first in their families to attend college.'],
  ['Emergency relief for flooded families in Valencia', 'EMERGENCY', 'Lucía Martín', 'Valencia, Spain', 'Europe', 91300, 100000, 2140, 5, true, 'Food, clean water and temporary housing for 300 households displaced by the floods.'],
  ['A second-chance shelter for senior dogs', 'ANIMALS', 'Paws & Patience Rescue', 'Denver, CO', 'United States', 8740, 15000, 167, 40, false, 'Older dogs are the last to be adopted. We are building a quiet space where they can wait comfortably.'],
  ['Plant 10,000 trees along the Tana River', 'ENVIRONMENT', 'GreenBelt Youth', 'Garissa, Kenya', 'Africa', 27500, 40000, 503, 18, true, 'Local students will plant and care for native trees to slow erosion and restore the riverbank.'],
  ['Help the Nguyen family after the house fire', 'FAMILY', 'Thao Nguyen', 'San Jose, CA', 'United States', 19900, 25000, 341, 9, false, 'The family of five lost everything in a kitchen fire. Funds cover rent, clothes and school supplies.'],
  ["Open Mama Rosa's bakery in our neighborhood", 'BUSINESS', 'Rosa Alvarez', 'Chicago, IL', 'United States', 6200, 30000, 88, 45, false, 'Three generations of recipes, one small storefront. Help us buy the oven and open our doors.'],
  ['Clean water for 12 villages in Malawi', 'NONPROFIT', 'WellSpring Trust', 'Lilongwe, Malawi', 'Africa', 72400, 80000, 1290, 14, true, 'Each borehole serves around 500 people and is maintained by a trained local committee.'],
  ['Legal aid for tenants facing eviction', 'SOCIAL_CAUSES', 'Tenant Voice Collective', 'Brooklyn, NY', 'United States', 15600, 35000, 276, 26, false, "Free representation in housing court for families who can't afford a lawyer."],
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export const MOCK_CAMPAIGNS: Campaign[] = rows.map(([title, category, org, location, region, raised, goal, supporters, days, verified, summary], i) => ({
  id: `c${i + 1}`,
  slug: slugify(title),
  title, category, location, region, summary, verified,
  story: [summary,
    `We started this fundraiser after talking with the people closest to the situation. Every dollar raised goes to ${org}, and we will post receipts and updates here as funds are spent.`,
    "If you can't give, sharing this page with a few friends helps just as much. Thank you for reading and for being part of this."].join('\n\n'),
  goalCents: goal * 100, raisedCents: raised * 100, supporterCount: supporters, shareCount: Math.round(supporters * 1.6),
  coverUrl: null, videoUrl: null, gallery: [], status: 'ACTIVE',
  pct: Math.round((raised / goal) * 100), daysLeft: days,
  createdAt: new Date(Date.now() - (60 - i * 5) * 864e5).toISOString(),
  organizer: { id: `u${i + 1}`, name: org, avatarUrl: null },
}));

export function mockList(q: CampaignQuery): Paged<Campaign> {
  const term = q.q?.trim().toLowerCase();
  let items = MOCK_CAMPAIGNS.filter((c) =>
    (!q.category || c.category === q.category) &&
    (!q.region || q.region === 'Anywhere' || c.region === q.region) &&
    (!term || [c.title, c.summary, c.location, c.organizer?.name].join(' ').toLowerCase().includes(term)));
  const sorters: Record<string, (a: Campaign, b: Campaign) => number> = {
    trending: (a, b) => b.supporterCount - a.supporterCount,
    recent: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
    funded: (a, b) => b.raisedCents - a.raisedCents,
    close: (a, b) => b.pct - a.pct,
  };
  items = items.sort(sorters[q.sort ?? 'trending']);
  const page = q.page ?? 1, pageSize = q.pageSize ?? 12;
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
}

export const MOCK_DONATIONS: PublicDonation[] = [
  ['Sofia R.', 100, 'Sending love from Seattle.'], ['Anonymous', 25, 'Hope this helps.'],
  ["Marcus T.", 250, "We're all rooting for you."], ['Hannah K.', 50, 'Shared with my running club!'], ['Leo M.', 40, 'Keep going.'],
].map(([n, a, m], i) => ({ id: `d${i}`, donorName: n as string, amountCents: (a as number) * 100, message: m as string, createdAt: new Date(Date.now() - (i + 1) * 36e5 * (i + 1)).toISOString() }));

export const MOCK_USER: User = {
  id: 'u2', email: 'jordan@givehope.dev', name: 'Jordan Lee', role: 'USER', createdAt: '2024-03-02T00:00:00Z',
  stats: { raisedCents: 1285000, supporters: 214, shares: 1096, activeCampaigns: 1 },
};

export const MOCK_MY_DONATIONS: MyDonation[] = [
  [3, 50, '2026-11-28'], [8, 100, '2026-10-12'], [4, 25, '2026-09-03'], [0, 75, '2026-08-19'],
].map(([i, a, d], k) => ({ id: `md${k}`, amountCents: (a as number) * 100, createdAt: d as string, campaign: { title: MOCK_CAMPAIGNS[i as number].title, slug: MOCK_CAMPAIGNS[i as number].slug } }));
