'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage, qs } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { decimal, humanize, money, shortDate, timeAgo } from '@/lib/format';
import { Card, Empty, InlineError, Loading, StatusBadge, Tabs } from '@/components/ui';

type Kind = 'campaigns' | 'innovations' | 'projects' | 'opportunities';
const PERM: Record<Kind, string> = { campaigns: 'campaign.moderate', innovations: 'innovation.moderate', projects: 'project.moderate', opportunities: 'opportunity.moderate' };
const PUBLIC: Record<Kind, string> = { campaigns: 'campaigns', innovations: 'innovations', projects: 'projects', opportunities: 'opportunities' };

export function Moderation() {
  const { can } = useAuth();
  const kinds = (Object.keys(PERM) as Kind[]).filter((k) => can(PERM[k]));
  const [kind, setKind] = useState<Kind>(kinds[0] ?? 'campaigns');
  if (!kinds.length) return <p className="text-sm text-muted">You do not have a moderation role.</p>;
  return (
    <div className="space-y-5">
      <Tabs value={kind} onChange={setKind} items={kinds.map((k) => ({ value: k, label: humanize(k) }))} />
      <Queue key={kind} kind={kind} />
      {kind === 'campaigns' && <LiveCampaigns />}
      {kind === 'opportunities' && <Card><p className="text-sm">Moderators can list real third-party programmes with a source link. <Link href="/opportunities/new" className="font-extrabold text-brand">List an opportunity</Link></p></Card>}
    </div>
  );
}

function Queue({ kind }: { kind: Kind }) {
  const q = useApi<any[]>(`/${kind}/moderation/queue`);
  if (q.loading) return <Loading />;
  if (!q.data?.length) return <Empty title="Nothing waiting for review" />;
  return <div className="space-y-4">{q.data.map((x) => <Item key={x.id} kind={kind} x={x} done={q.reload} />)}</div>;
}

function Item({ kind, x, done }: { kind: Kind; x: any; done: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const decide = async (decision: string) => {
    if (decision !== 'APPROVE' && !note.trim()) { setErr('Add a note explaining the decision — the creator will see it.'); return; }
    setBusy(true); setErr(null);
    try { await api.post(`/${kind}/${x.id}/moderate`, { decision, ...(note.trim() ? { note: note.trim() } : {}) }); await done(); } catch (e) { setErr(errorMessage(e)); setBusy(false); }
  };
  const meta = kind === 'campaigns' ? `${money(x.goalCents, x.currency)} goal · ${x.location} · by ${x.organizer?.name ?? 'unknown'}${x.organization ? ` for ${x.organization.name}` : ''}`
    : kind === 'opportunities' ? `${x.providerName} · ${humanize(x.type)}${x.deadline ? ` · deadline ${shortDate(x.deadline)}` : ''}${x.amountMax ? ` · up to ${decimal(x.amountMax, x.currency)}` : ''}`
    : kind === 'projects' ? `${humanize(x.category)} · ${x.country}${x.totalBudget ? ` · budget ${decimal(x.totalBudget, x.currency)}` : ''}`
    : `${humanize(x.category)} · ${humanize(x.stage)} · ${humanize(x.visibility)}`;
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="text-lg font-extrabold">{x.title}</p><p className="text-sm text-muted">{meta}</p></div>
        <span className="text-xs text-muted">submitted {timeAgo(x.submittedAt ?? x.updatedAt ?? x.createdAt)}</span>
      </div>
      <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm text-body">{x.story ?? x.summary ?? x.description ?? x.problem}</p>
      {kind === 'opportunities' && <p className="mt-2 text-sm">{x.sourceUrl ? <>Source: <a href={x.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold">{x.sourceUrl}</a></> : <b className="text-warning">No source link — published by the organization itself.</b>}</p>}
      <Link href={`/${PUBLIC[kind]}/${x.slug}`} target="_blank" className="mt-2 inline-block text-sm font-extrabold">Open full submission ↗</Link>
      <div className="mt-4 space-y-2">
        <textarea className="field text-sm" rows={2} maxLength={1000} placeholder="Note to the creator (required to reject)" value={note} onChange={(e) => setNote(e.target.value)} />
        <InlineError msg={err} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary py-2 text-sm" disabled={busy} onClick={() => decide('APPROVE')}>Approve</button>
          <button className="btn-ghost py-2 text-sm" disabled={busy} onClick={() => decide('REJECT')}>Send back with changes</button>
        </div>
      </div>
    </Card>
  );
}

function LiveCampaigns() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const list = useApi<any>(term ? `/campaigns${qs({ q: term, pageSize: 10 })}` : null);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card>
      <h3 className="mb-2 font-black">Suspend a live campaign</h3>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }}><input className="field py-2 text-sm" placeholder="Search live campaigns" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn-ghost py-2 text-sm">Search</button></form>
      <InlineError msg={err} />
      {list.data?.items?.length === 0 && <p className="mt-3 text-sm text-muted">No live campaigns match.</p>}
      <ul className="mt-3 divide-y divide-line">{list.data?.items?.map((c: any) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <Link href={`/campaigns/${c.slug}`} className="font-bold">{c.title}</Link>
          <span className="flex items-center gap-2"><StatusBadge status={c.status} /><button className="font-bold text-error underline" onClick={async () => {
            const note = prompt('Reason for suspension (shown to the organizer):');
            if (!note?.trim()) return;
            try { await api.post(`/campaigns/${c.id}/moderate`, { decision: 'SUSPEND', note }); await list.reload(); } catch (x) { setErr(errorMessage(x)); }
          }}>Suspend</button></span>
        </li>
      ))}</ul>
    </Card>
  );
}
