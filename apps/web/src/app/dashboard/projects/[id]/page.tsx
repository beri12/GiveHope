'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { BUDGET_CATEGORIES, FUNDING_TYPES, MILESTONE_STATUSES, PROJECT_STAGES } from '@/lib/categories';
import { decimal, humanize, shortDate, timeAgo, toDecimalString } from '@/lib/format';
import { Card, ErrorState, Field, InlineError, Loading, PageHeader, Progress, StatusBadge, Tabs } from '@/components/ui';
import { Select } from '@/components/forms';
import { ProjectForm } from '@/components/ProjectForm';
import { DocEditor } from '@/components/InnovationWizard';
import { PostUpdate } from '@/components/dashboard/PostUpdate';

type Tab = 'details' | 'budget' | 'milestones' | 'funding' | 'expenses' | 'updates' | 'interest' | 'activity';

export default function ManageProject() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  const [p, setP] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('details');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const mine: any[] = await api.get('/projects/mine');
      let slug = mine.find((x) => x.id === id)?.slug;
      if (!slug) { const q: any[] = await api.get('/projects/moderation/queue').catch(() => []); slug = q.find((x) => x.id === id)?.slug; }
      if (!slug) throw new Error('Project not found, or you do not manage it.');
      setP(await api.get(`/projects/${slug}`));
    } catch (e) { setError(errorMessage(e)); }
  }, [id]);
  useEffect(() => { if (user) void load(); }, [user, load]);

  if (!ready || !user) return <Loading />;
  if (error) return <div className="container py-16"><ErrorState error={error} /></div>;
  if (!p) return <Loading />;
  const act = async (fn: () => Promise<unknown>, ok?: string) => { setMsg(null); try { await fn(); await load(); if (ok) setMsg(ok); } catch (x) { setMsg(errorMessage(x)); } };
  const f = p.funding;
  const cur = p.currency;

  return (
    <>
      <PageHeader title={p.title} body={<span className="flex flex-wrap items-center gap-2 text-base"><StatusBadge status={p.status} /><StatusBadge status="IN_PROGRESS" label={humanize(p.stage)} /><StatusBadge status={f.fundingStatus} />{p.status === 'PUBLISHED' && <Link href={`/projects/${p.slug}`} className="font-bold">View public page →</Link>}</span>}
        actions={['DRAFT', 'REJECTED'].includes(p.status) ? <button className="btn-primary" onClick={() => act(() => api.post(`/projects/${p.id}/submit`), 'Submitted for review. A moderator will check it shortly.')}>Submit for review</button> : undefined} />
      <div className="container py-8">
        {p.moderationNote && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">Moderator note: {p.moderationNote}</p>}
        {msg && <p role="status" className="mb-4 rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <Card><p className="text-xs font-black uppercase text-muted">Budget</p><p className="text-xl font-black">{decimal(f.totalBudget, cur)}</p></Card>
          <Card><p className="text-xs font-black uppercase text-muted">Received</p><p className="text-xl font-black">{decimal(f.received, cur)}</p><Progress pct={f.pct} className="mt-2" /></Card>
          <Card><p className="text-xs font-black uppercase text-muted">Gap</p><p className="text-xl font-black">{decimal(f.gap, cur)}</p></Card>
          <Card><p className="text-xs font-black uppercase text-muted">Spent (reported)</p><p className="text-xl font-black">{decimal(p.expenseTotals.reported, cur)}</p><p className="text-xs text-muted">{decimal(p.expenseTotals.verified, cur)} verified</p></Card>
        </div>
        <Tabs value={tab} onChange={setTab} items={[
          { value: 'details', label: 'Details' }, { value: 'budget', label: 'Budget', count: p.budgetItems.length }, { value: 'milestones', label: 'Milestones', count: p.milestones.length },
          { value: 'funding', label: 'Funding', count: p.fundingSources.length }, { value: 'expenses', label: 'Expenses', count: p.expenses.length }, { value: 'updates', label: 'Updates & docs' },
          { value: 'interest', label: 'Interest' }, { value: 'activity', label: 'Activity' },
        ]} />
        <div className="max-w-3xl py-6">
          {tab === 'details' && <>
            <Card className="mb-6"><div className="flex flex-wrap items-end gap-3"><div className="flex-1"><Select label="Delivery stage" value={p.stage} onChange={(stage) => act(() => api.patch(`/projects/${p.id}/stage`, { stage }), 'Stage updated')} options={PROJECT_STAGES} /></div></div></Card>
            <ProjectForm project={p} onSaved={() => load()} />
          </>}
          {tab === 'budget' && <Budget p={p} act={act} />}
          {tab === 'milestones' && <Milestones p={p} act={act} />}
          {tab === 'funding' && <Funding p={p} act={act} />}
          {tab === 'expenses' && <Expenses p={p} act={act} />}
          {tab === 'updates' && <div className="space-y-6"><Card><h2 className="mb-3 font-black">Post an update or impact report</h2><PostUpdate endpoint={`/projects/${p.id}/updates`} kinds={[['UPDATE', 'Update'], ['IMPACT_REPORT', 'Impact report']]} onPosted={load} /></Card><DocEditor base="projects" id={p.id} docs={p.documents} onChange={load} /></div>}
          {tab === 'interest' && <Interests id={p.id} />}
          {tab === 'activity' && <Activity id={p.id} />}
        </div>
      </div>
    </>
  );
}

type Act = (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
const money = (s: string) => toDecimalString(s);

function Budget({ p, act }: { p: any; act: Act }) {
  const [b, setB] = useState({ category: '', description: '', amount: '' });
  const amt = money(b.amount);
  return (
    <div className="space-y-4">
      <table className="w-full text-sm"><tbody>{p.budgetItems.map((i: any) => <tr key={i.id} className="border-b border-line"><td className="py-2 font-bold">{i.description}</td><td className="text-muted">{humanize(i.category)}</td><td className="text-right font-bold">{decimal(i.amount, p.currency)}</td><td className="w-8 text-right"><button aria-label="Delete item" onClick={() => act(() => api.del(`/projects/${p.id}/budget/${i.id}`))}><Trash2 className="h-4 w-4 text-muted" /></button></td></tr>)}</tbody></table>
      {p.budgetByCategory.length > 0 && <p className="text-xs text-muted">By category: {p.budgetByCategory.map((c: any) => `${humanize(c.category)} ${decimal(c.amount, p.currency)}`).join(' · ')}</p>}
      <Card><form className="grid gap-3 sm:grid-cols-[1fr_1.5fr_120px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); if (amt) void act(async () => { await api.post(`/projects/${p.id}/budget`, { ...b, amount: amt }); setB({ category: '', description: '', amount: '' }); }); }}>
        <Select label="Category" value={b.category} onChange={(category) => setB({ ...b, category })} options={BUDGET_CATEGORIES} required />
        <Field label="Description"><input className="field" required minLength={2} maxLength={200} value={b.description} onChange={(e) => setB({ ...b, description: e.target.value })} /></Field>
        <Field label="Amount"><input className="field" inputMode="decimal" required value={b.amount} onChange={(e) => setB({ ...b, amount: e.target.value })} aria-invalid={!!b.amount && !amt} /></Field>
        <button className="btn-dark py-3" disabled={!amt || !b.category}>Add</button>
      </form></Card>
    </div>
  );
}

function Milestones({ p, act }: { p: any; act: Act }) {
  const [m, setM] = useState({ title: '', dueDate: '', budget: '' });
  return (
    <div className="space-y-3">
      {p.milestones.map((x: any) => (
        <Card key={x.id} className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-black">{x.title}</p><p className="text-xs text-muted">{x.dueDate && `Due ${shortDate(x.dueDate)}`}{x.budget && ` · ${decimal(x.budget, p.currency)}`}</p></div>
          <div className="flex items-center gap-2">
            <select aria-label="Status" className="rounded-full border border-line px-3 py-1.5 text-sm font-bold" value={x.status} onChange={(e) => act(() => api.patch(`/projects/${p.id}/milestones/${x.id}`, { status: e.target.value }))}>{MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</select>
            <button aria-label="Delete milestone" onClick={() => act(() => api.del(`/projects/${p.id}/milestones/${x.id}`))}><Trash2 className="h-4 w-4 text-muted" /></button>
          </div>
        </Card>
      ))}
      <Card><form className="grid gap-3 sm:grid-cols-[1.5fr_1fr_120px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); void act(async () => { await api.post(`/projects/${p.id}/milestones`, { title: m.title, dueDate: m.dueDate ? new Date(m.dueDate).toISOString() : undefined, budget: m.budget ? money(m.budget) ?? undefined : undefined, sortOrder: p.milestones.length + 1 }); setM({ title: '', dueDate: '', budget: '' }); }); }}>
        <Field label="Milestone"><input className="field" required minLength={3} maxLength={140} value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} /></Field>
        <Field label="Due date"><input className="field" type="date" value={m.dueDate} onChange={(e) => setM({ ...m, dueDate: e.target.value })} /></Field>
        <Field label="Budget"><input className="field" inputMode="decimal" value={m.budget} onChange={(e) => setM({ ...m, budget: e.target.value })} /></Field>
        <button className="btn-dark py-3" disabled={!!m.budget && !money(m.budget)}>Add</button>
      </form></Card>
    </div>
  );
}

function Funding({ p, act }: { p: any; act: Act }) {
  const [s, setS] = useState({ name: '', type: '', amount: '', status: 'PLEDGED' });
  const amt = money(s.amount);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Record grants, sponsorships and contributions. A reviewer can mark received funds as verified. Investment offers cannot be recorded here — Givora does not process investments.</p>
      {p.fundingSources.map((x: any) => (
        <Card key={x.id} className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-black">{x.name}</p><p className="text-xs text-muted">{humanize(x.type)} · {x.verified ? 'verified by reviewer' : 'not verified'}</p></div>
          <div className="flex items-center gap-2"><b>{decimal(x.amount, p.currency)}</b><StatusBadge status={x.status} />
            {x.status === 'PLEDGED' && <button className="btn-ghost py-1 text-xs" onClick={() => act(() => api.patch(`/projects/${p.id}/funding/${x.id}`, { status: 'RECEIVED', receivedAt: new Date().toISOString() }))}>Mark received</button>}
            <button aria-label="Delete source" onClick={() => act(() => api.del(`/projects/${p.id}/funding/${x.id}`))}><Trash2 className="h-4 w-4 text-muted" /></button></div>
        </Card>
      ))}
      <Card><form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (amt) void act(async () => { await api.post(`/projects/${p.id}/funding`, { ...s, amount: amt }); setS({ name: '', type: '', amount: '', status: 'PLEDGED' }); }); }}>
        <Field label="Funder or source"><input className="field" required minLength={2} maxLength={140} value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} /></Field>
        <Select label="Type" value={s.type} onChange={(type) => setS({ ...s, type })} options={FUNDING_TYPES} required />
        <Field label="Amount"><input className="field" inputMode="decimal" required value={s.amount} onChange={(e) => setS({ ...s, amount: e.target.value })} /></Field>
        <Select label="Status" value={s.status} onChange={(status) => setS({ ...s, status })} options={[['PLEDGED', 'Pledged'], ['RECEIVED', 'Received']]} />
        <button className="btn-dark sm:col-span-2" disabled={!amt || !s.type}>Add funding source</button>
      </form></Card>
    </div>
  );
}

