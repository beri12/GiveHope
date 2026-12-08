'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, Circle, FileText, MapPin } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { Cover } from '@/components/campaign/Cover';
import { Card, DemoBadge, ErrorState, Loading, Progress, StatusBadge, Tag, VerificationBadge } from '@/components/ui';
import { Comments, FollowButton, ReportButton, ShareButtons } from '@/components/social';
import { ManagerBanner, OfferForm, Section } from '@/components/Detail';
import { INTEREST_TYPES } from '@/lib/categories';
import { decimal, humanize, shortDate } from '@/lib/format';

export default function ProjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { data: p, error, loading, reload } = useApi<any>(`/projects/${slug}`);
  if (loading) return <Loading />;
  if (error || !p) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const f = p.funding;
  const cur = p.currency;

  return (
    <div className="container py-10">
      {p.canManage && <ManagerBanner status={p.status} note={p.moderationNote} editHref={`/dashboard/projects/${p.id}`} />}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <article>
          <div className="flex flex-wrap gap-2"><DemoBadge show={p.isDemo} /><StatusBadge status="IN_PROGRESS" label={humanize(p.stage)} /><Tag>{humanize(p.category)}</Tag></div>
          <h1 className="mt-3 text-[clamp(28px,4vw,42px)] font-black leading-tight">{p.title}</h1>
          <p className="mt-2 flex items-center gap-1 text-sm font-bold text-muted"><MapPin className="h-4 w-4" />{p.location ?? p.country}
            {p.organization && <> · <Link href={`/organizations/${p.organization.slug}`}>{p.organization.name}</Link> <VerificationBadge status={p.organization.verificationStatus} compact /></>}</p>
          <p className="mt-4 text-lg text-body">{p.summary}</p>
          <div className="mt-6 aspect-[16/8] overflow-hidden rounded-3xl"><Cover src={p.coverUrl} alt={p.title} kind="project" label={humanize(p.category)} /></div>
          {p.innovation && <p className="mt-3 text-sm">Grew out of the idea <Link href={`/innovations/${p.innovation.slug}`} className="font-bold">{p.innovation.title}</Link>.</p>}

          {p.problem && <Section title="The problem"><p className="whitespace-pre-line text-body">{p.problem}</p></Section>}
          {p.objectives && <Section title="Objectives"><p className="whitespace-pre-line text-body">{p.objectives}</p></Section>}
          {p.description && <Section title="About the project"><p className="whitespace-pre-line text-body">{p.description}</p></Section>}
          {(p.targetBeneficiaries || p.expectedResults) && (
            <Section title="Beneficiaries & expected results">
              {p.targetBeneficiaries && <p className="text-body"><b>Who benefits:</b> {p.targetBeneficiaries}</p>}
              {p.expectedResults && <p className="mt-2 text-body"><b>Expected results:</b> {p.expectedResults}</p>}
              {p.indicators && <p className="mt-2 text-body"><b>How we’ll measure it:</b> {p.indicators}</p>}
            </Section>
          )}

          {p.budgetItems?.length > 0 && (
            <Section title="Budget">
              <table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs uppercase text-muted"><th className="py-2">Item</th><th>Category</th><th className="text-right">Amount</th></tr></thead>
                <tbody>{p.budgetItems.map((b: any) => <tr key={b.id} className="border-b border-line"><td className="py-2 font-bold">{b.description}</td><td className="text-muted">{humanize(b.category)}</td><td className="text-right font-bold">{decimal(b.amount, cur)}</td></tr>)}</tbody>
                <tfoot><tr><td className="py-2 font-black" colSpan={2}>Total</td><td className="text-right font-black">{decimal(p.totalBudget, cur)}</td></tr></tfoot></table>
            </Section>
          )}

          {p.milestones?.length > 0 && (
            <Section title="Milestones">
              <ol className="space-y-3">{p.milestones.map((m: any) => (
                <li key={m.id} className="flex gap-3">{m.status === 'COMPLETED' ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" /> : <Circle className="mt-0.5 h-5 w-5 text-muted" />}
                  <div><p className="font-black">{m.title} <StatusBadge status={m.status} /></p><p className="text-xs text-muted">{m.dueDate && `Due ${shortDate(m.dueDate)}`}{m.budget && ` · Budget ${decimal(m.budget, cur)}`}</p></div></li>
              ))}</ol>
            </Section>
          )}

          {p.expenses?.length > 0 && (
            <Section title="Spending records">
              <p className="mb-3 text-sm text-muted">Reported by the project team. “Verified” means a reviewer checked the evidence.</p>
              <ul className="divide-y divide-line text-sm">{p.expenses.map((e: any) => <li key={e.id} className="flex justify-between gap-3 py-2"><span>{e.description} <span className="text-muted">· {shortDate(e.spentAt)}</span></span><span className="flex items-center gap-2 font-bold">{decimal(e.amount, cur)}<StatusBadge status={e.status} /></span></li>)}</ul>
            </Section>
          )}

          {p.updates?.length > 0 && <Section title="Updates & impact reports"><ol className="space-y-5">{p.updates.map((u: any) => <li key={u.id} className="border-l-2 border-green-500 pl-4"><p className="text-xs font-bold text-muted">{shortDate(u.createdAt)}{u.kind === 'IMPACT_REPORT' && ' · Impact report'}</p><p className="font-black">{u.title}</p><p className="whitespace-pre-line text-body">{u.body}</p></li>)}</ol></Section>}
          {p.documents?.length > 0 && <Section title="Documents"><ul className="space-y-1">{p.documents.map((d: any) => <li key={d.id}><a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold"><FileText className="h-4 w-4" />{d.name}</a></li>)}</ul></Section>}
          <Section title="Discussion"><Comments subjectType="PROJECT" subjectId={p.id} /></Section>
          <ReportButton subjectType="PROJECT" subjectId={p.id} />
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="shadow-card">
            <div className="flex items-center justify-between"><p className="text-xs font-black uppercase text-muted">Funding</p><StatusBadge status={f.fundingStatus} /></div>
            {f.fundingStatus === 'BUDGET_NOT_SET' ? <p className="mt-3 text-sm text-muted">The team hasn’t published a budget yet.</p> : (
              <>
                <p className="mt-2"><span className="text-3xl font-black">{decimal(f.received, cur)}</span> <span className="text-muted">of {decimal(f.totalBudget, cur)}</span></p>
                <Progress pct={f.pct} className="mt-3 h-2.5" />
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-muted">Funding gap</dt><dd className="text-right font-black">{decimal(f.gap, cur)}</dd>
                  <dt className="text-muted">Pledged (not received)</dt><dd className="text-right font-bold">{decimal(f.pledged, cur)}</dd>
                  <dt className="text-muted">Confirmed by reviewers</dt><dd className="text-right font-bold">{decimal(f.verifiedReceived, cur)}</dd>
                  {Number(f.receivedViaCampaign) > 0 && <><dt className="text-muted">Via linked fundraiser</dt><dd className="text-right font-bold">{decimal(f.receivedViaCampaign, cur)}</dd></>}
                </dl>
              </>
            )}
            {p.campaign?.status === 'ACTIVE' && <Link href={`/campaigns/${p.campaign.slug}/donate`} className="btn-primary mt-5 w-full hover:no-underline">Donate via fundraiser</Link>}
            {p.fundingSources?.length > 0 && <details className="mt-4 text-sm"><summary className="cursor-pointer font-bold">Funding sources ({p.fundingSources.length})</summary>
              <ul className="mt-2 space-y-1">{p.fundingSources.map((s: any) => <li key={s.id} className="flex justify-between gap-2"><span>{s.name} <span className="text-muted">· {humanize(s.type)}</span></span><span className="font-bold">{decimal(s.amount, cur)} <StatusBadge status={s.status} /></span></li>)}</ul></details>}
            <div className="mt-4"><FollowButton subjectType="PROJECT" subjectId={p.id} /></div>
          </Card>
          {p.requiredPartners?.length > 0 && <Card><p className="text-xs font-black uppercase text-muted">Partners needed</p><div className="mt-2 flex flex-wrap gap-1.5">{p.requiredPartners.map((r: string) => <Tag key={r}>{humanize(r)}</Tag>)}{p.requiredSkills?.map((r: string) => <Tag key={r}>{r}</Tag>)}</div></Card>}
          {user?.id !== p.ownerId && p.status === 'PUBLISHED' && (
            <Card><h2 className="mb-3 font-black">Get involved</h2>
              <OfferForm endpoint={`/projects/${p.id}/interest`} types={INTEREST_TYPES} cta="Express interest" intro="Fund, partner, offer services or volunteer. The project team will respond in their dashboard." done="Sent. The project team has been notified." />
            </Card>
          )}
          <Card><p className="mb-2 text-sm font-black">Share</p><ShareButtons title={p.title} /></Card>
          {p.isDemo && <p className="text-xs font-bold text-amber-800">Demo project: names, figures and funders are fictional.</p>}
          <p className="text-xs text-muted">Amounts are in {cur.toUpperCase()}.</p>
        </aside>
      </div>
    </div>
  );
}
