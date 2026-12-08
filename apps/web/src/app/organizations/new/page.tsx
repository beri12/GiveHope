'use client';

import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/auth';
import { Loading, PageHeader } from '@/components/ui';
import { OrgForm } from '@/components/OrgForm';

export default function NewOrganization() {
  const { user, ready, refresh } = useRequireAuth();
  const router = useRouter();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Organizations" title="Create an organization profile" body="NGOs, schools, companies, foundations and community groups can run fundraisers and projects as a team, publish opportunities once verified, and receive partnership requests." />
      <div className="container max-w-3xl py-8">
        <OrgForm onSaved={async (o) => { await refresh(); router.push(`/dashboard/organizations/${o.slug}?created=1`); }} />
        <p className="mt-6 text-xs text-muted">A new organization starts unverified. Request verification from its dashboard; a reviewer checks your registration documents before the verified badge is shown.</p>
      </div>
    </>
  );
}
