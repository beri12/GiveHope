'use client';

import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { ProviderCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { SERVICE_CATEGORIES } from '@/lib/categories';

export default function Providers() {
  return (
    <>
      <PageHeader eyebrow="Service providers" title="Service providers directory"
        body="Engineers, consultants, suppliers, trainers and mentors. Credentials are self-reported unless the profile shows a Verified badge."
        actions={<><Link href="/partners/request" className="btn-primary hover:no-underline">Ask a facilitator</Link><Link href="/dashboard/provider" className="btn-ghost hover:no-underline">List your services</Link></>} />
      <Directory crumb="Providers" noun="providers" endpoint="/providers" placeholder="Search by name, skill or service"
        filters={[
          { key: 'category', label: 'Service', options: SERVICE_CATEGORIES },
          { key: 'availability', label: 'Availability', options: ['AVAILABLE', 'LIMITED'] },
          { key: 'mentor', label: 'Mentors', options: [['true', 'Mentors only']] },
          { key: 'verified', label: 'Verification', options: [['true', 'Verified only']] },
        ]}
        render={(p) => <ProviderCard p={p} />}
        empty={<Empty title="No providers match" />} />
    </>
  );
}
