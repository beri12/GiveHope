'use client';

import Link from 'next/link';
import { useRequireAuth } from '@/lib/auth';
import { humanize } from '@/lib/format';
import { Empty, Loading, PageHeader, VerificationBadge } from '@/components/ui';

export default function MyOrganizations() {
  const { user, ready } = useRequireAuth();
  if (!ready || !user) return <Loading />;
  const orgs = user.organizations ?? [];
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Organizations" body="Organizations you belong to." actions={<Link href="/organizations/new" className="btn-primary hover:no-underline">Create an organization</Link>} />
      <div className="container py-8">
        {!orgs.length ? <Empty title="You are not part of an organization yet" body="Create one, or ask an organization admin to add you using your account email." action={<Link href="/organizations/new" className="btn-primary hover:no-underline">Create an organization</Link>} /> : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{orgs.map((o) => (
            <li key={o.id}><Link href={`/dashboard/organizations/${o.slug}`} className="block rounded-2xl border border-line p-5 text-ink hover:border-ink hover:no-underline">
              <p className="font-extrabold">{o.name}</p><p className="text-sm text-muted">{humanize(o.type)} · your role: {humanize(o.memberRole)}</p><div className="mt-2"><VerificationBadge status={o.verificationStatus} /></div>
            </Link></li>
          ))}</ul>
        )}
      </div>
    </>
  );
}
