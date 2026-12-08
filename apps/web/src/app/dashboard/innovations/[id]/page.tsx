'use client';

import { useParams } from 'next/navigation';
import { useRequireAuth } from '@/lib/auth';
import { Loading, PageHeader } from '@/components/ui';
import { InnovationWizard } from '@/components/InnovationWizard';
import { InnovationInbox } from '@/components/dashboard/InnovationInbox';

export default function EditInnovation() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader title="Edit innovation" body="Changes to a published idea stay live; resubmission is only needed after a rejection." />
      <InnovationWizard id={id} />
      <InnovationInbox id={id} />
    </>
  );
}
