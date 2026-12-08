'use client';

import { useApi } from '@/lib/hooks';
import { money, timeAgo } from '@/lib/format';
import { Card, ErrorState, Loading, Stat } from '@/components/ui';

/** Counts come straight from the database; demo and sandbox figures are labelled separately. */
export function Overview({ go }: { go: (tab: string) => void }) {
  const a = useApi<any>('/admin/analytics');
  if (a.loading) return <Loading />;
  if (a.error) return <ErrorState error={a.error} onRetry={a.reload} />;
  const d = a.data;
  const q = d.queues;
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Campaigns awaiting review', q.pendingCampaigns, 'moderation'],
          ['Verification requests', q.pendingVerifications, 'verification'],
          ['Withdrawals to process', q.pendingWithdrawals, 'finance'],
          ['Open reports', q.openReports, 'reports'],
        ].map(([l, v, t]) => (
          <button key={l as string} onClick={() => go(t as string)} className="rounded-2xl border border-line p-5 text-left hover:border-ink">
            <p className="text-3xl font-black">{v as number}</p><p className="text-sm font-bold text-muted">{l as string}</p>
          </button>
        ))}
      </div>
      <div>
        <h2 className="mb-3 text-lg font-black">Money</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Confirmed by a live payment provider" value={money(d.money.liveProviderConfirmedCents)} hint="The only figure suitable for financial reporting" />
          <Stat label="Sandbox payments (no money moved)" value={money(d.money.sandboxConfirmedCents)} />
          <Stat label="Sum of campaign totals" value={money(d.money.campaignTotalsCents)} hint="Includes demo data. Not a financial figure." />
          <Stat label="Subscription invoices paid" value={money(d.money.subscriptionRevenuePaidCents)} />
        </div>
        <p className="mt-2 text-xs text-muted">Totals mix currencies and are shown in USD format for orientation only.</p>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-black">Platform</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Members" value={d.users.total} hint={`${d.users.activeLast30Days} active in the last 30 days`} />
          <Stat label="Organizations" value={d.organizations.total} hint={`${d.organizations.verified} verified`} />
          <Stat label="Campaigns" value={d.campaigns.total} hint={`${d.campaigns.demo} are demo content`} />
          <Stat label="Confirmed donations" value={d.money.confirmedDonationCount} />
          <Stat label="Published ideas" value={d.innovations.published} />
          <Stat label="Published projects" value={d.projects.published} />
          <Stat label="Published opportunities" value={d.opportunities.published} />
          <Stat label="Partner requests" value={d.facilitation.requests} hint={`${d.facilitation.introductions} introductions · ${d.facilitation.completedCollaborations} completed collaborations`} />
        </div>
      </div>
      <Card><p className="text-xs text-muted">Generated {timeAgo(d.generatedAt)} from live database counts. Demo content is clearly flagged in the database and in the interface.</p></Card>
    </div>
  );
}
