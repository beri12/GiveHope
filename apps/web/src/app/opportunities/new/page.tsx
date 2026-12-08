'use client';

import { useRequireAuth } from '@/lib/auth';
import { Loading, PageHeader } from '@/components/ui';
import { OpportunityForm } from '@/components/OpportunityForm';

export default function NewOpportunity() {
  const { user, ready } = useRequireAuth();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Funding opportunities" title="List an opportunity" body="Only list real programmes, with accurate deadlines and the funder’s official link. Listings are reviewed before they appear." />
      <div className="container max-w-3xl py-8"><OpportunityForm /></div>
    </>
  );
}
