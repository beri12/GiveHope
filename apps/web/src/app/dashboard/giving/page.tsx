'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { money, shortDate } from '@/lib/format';
import { Empty, ErrorState, Loading, PageHeader, Stat, StatusBadge } from '@/components/ui';

export default function MyGiving() {
  const { user, ready } = useRequireAuth();
  const d = useApi<any[]>(user ? '/donations/mine' : null);
  const follows = useApi<any[]>(user ? '/follows/mine' : null);
  if (!ready || !user) return <Loading />;
  const byCur = new Map<string, number>();
  d.data?.forEach((x) => byCur.set(x.currency, (byCur.get(x.currency) ?? 0) + x.amountCents - x.refundedCents));
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="My giving" body="Your confirmed donations and receipts, and the work you follow." />
      <div className="container space-y-8 py-8">
        {d.loading ? <Loading /> : d.error ? <ErrorState error={d.error} onRetry={d.reload} /> : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Donations" value={d.data?.length ?? 0} />
              <Stat label="Total given (after refunds)" value={byCur.size ? [...byCur].map(([c, v]) => money(v, c, { exact: true })).join(' · ') : '—'} />
              <Stat label="Following" value={follows.data?.length ?? 0} />
            </div>
            {!d.data?.length ? <Empty title="No donations yet" body="When you support a fundraiser, your receipt appears here." action={<Link href="/fundraisers" className="btn-primary hover:no-underline">Browse fundraisers</Link>} /> : (
              <div className="overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-surface text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Fundraiser</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Receipt</th></tr></thead>
                  <tbody className="divide-y divide-line">{d.data.map((x) => (
                    <tr key={x.id}>
                      <td className="p-3"><Link href={`/campaigns/${x.campaign.slug}`} className="font-bold">{x.campaign.title}</Link></td>
                      <td className="p-3">{money(x.amountCents, x.currency, { exact: true })}{x.tipCents > 0 && <span className="block text-xs text-muted">+ {money(x.tipCents, x.currency, { exact: true })} tip to Givora</span>}</td>
                      <td className="p-3"><StatusBadge status={x.status} /></td>
                      <td className="p-3">{shortDate(x.createdAt)}</td>
                      <td className="p-3">{x.payment ? <Link href={`/receipts/${x.payment.id}`} className="font-bold">{x.receiptNumber ?? 'View'}</Link> : <span className="text-muted">Demo record</span>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-muted">Whether a donation is tax-deductible depends on the recipient and your country. Givora receipts are payment confirmations, not tax certificates.</p>
          </>
        )}
        {(follows.data?.length ?? 0) > 0 && (
          <div>
            <h2 className="mb-3 text-lg font-black">Following</h2>
            <ul className="flex flex-wrap gap-2">{follows.data!.map((f) => <li key={f.id}>{f.subject?.href ? <Link href={f.subject.href} className="chip border-line text-ink hover:no-underline">{f.subject.name}</Link> : <span className="chip border-line">{f.subjectType.toLowerCase()}</span>}</li>)}</ul>
          </div>
        )}
      </div>
    </>
  );
}
