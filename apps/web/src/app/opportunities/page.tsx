'use client';

import { Directory } from '@/components/Directory';
import { OpportunityCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { OPPORTUNITY_TYPES } from '@/lib/categories';

export default function Opportunities() {
  return (
    <>
      <PageHeader eyebrow="Funding discovery" title="Funding opportunities"
        body={<>Grants, accelerators, fellowships, challenges and programmes. Each listing links to its original source — <b>always confirm details with the provider before applying.</b></>} />
      <Directory crumb="Opportunities" noun="opportunities" endpoint="/opportunities" placeholder="Search by title, provider or keyword"
        filters={[
          { key: 'type', label: 'Type', options: OPPORTUNITY_TYPES },
          { key: 'status', label: 'Status', options: [['open', 'Open'], ['closed', 'Closed'], ['all', 'All']] },
          { key: 'applicant', label: 'For', options: ['NGO', 'Startup', 'Researcher', 'Individual', 'Community organization', 'Research team'].map((a) => [a, a]) },
          { key: 'country', label: 'Country', options: ['Global', 'Kenya', 'Uganda', 'Tanzania', 'Malawi', 'Ghana', 'Nigeria', 'India', 'Colombia'].map((a) => [a, a]) },
        ]}
        sorts={[['deadline', 'Deadline soonest'], ['recent', 'Newest'], ['amount', 'Largest amount']]}
        render={(o) => <OpportunityCard o={o} />}
        empty={<Empty title="No opportunities match" body="Try another type or include closed opportunities." />} />
    </>
  );
}
