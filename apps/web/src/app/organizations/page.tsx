'use client';

import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { OrgCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { ORG_TYPES } from '@/lib/categories';

export default function Organizations() {
  return (
    <>
      <PageHeader eyebrow="Partnerships" title="Organizations"
        body="NGOs, schools, companies, foundations and public bodies on Givora."
        actions={<Link href="/organizations/new" className="btn-primary hover:no-underline">Register an organization</Link>} />
      <Directory crumb="Organizations" noun="organizations" endpoint="/organizations" placeholder="Search organizations" cols={4}
        filters={[{ key: 'type', label: 'Type', options: ORG_TYPES }, { key: 'verified', label: 'Verification', options: [['true', 'Verified only']] }]}
        render={(o) => <OrgCard o={o} />}
        empty={<Empty title="No organizations match" />} />
    </>
  );
}
