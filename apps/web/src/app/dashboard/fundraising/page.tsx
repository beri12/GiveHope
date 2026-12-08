'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { Empty, ErrorState, Loading, PageHeader, Progress, StatusBadge, VerificationBadge } from '@/components/ui';

export default function MyFundraisers() {
  const { user, ready } = useRequireAuth();
  const list = useApi<any[]>(user ? '/campaigns/mine' : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Your fundraisers" body="Campaigns you organise, or manage for an organization." actions={<Link href="/create" className="btn-primary hover:no-underline">Start a fundraiser</Link>} />
      <div className="container py-8">
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.length ? (
          <Empty title="No fundraisers yet" body="Raise money for a person, cause or community. Every fundraiser is reviewed before it goes live." action={<Link href="/create" className="btn-primary hover:no-underline">Start a fundraiser</Link>} />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Fundraiser</th><th className="p-3">Status</th><th className="p-3">Raised</th><th className="p-3">Supporters</th><th className="p-3">Verification</th><th className="p-3" /></tr></thead>
              <tbody className="divide-y divide-line">
                {list.data.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3"><p className="font-extrabold">{c.title}</p>{c.organization && <p className="text-xs text-muted">for {c.organization.name}</p>}</td>
                    <td className="p-3"><StatusBadge status={c.status} /></td>
                    <td className="p-3"><b>{money(c.raisedCents, c.currency)}</b> <span className="text-muted">/ {money(c.goalCents, c.currency)}</span><Progress pct={c.pct} className="mt-1 w-32" /></td>
                    <td className="p-3">{c.supporterCount}</td>
                    <td className="p-3"><VerificationBadge status={c.verificationStatus} compact /></td>
                    <td className="p-3 text-right"><Link href={`/dashboard/fundraising/${c.id}`} className="btn-ghost py-1.5 text-sm hover:no-underline">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
