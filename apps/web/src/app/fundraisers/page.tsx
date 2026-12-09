'use client';

import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { CampaignCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { CATEGORIES } from '@/lib/categories';

export default function Fundraisers() {
  return (
    <>
      <PageHeader eyebrow="Fundraising" title="Fundraising campaigns"
        body="Support people, communities and organizations. Donations only count once the payment provider confirms them."
        actions={<Link href="/create" className="btn-primary hover:no-underline">Start a fundraiser</Link>} />
      <Directory crumb="Fundraisers" noun="campaigns" endpoint="/campaigns" placeholder="Search fundraisers by name, cause or place"
        filters={[
          { key: 'category', label: 'Category', options: CATEGORIES.map((c) => [c.key, c.label]) },
          { key: 'region', label: 'Region', options: ['United States', 'Europe', 'Africa', 'Asia', 'Latin America'].map((r) => [r, r]) },
          { key: 'verified', label: 'Verification', options: [['true', 'Verified only']] },
        ]}
        sorts={[['trending', 'Trending'], ['recent', 'Newest'], ['closing_soon', 'Closing soon'], ['funded', 'Most funded'], ['close', 'Close to goal']]}
        render={(c) => <CampaignCard c={c} />}
        empty={<Empty title="No fundraisers match" body="Try fewer filters, or start one yourself." action={<Link href="/create" className="btn-primary">Start a fundraiser</Link>} />} />
    </>
  );
}
