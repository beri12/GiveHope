'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { humanize, money, shortDate, timeAgo } from '@/lib/format';
import { Card, Empty, Field, InlineError, Loading, StatusBadge } from '@/components/ui';

export function Facilitation() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const q = useApi<any[]>(`/facilitation/admin/queue${status ? `?status=${status}` : ''}`);
  return (
    <div className="space-y-3">
      <select className="field w-auto py-2 text-sm" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Open (all stages)</option>{['OPEN', 'IN_REVIEW', 'MATCHING', 'COMPLETED', 'CLOSED', 'CANCELLED'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
      </select>
      {q.loading ? <Loading /> : !q.data?.length ? <Empty title="No partner requests here" /> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">{q.data.map((r) => (
          <li key={r.id}><Link href={`/partners/requests/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 text-ink hover:bg-surface hover:no-underline">
            <span><b>{r.title}</b><span className="block text-sm text-muted">{humanize(r.partnerType)} · {r.country} · by {r.owner?.name} · {timeAgo(r.createdAt)}</span>
              <span className="block text-xs text-muted">{r.assignedFacilitator ? `Facilitator: ${r.assignedFacilitator.id === user?.id ? 'you' : r.assignedFacilitator.name}` : 'Unassigned'} · {r.matchCount} matches · {r.proposalCount} proposals</span></span>
            <StatusBadge status={r.status} />
          </Link></li>
        ))}</ul>
      )}
    </div>
  );
}

export function Reports() {
  const [status, setStatus] = useState('');
  const q = useApi<any[]>(`/reports${status ? `?status=${status}` : ''}`);
  const [err, setErr] = useState<string | null>(null);
  const resolve = async (id: string, next: string) => {
    const resolution = prompt(next === 'REVIEWING' ? 'Note (e.g. who is looking into it):' : 'What was done? (recorded in the audit log)');
    if (!resolution || resolution.trim().length < 3) return;
    setErr(null);
    try { await api.patch(`/reports/${id}`, { status: next, resolution: resolution.trim() }); await q.reload(); } catch (x) { setErr(errorMessage(x)); }
  };
  return (
    <div className="space-y-3">
      <select className="field w-auto py-2 text-sm" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Open and reviewing</option>{['ACTIONED', 'DISMISSED'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
      </select>
      <InlineError msg={err} />
      {q.loading ? <Loading /> : !q.data?.length ? <Empty title="No reports" /> : (
        <ul className="space-y-3">{q.data.map((r) => (
          <li key={r.id}><Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="text-xs font-extrabold uppercase text-muted">{humanize(r.subjectType)} · {humanize(r.reason)}</p>{r.subject ? <Link href={r.subject.href} target="_blank" className="font-bold">{r.subject.name} ↗</Link> : <p className="font-bold">{humanize(r.subjectType)} {r.subjectId.slice(0, 8)}</p>}</div>
              <StatusBadge status={r.status} />
            </div>
            {r.details && <p className="mt-2 whitespace-pre-line text-sm">{r.details}</p>}
            <p className="mt-1 text-xs text-muted">Reported {timeAgo(r.createdAt)}{r.reporterId ? '' : ' anonymously'}</p>
            {r.resolution && <p className="mt-2 rounded-xl bg-surface p-2 text-sm"><b>Resolution:</b> {r.resolution}</p>}
            {['OPEN', 'REVIEWING'].includes(r.status) && <div className="mt-3 flex flex-wrap gap-2">
              {r.status === 'OPEN' && <button className="btn-ghost py-1.5 text-xs" onClick={() => resolve(r.id, 'REVIEWING')}>Start reviewing</button>}
              <button className="btn-dark py-1.5 text-xs" onClick={() => resolve(r.id, 'ACTIONED')}>Mark actioned</button>
              <button className="btn-ghost py-1.5 text-xs" onClick={() => resolve(r.id, 'DISMISSED')}>Dismiss</button>
            </div>}
          </Card></li>
        ))}</ul>
      )}
      <p className="text-xs text-muted">To act on a report, use the relevant queue (e.g. suspend a campaign in Moderation, or suspend a member in Users), then record what you did here.</p>
    </div>
  );
}

export function Settings() {
  const { can } = useAuth();
  const s = useApi<any>('/admin/settings');
  const plans = useApi<any[]>('/admin/plans');
  if (s.loading) return <Loading />;
  if (!s.data) return null;
  const editable = can('settings.manage');
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Fees value={s.data.fees} editable={editable} reload={s.reload} />
      <Announcement value={s.data.homepage} editable={editable} reload={s.reload} />
      <div className="lg:col-span-2"><Plans list={plans.data ?? []} editable={editable} reload={plans.reload} /></div>
    </div>
  );
}

function Fees({ value, editable, reload }: { value: any; editable: boolean; reload: () => Promise<void> }) {
  const [pct, setPct] = useState(String(value.defaultBps / 100));
  const [disclosure, setDisclosure] = useState(value.disclosure);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  return (
    <Card>
      <h3 className="mb-2 font-black">Platform fee</h3>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setOk(false);
        const m = pct.trim().match(/^(\d{1,2})(?:\.(\d{1,2}))?$/);
        if (!m) { setErr('Enter a percentage such as 0, 2.5 or 5'); return; }
        const bps = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
        if (bps > 2000) { setErr('The maximum is 20%.'); return; }
        try { await api.put('/admin/settings/fees', { value: { ...value, defaultBps: bps, disclosure: disclosure.trim() } }); await reload(); setOk(true); } catch (x) { setErr(errorMessage(x)); }
      }}>
        <Field label="Default fee on donations (%)" hint="Applies to new donations only. Country or category overrides are kept as configured."><input className="field" disabled={!editable} value={pct} onChange={(e) => setPct(e.target.value)} /></Field>
        <Field label="Fee disclosure shown to donors and organizers"><textarea className="field" rows={3} disabled={!editable} required value={disclosure} onChange={(e) => setDisclosure(e.target.value)} /></Field>
        {Object.keys(value.overrides ?? {}).length > 0 && <p className="text-xs text-muted">Overrides: {Object.entries(value.overrides).map(([k, v]) => `${k} = ${(v as number) / 100}%`).join(', ')}</p>}
        <InlineError msg={err} />{ok && <p role="status" className="text-sm font-bold text-success">Saved.</p>}
        {editable && <button className="btn-dark">Save fee settings</button>}
      </form>
    </Card>
  );
}

function Announcement({ value, editable, reload }: { value: any; editable: boolean; reload: () => Promise<void> }) {
  const [text, setText] = useState(value.announcement ?? '');
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card>
      <h3 className="mb-2 font-black">Homepage announcement</h3>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setErr(null); setOk(false); try { await api.put('/admin/settings/homepage', { value: { ...value, announcement: text.trim() } }); await reload(); setOk(true); } catch (x) { setErr(errorMessage(x)); } }}>
        <textarea className="field" rows={3} maxLength={300} disabled={!editable} value={text} onChange={(e) => setText(e.target.value)} placeholder="Leave empty for no announcement" aria-label="Announcement" />
        <InlineError msg={err} />{ok && <p role="status" className="text-sm font-bold text-success">Saved.</p>}
        {editable && <button className="btn-dark">Save</button>}
      </form>
    </Card>
  );
}

function Plans({ list, editable, reload }: { list: any[]; editable: boolean; reload: () => Promise<void> }) {
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card>
      <h3 className="mb-1 font-black">Subscription plans</h3>
      <p className="mb-3 text-xs text-muted">Plans are records for the pricing page. Billing collection is not connected yet, so no member is charged automatically.</p>
      <InlineError msg={err} />
      <ul className="divide-y divide-line">{list.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span><b>{p.name}</b> <span className="text-muted">· {humanize(p.audience)} · {p.priceCents === 0 ? 'Free' : `${money(p.priceCents, p.currency, { exact: true })}/${p.interval === 'YEAR' ? 'year' : 'month'}`}</span></span>
          <span className="flex items-center gap-2"><StatusBadge status={p.active ? 'ACTIVE' : 'INACTIVE'} label={p.active ? 'Active' : 'Hidden'} />
            {editable && <button className="text-xs font-bold underline" onClick={async () => {
              setErr(null);
              const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = p;
              try { await api.patch(`/admin/plans/${p.id}`, { code: rest.code, name: rest.name, audience: rest.audience, priceCents: rest.priceCents, currency: rest.currency, interval: rest.interval, features: rest.features, active: !p.active, sortOrder: rest.sortOrder }); await reload(); } catch (x) { setErr(errorMessage(x)); }
            }}>{p.active ? 'Hide' : 'Show'}</button>}</span>
        </li>
      ))}</ul>
    </Card>
  );
}

export function Audit() {
  const [f, setF] = useState({ entityType: '', action: '' });
  const [applied, setApplied] = useState(f);
  const q = useApi<any[]>(`/admin/audit?${new URLSearchParams(Object.entries(applied).filter(([, v]) => v)).toString()}`);
  return (
    <div className="space-y-3">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(f); }}>
        <input className="field w-48 py-2 text-sm" placeholder="Entity (e.g. Campaign)" value={f.entityType} onChange={(e) => setF({ ...f, entityType: e.target.value })} />
        <input className="field w-48 py-2 text-sm" placeholder="Action prefix (e.g. withdrawal)" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })} />
        <button className="btn-ghost py-2 text-sm">Filter</button>
      </form>
      {q.loading ? <Loading /> : !q.data?.length ? <Empty title="No audit entries" /> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="bg-surface uppercase tracking-wide text-muted"><tr><th className="p-2">When</th><th className="p-2">Action</th><th className="p-2">Entity</th><th className="p-2">Actor</th><th className="p-2">Detail</th></tr></thead>
            <tbody className="divide-y divide-line font-mono">{q.data.map((a) => (
              <tr key={a.id} className="align-top"><td className="whitespace-nowrap p-2">{shortDate(a.createdAt)} {new Date(a.createdAt).toLocaleTimeString()}</td><td className="p-2">{a.action}</td><td className="p-2">{a.entityType} {a.entityId?.slice(0, 10)}</td><td className="p-2">{a.actorId?.slice(0, 10) ?? 'system'}</td><td className="max-w-md break-all p-2">{a.meta ? JSON.stringify(a.meta) : ''}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
