'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { decimal, humanize, timeAgo } from '@/lib/format';
import { Card, Empty, InlineError, Loading, PageHeader, StatusBadge, Tabs } from '@/components/ui';

type Tab = 'partnerships' | 'requests' | 'collaborations' | 'proposals';
const STEP_LABEL: Record<string, string> = {
  DISCUSSION: 'Start discussion', PROPOSAL: 'Move to proposal', AGREEMENT_PENDING: 'Propose agreement', ACTIVE: 'Confirm partnership',
  COMPLETED: 'Mark completed', DECLINED: 'Decline', WITHDRAWN: 'Withdraw', INTRODUCED: 'Mark introduced',
};

export default function Partnerships() {
  const { user, ready } = useRequireAuth();
  const [tab, setTab] = useState<Tab>('partnerships');
  const ps = useApi<any[]>(user ? '/partnerships/mine' : null);
  const reqs = useApi<any[]>(user ? '/facilitation/mine' : null);
  const collabs = useApi<any[]>(user ? '/collaborations/mine' : null);
  const props = useApi<any[]>(user?.providerProfile ? '/proposals/mine' : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Partnerships" body="Partnership requests, facilitated partner searches and active collaborations. A request or introduction is not an agreement until both sides confirm." actions={<Link href="/partners/request" className="btn-primary hover:no-underline">Request a partner</Link>} />
      <div className="container space-y-6 py-8">
        <Tabs value={tab} onChange={setTab} items={[
          { value: 'partnerships', label: 'Partnerships', count: ps.data?.length },
          { value: 'requests', label: 'Partner requests', count: reqs.data?.length },
          { value: 'collaborations', label: 'Collaborations', count: collabs.data?.length },
          ...(user.providerProfile ? [{ value: 'proposals' as Tab, label: 'My proposals', count: props.data?.length }] : []),
        ]} />
        {tab === 'partnerships' && (ps.loading ? <Loading /> : !ps.data?.length ? <Empty title="No partnerships yet" body="Propose a partnership from an organization’s or member’s profile." action={<Link href="/organizations" className="btn-ghost hover:no-underline">Browse organizations</Link>} />
          : <div className="space-y-4">{ps.data.map((p) => <PartnershipCard key={p.id} p={p} reload={ps.reload} />)}</div>)}
        {tab === 'requests' && (reqs.loading ? <Loading /> : !reqs.data?.length ? <Empty title="No partner requests" body="Describe what you need and a Givora facilitator will help match you with providers." action={<Link href="/partners/request" className="btn-primary hover:no-underline">Request a partner</Link>} /> : (
          <ul className="divide-y divide-line rounded-2xl border border-line">{reqs.data.map((r) => (
            <li key={r.id}><Link href={`/partners/requests/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 text-ink hover:bg-surface hover:no-underline">
              <span><b>{r.title}</b><span className="block text-sm text-muted">{humanize(r.partnerType)} · {r.proposalCount} proposal{r.proposalCount === 1 ? '' : 's'} · {r.matchCount} suggested</span></span><StatusBadge status={r.status} />
            </Link></li>
          ))}</ul>
        ))}
        {tab === 'collaborations' && (collabs.loading ? <Loading /> : !collabs.data?.length ? <Empty title="No collaborations yet" body="When you accept a provider’s proposal, the collaboration appears here." /> : (
          <ul className="divide-y divide-line rounded-2xl border border-line">{collabs.data.map((c) => {
            const done = c.deliverables.filter((d: any) => d.status === 'ACCEPTED').length;
            return <li key={c.id}><Link href={`/collaborations/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 text-ink hover:bg-surface hover:no-underline"><span><b>{c.title}</b><span className="block text-sm text-muted">{c.provider ? `with ${c.provider.displayName} · ` : ''}{done}/{c.deliverables.length} deliverables accepted</span></span><StatusBadge status={c.status} /></Link></li>;
          })}</ul>
        ))}
        {tab === 'proposals' && (props.loading ? <Loading /> : !props.data?.length ? <Empty title="No proposals yet" body="Browse open partner requests and respond with a proposal." action={<Link href="/partners" className="btn-ghost hover:no-underline">Open requests</Link>} /> : (
          <ul className="divide-y divide-line rounded-2xl border border-line">{props.data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <span><Link href={`/partners/requests/${p.request.id}`} className="font-bold">{p.request.title}</Link><span className="block text-sm text-muted">{decimal(p.estimatedCost, p.currency)} · {p.timeline}</span></span>
              <span className="flex items-center gap-2"><StatusBadge status={p.status} />{p.collaboration && <Link href={`/collaborations/${p.collaboration.id}`} className="text-sm font-bold">Collaboration</Link>}</span>
            </li>
          ))}</ul>
        ))}
      </div>
    </>
  );
}

function PartnershipCard({ p, reload }: { p: any; reload: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const history = useApi<any[]>(showHistory ? `/partnerships/${p.id}/history` : null);
  const other = p.direction === 'outgoing' ? (p.toOrg?.name ?? p.toName) : (p.fromOrg?.name ?? p.fromName);
  const move = async (status: string) => {
    if (['DECLINED', 'WITHDRAWN'].includes(status) && !confirm(`${STEP_LABEL[status]} this partnership?`)) return;
    setErr(null);
    try { await api.patch(`/partnerships/${p.id}`, { status, ...(note.trim() ? { note: note.trim() } : {}) }); setNote(''); await reload(); if (showHistory) await history.reload(); } catch (x) { setErr(errorMessage(x)); }
  };
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{p.direction === 'outgoing' ? 'Sent to' : 'From'} {other}</p>
          <p className="text-lg font-extrabold">{p.title}</p>
        </div>
        <StatusBadge status={p.status} />
      </div>
      <p className="mt-2 whitespace-pre-line text-sm text-body">{p.message}</p>
      {p.agreementNote && <p className="mt-2 rounded-xl bg-surface p-3 text-sm"><b>Agreement note:</b> {p.agreementNote}</p>}
      {p.status === 'ACTIVE' && <p className="mt-2 text-xs text-muted">Givora records that both sides confirmed this partnership. It is not a legal contract.</p>}
      {p.nextSteps?.length > 0 && (
        <div className="mt-4 space-y-2">
          <input className="field py-2 text-sm" placeholder="Optional note to the other side" maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap gap-2">{p.nextSteps.map((s: string) => <button key={s} className={['DECLINED', 'WITHDRAWN'].includes(s) ? 'btn-ghost py-1.5 text-sm' : 'btn-dark py-1.5 text-sm'} onClick={() => move(s)}>{STEP_LABEL[s] ?? humanize(s)}</button>)}</div>
        </div>
      )}
      <InlineError msg={err} />
      <button className="mt-3 text-sm font-extrabold" onClick={() => setShowHistory(!showHistory)}>{showHistory ? 'Hide history' : 'Show history'}</button>
      {showHistory && (history.loading ? <Loading /> : <ul className="mt-2 space-y-1 text-sm">{history.data?.map((h) => <li key={h.id}><b>{h.detail?.to ? `${humanize(h.detail.from)} → ${humanize(h.detail.to)}` : humanize(h.action.replace('partnership.', ''))}</b>{h.detail?.note && <> — {h.detail.note}</>} <span className="text-muted">· {timeAgo(h.createdAt)}</span></li>)}</ul>)}
    </Card>
  );
}
