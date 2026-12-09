'use client';

import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { InnovationCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { INNOVATION_CATEGORIES, INNOVATION_STAGES, SUPPORT_TYPES } from '@/lib/categories';

export default function Innovations() {
  return (
    <>
      <PageHeader eyebrow="Innovation Hub" title="Ideas worth supporting"
        body="Founders and researchers share what they’re building and the help they need. Confidential details stay private to the team."
        actions={<Link href="/innovations/new" className="btn-primary hover:no-underline">Submit an idea</Link>} />
      <Directory crumb="Innovations" noun="ideas" endpoint="/innovations" placeholder="Search ideas"
        filters={[
          { key: 'category', label: 'Sector', options: INNOVATION_CATEGORIES },
          { key: 'stage', label: 'Stage', options: INNOVATION_STAGES },
          { key: 'support', label: 'Support needed', options: SUPPORT_TYPES },
        ]}
        sorts={[['recent', 'Newest'], ['trending', 'Most supported']]}
        render={(i) => <InnovationCard i={i} />}
        empty={<Empty title="No ideas match" action={<Link href="/innovations/new" className="btn-primary">Submit an idea</Link>} />} />
    </>
  );
}