function Expenses({ p, act }: { p: any; act: Act }) {
  const [x, setX] = useState({ category: '', description: '', amount: '', spentAt: '', evidenceUrl: '' });
  const amt = money(x.amount);
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line text-sm">{p.expenses.map((e: any) => <li key={e.id} className="flex justify-between gap-2 py-2"><span>{e.description} <span className="text-muted">· {humanize(e.category)} · {shortDate(e.spentAt)}</span></span><span className="flex gap-2 font-bold">{decimal(e.amount, p.currency)}<StatusBadge status={e.status} /></span></li>)}</ul>
      <Card><form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (amt) void act(async () => { await api.post(`/projects/${p.id}/expenses`, { ...x, amount: amt, spentAt: new Date(x.spentAt).toISOString(), evidenceUrl: x.evidenceUrl || undefined }); setX({ category: '', description: '', amount: '', spentAt: '', evidenceUrl: '' }); }, 'Expense recorded'); }}>
        <Select label="Category" value={x.category} onChange={(category) => setX({ ...x, category })} options={BUDGET_CATEGORIES} required />
        <Field label="Description"><input className="field" required minLength={2} maxLength={200} value={x.description} onChange={(e) => setX({ ...x, description: e.target.value })} /></Field>
        <Field label="Amount"><input className="field" inputMode="decimal" required value={x.amount} onChange={(e) => setX({ ...x, amount: e.target.value })} /></Field>
        <Field label="Date spent"><input className="field" type="date" required value={x.spentAt} onChange={(e) => setX({ ...x, spentAt: e.target.value })} /></Field>
        <Field label="Evidence link (receipt, invoice)" className="sm:col-span-2"><input className="field" type="url" value={x.evidenceUrl} onChange={(e) => setX({ ...x, evidenceUrl: e.target.value })} /></Field>
        <button className="btn-dark sm:col-span-2" disabled={!amt || !x.category}>Record expense</button>
      </form></Card>
    </div>
  );
}

