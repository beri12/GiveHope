'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { humanize, timeAgo } from '@/lib/format';
import { Card, Empty, ErrorState, Loading, PageHeader, StatusBadge } from '@/components/ui';

export default function MyIdeas() {
  const { user, ready } = useRequireAuth();
  const list = useApi<any[]>(user ? '/innovations/mine' : null);
  const offers = useApi<any[]>(user ? '/innovations/support/mine' : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Ideas" body="Ideas you have shared, and the support you have offered to others." actions={<Link href="/innovations/new" className="btn-primary hover:no-underline">Submit an idea</Link>} />
      <div className="container space-y-8 py-8">
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.length ? (
          <Empty title="No ideas yet" body="Describe a problem and your solution. You can keep an idea private, share a summary, or publish it in full." action={<Link href="/innovations/new" className="btn-primary hover:no-underline">Submit an idea</Link>} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.data.map((i) => (
              <Link key={i.id} href={`/dashboard/innovations/${i.id}`} className="block rounded-2xl border border-line p-5 text-ink hover:border-ink hover:no-underline">
                <div className="flex items-start justify-between gap-2"><p className="font-extrabold">{i.title}</p><StatusBadge status={i.status} /></div>
                <p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">{humanize(i.stage)} · {humanize(i.visibility)}</p>
                {i.status === 'DRAFT' && typeof i.draftStep === 'number' && <p className="mt-2 text-sm text-muted">Draft — continue from step {i.draftStep + 1}</p>}
                {i._count?.supportRequests > 0 && <p className="mt-2 text-sm font-bold text-brand">{i._count.supportRequests} new support offer{i._count.supportRequests > 1 ? 's' : ''}</p>}
                <p className="mt-2 text-xs text-muted">Updated {timeAgo(i.updatedAt)}</p>
              </Link>
            ))}
          </div>
        )}
        {(offers.data?.length ?? 0) > 0 && (
          <Card>
            <h2 className="mb-3 font-black">Support you have offered</h2>
            <ul className="divide-y divide-line">{offers.data!.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span><b>{humanize(o.type)}</b> for <Link href={`/innovations/${o.innovation.slug}`} className="font-bold">{o.innovation.title}</Link></span><StatusBadge status={o.status} />{o.responseNote && <p className="w-full text-xs text-muted">Reply: {o.responseNote}</p>}</li>)}</ul>
          </Card>
        )}
      </div>
    </>
  );
}
