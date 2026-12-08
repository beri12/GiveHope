'use client';

import { useRequireAuth } from '@/lib/auth';
import { Loading, PageHeader } from '@/components/ui';
import { InnovationWizard } from '@/components/InnovationWizard';

export default function SubmitIdea() {
  const { user, ready } = useRequireAuth();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Innovation Hub" title="Submit an idea" body="Eleven short steps. Your draft is saved as you go, and nothing is public until a moderator approves it." />
      <InnovationWizard />
    </>
  );
}
