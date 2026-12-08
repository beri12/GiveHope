'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AlertTriangle, Bookmark, BookmarkCheck, CalendarClock, ExternalLink } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { Card, DemoBadge, ErrorState, InlineError, Loading, StatusBadge, Tag, VerificationBadge } from '@/components/ui';
import { ReportButton, ShareButtons } from '@/components/social';
import { Section } from '@/components/Detail';
import { daysUntil, decimal, humanize, shortDate } from '@/lib/format';
import { INFO_ONLY_TYPES } from '@/lib/categories';

export default function OpportunityPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { data: o, error, loading, reload } = useApi<any>(`/opportunities/${slug}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (loading) return <Loading />;
  if (error || !o) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const d = daysUntil(o.deadline);
  const closed = d !== null && d < 0;
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); setErr(null); try { await fn(); await reload(); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); } };

  return (
    <div className="container py-10">
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <article>
          <div className="flex flex-wrap gap-2"><StatusBadge status="PENDING" label={humanize(o.type)} /><DemoBadge show={o.isDemo} />{closed && <StatusBadge status="REJECTED" label="Closed" />}</div>
          <h1 className="mt-3 text-[clamp(28px,4vw,42px)] font-black leading-tight">{o.title}</h1>
          <p className="mt-2 font-bold text-muted">{o.providerOrg ? <Link href={`/organizations/${o.providerOrg.slug}`}>{o.providerName}</Link> : o.providerName} {o.providerOrg && <VerificationBadge status={o.providerOrg.verificationStatus} compact />}</p>
          {INFO_ONLY_TYPES.includes(o.type) && <p className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800"><AlertTriangle className="h-4 w-4 shrink-0" />Information only. Givora does not offer, sell or process investments. Any investment happens directly with the provider under applicable law.</p>}
          {o.isDemo && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">This is a fictional demonstration listing. It is not a real opportunity.</p>}
          <Section title="Overview"><p className="whitespace-pre-line text-body">{o.description}</p></Section>
          {o.eligibility && <Section title="Eligibility"><p className="whitespace-pre-line text-body">{o.eligibility}</p></Section>}
          {o.requiredDocuments?.length > 0 && <Section title="Documents you’ll need"><ul className="list-inside list-disc text-body">{o.requiredDocuments.map((r: string) => <li key={r}>{r}</li>)}</ul></Section>}
          {o.terms && <Section title="Terms"><p className="whitespace-pre-line text-sm text-body">{o.terms}</p></Section>}
          <Section title="Source">
            {o.sourceUrl ? <p className="text-sm">Information taken from <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold">{new URL(o.sourceUrl).hostname} <ExternalLink className="inline h-3.5 w-3.5" /></a>{o.lastCheckedAt && <> · last checked {shortDate(o.lastCheckedAt)}</>}.</p> : <p className="text-sm">Published directly by {o.providerName}.</p>}
            <p className="mt-2 text-sm text-muted">Details can change. Always confirm the current terms and deadline with the provider before applying.</p>
          </Section>
          <ReportButton subjectType="OPPORTUNITY" subjectId={o.id} />
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="shadow-card">
            {(o.amountMin || o.amountMax) && <p className="text-2xl font-black">{o.amountMin && o.amountMax ? `${decimal(o.amountMin, o.currency)} – ${decimal(o.amountMax, o.currency)}` : `Up to ${decimal(o.amountMax ?? o.amountMin, o.currency)}`}</p>}
            {o.benefit && <p className="mt-1 text-sm text-body">{o.benefit}</p>}
            <p className={`mt-3 flex items-center gap-1.5 text-sm font-bold ${!closed && d !== null && d <= 10 ? 'text-error' : ''}`}><CalendarClock className="h-4 w-4" />{o.deadline ? (closed ? `Closed on ${shortDate(o.deadline)}` : `Deadline ${shortDate(o.deadline)} (${d} days)`) : 'Rolling deadline'}</p>
            <div className="mt-4 space-y-2 text-sm">
              {o.countries?.length > 0 && <p><b>Where:</b> {o.countries.join(', ')}</p>}
              {o.applicantTypes?.length > 0 && <p><b>Who can apply:</b> {o.applicantTypes.join(', ')}</p>}
              {o.sectors?.length > 0 && <div className="flex flex-wrap gap-1">{o.sectors.map((s: string) => <Tag key={s}>{s}</Tag>)}</div>}
              {o.stages?.length > 0 && <p><b>Stages:</b> {o.stages.map(humanize).join(', ')}</p>}
            </div>
            {o.applicationUrl && !closed && <a href={o.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-primary mt-5 w-full hover:no-underline">Apply on provider’s site <ExternalLink className="h-4 w-4" /></a>}
            {user ? (
              <div className="mt-3 space-y-2">
                <button className="btn-ghost w-full py-2.5 text-sm" disabled={busy} onClick={() => act(() => api.post(`/opportunities/${o.id}/save`))}>{o.saved ? <><BookmarkCheck className="h-4 w-4" />Saved</> : <><Bookmark className="h-4 w-4" />Save</>}</button>
                {o.application ? <Link href="/dashboard/opportunities" className="btn-dark w-full py-2.5 text-sm hover:no-underline">Tracking: {humanize(o.application.status)}</Link>
                  : <button className="btn-dark w-full py-2.5 text-sm" disabled={busy} onClick={() => act(() => api.post('/applications', { opportunityId: o.id, status: 'PREPARING' }))}>Track my application</button>}
              </div>
            ) : <p className="mt-3 text-center text-sm"><Link href="/auth" className="font-extrabold text-brand">Sign in</Link> to save and track applications.</p>}
            <InlineError msg={err} />
            {o.contactEmail && <p className="mt-4 text-xs text-muted">Questions: <a href={`mailto:${o.contactEmail}`}>{o.contactEmail}</a></p>}
          </Card>
          <Card><p className="mb-2 text-sm font-black">Share</p><ShareButtons title={o.title} /></Card>
        </aside>
      </div>
    </div>
  );
}