function Interests({ id }: { id: string }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => api.get(`/projects/${id}/interests`).then(setRows).catch((e) => setErr(errorMessage(e))), [id]);
  useEffect(() => { void load(); }, [load]);
  if (err) return <ErrorState error={err} />;
  if (!rows) return <Loading />;
  if (!rows.length) return <p className="text-muted">No one has expressed interest yet.</p>;
  return (
    <ul className="space-y-3">{rows.map((r) => (
      <Card key={r.id}><p className="text-sm"><b>{r.user?.name ?? r.from?.name ?? 'Member'}</b> · {humanize(r.type)} · {timeAgo(r.createdAt)} <StatusBadge status={r.status} /></p><p className="mt-1 text-body">{r.message}</p>
        {r.status === 'PENDING' && <div className="mt-2 flex gap-2"><button className="btn-dark py-1.5 text-sm" onClick={async () => { await api.patch(`/projects/interests/${r.id}`, { status: 'ACCEPTED' }); void load(); }}>Accept</button><button className="btn-ghost py-1.5 text-sm" onClick={async () => { await api.patch(`/projects/interests/${r.id}`, { status: 'DECLINED' }); void load(); }}>Decline</button></div>}
      </Card>
    ))}</ul>
  );
}

function Activity({ id }: { id: string }) {
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { api.get(`/projects/${id}/activity`).then(setRows).catch(() => setRows([])); }, [id]);
  if (!rows) return <Loading />;
  return rows.length ? <ol className="space-y-2 text-sm">{rows.map((a) => <li key={a.id}><span className="text-muted">{timeAgo(a.createdAt)}</span> · <b>{humanize(a.action.replace(/\./g, '_'))}</b>{a.actor && <> by {a.actor.name}</>}</li>)}</ol> : <p className="text-muted">No activity yet.</p>;
}
