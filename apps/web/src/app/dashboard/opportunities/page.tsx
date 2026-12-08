'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth, useRequireAuth } from '@/lib/auth';
import { APPLICATION_STATUSES } from '@/lib/categories';
import { daysUntil, decimal, humanize, shortDate, timeAgo } from '@/lib/format';
import { Card, Empty, ErrorState, InlineError, Loading, PageHeader, StatusBadge, Tabs } from '@/components/ui';
import { lines } from '@/components/forms';

type Tab = 'applications' | 'saved' | 'published';

export default function Page() {
  return <Suspense fallback={<Loading />}><MyOpportunities /></Suspense>;
}

function MyOpportunities() {
  const sp = useSearchParams();
  const { user, ready, can } = useRequireAuth();
  const [tab, setTab] = useState<Tab>((sp.get('tab') as Tab) || 'applications');
  const apps = useApi<any[]>(user ? '/applications' : null);
  const saved = useApi<any[]>(user ? '/opportunities/saved' : null);
  const published = useApi<any[]>(user ? '/opportunities/mine' : null);
  if (!ready || !user) return <Loading />;
  const canPublish = can('opportunity.moderate') || (user.organizations ?? []).some((o) => o.verificationStatus === 'VERIFIED' && ['OWNER', 'ADMIN', 'EDITOR'].includes(o.memberRole));
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Opportunities" body="Track the grants, programmes and challenges you are applying to. Applications are made on the funder’s own site — Givora helps you keep track." actions={<Link href="/opportunities" className="btn-primary hover:no-underline">Find opportunities</Link>} />
      <div className="container space-y-6 py-8">
        <Tabs value={tab} onChange={setTab} items={[
          { value: 'applications', label: 'Applications', count: apps.data?.length },
          { value: 'saved', label: 'Saved', count: saved.data?.length },
          ...(canPublish || (published.data?.length ?? 0) > 0 ? [{ value: 'published' as Tab, label: 'Published by you', count: published.data?.length }] : []),
        ]} />
        {tab === 'applications' && (apps.loading ? <Loading /> : apps.error ? <ErrorState error={apps.error} onRetry={apps.reload} /> : !apps.data?.length
          ? <Empty title="No applications yet" body="Open an opportunity and choose “Track my application” to plan your submission, keep notes and get deadline reminders." />
          : <div className="space-y-4">{apps.data.map((a) => <Application key={a.id} a={a} reload={apps.reload} />)}</div>)}
        {tab === 'saved' && (saved.loading ? <Loading /> : !saved.data?.length ? <Empty title="Nothing saved yet" body="Save opportunities to compare them and get a reminder a week before the deadline." /> : (
          <ul className="divide-y divide-line rounded-2xl border border-line">{saved.data.map((s) => {
            const o = s.opportunity; const d = daysUntil(o.deadline);
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div><Link href={`/opportunities/${o.slug}`} className="font-extrabold">{o.title}</Link><p className="text-sm text-muted">{o.providerName} · {humanize(o.type)}{o.amountMax && ` · up to ${decimal(o.amountMax, o.currency)}`}</p></div>
                <div className="flex items-center gap-2 text-sm">
                  {o.deadline && <span className={d !== null && d <= 7 && d >= 0 ? 'font-bold text-warning' : 'text-muted'}>{o.expired ? 'Closed' : `Deadline ${shortDate(o.deadline)}`}</span>}
                  {!o.expired && o.status === 'PUBLISHED' && <button className="btn-ghost py-1.5 text-sm" onClick={async () => { try { await api.post('/applications', { opportunityId: o.id, status: 'PREPARING' }); await apps.reload(); setTab('applications'); } catch (x) { alert(errorMessage(x)); } }}>Track application</button>}
                  <button className="text-xs font-bold text-muted underline" onClick={async () => { await api.post(`/opportunities/${o.id}/save`).catch(() => undefined); await saved.reload(); }}>Remove</button>
                </div>
              </li>
            );
          })}</ul>
        ))}
        {tab === 'published' && <Published list={published} canPublish={canPublish} />}
      </div>
    </>
  );
}

function Application({ a, reload }: { a: any; reload: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [docs, setDocs] = useState((a.documents ?? []).join('\n'));
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const o = a.opportunity;
  const d = daysUntil(a.deadline);
  const run = async (fn: () => Promise<unknown>) => { setErr(null); try { await fn(); await reload(); } catch (x) { setErr(errorMessage(x)); } };
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/opportunities/${o.slug}`} className="text-lg font-extrabold">{o.title}</Link>
          <p className="text-sm text-muted">{o.providerName} · {humanize(o.type)}</p>
          {a.deadline && <p className={`mt-1 text-sm ${d !== null && d >= 0 && d <= 7 ? 'font-bold text-warning' : 'text-muted'}`}>Deadline {shortDate(a.deadline)}{d !== null && d >= 0 && ` (${d} day${d === 1 ? '' : 's'} left)`}{d !== null && d < 0 && ' (passed)'}</p>}
          {a.submittedAt && <p className="text-sm text-muted">Submitted {shortDate(a.submittedAt)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`st-${a.id}`}>Status</label>
          <select id={`st-${a.id}`} className="field w-auto py-2 text-sm" value={a.status} onChange={(e) => run(() => api.patch(`/applications/${a.id}`, { status: e.target.value }))}>
            {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </select>
          {o.applicationUrl && <a href={o.applicationUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-dark py-2 text-sm hover:no-underline">Apply on funder’s site</a>}
        </div>
      </div>
      <InlineError msg={err} />
      <button className="mt-3 text-sm font-extrabold" onClick={() => setOpen(!open)}>{open ? 'Hide notes & documents' : `Notes & documents (${a.notes?.length ?? 0})`}</button>
      {open && (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) void run(() => api.post(`/applications/${a.id}/notes`, { body: note.trim() })).then(() => setNote('')); }}>
              <input className="field py-2 text-sm" placeholder="Add a private note" maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn-ghost py-2 text-sm">Add</button>
            </form>
            <ul className="mt-3 space-y-2">{a.notes?.map((n: any) => <li key={n.id} className="rounded-xl bg-surface p-3 text-sm"><p className="whitespace-pre-line">{n.body}</p><p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}</p></li>)}</ul>
          </div>
          <form className="space-y-2" onSubmit={(e) => {
            e.preventDefault(); const list = lines(docs);
            if (list.some((x) => !/^https?:\/\//.test(x))) { setErr('Document links must start with https://'); return; }
            void run(() => api.patch(`/applications/${a.id}`, { documents: list }));
          }}>
            <label className="label"><span>Links to your documents</span><textarea className="field text-sm" rows={4} value={docs} onChange={(e) => setDocs(e.target.value)} placeholder="One link per line" /></label>
            <p className="text-xs text-muted">Only you can see these notes and links.</p>
            <div className="flex gap-2"><button className="btn-ghost py-2 text-sm">Save links</button>
              <button type="button" className="py-2 text-xs font-bold text-error underline" onClick={() => { if (confirm('Stop tracking this application? Notes will be deleted.')) void run(() => api.del(`/applications/${a.id}`)); }}>Stop tracking</button></div>
          </form>
        </div>
      )}
    </Card>
  );
}

function Published({ list, canPublish }: { list: ReturnType<typeof useApi<any[]>>; canPublish: boolean }) {
  const { can } = useAuth();
  return (
    <div className="space-y-4">
      {canPublish && <Link href="/opportunities/new" className="btn-primary hover:no-underline">List an opportunity</Link>}
      {list.loading ? <Loading /> : !list.data?.length ? <p className="text-sm text-muted">You have not listed any opportunities.</p> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">{list.data.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div><p className="font-extrabold">{o.title}</p><p className="text-sm text-muted">{humanize(o.type)}{o.deadline && ` · Deadline ${shortDate(o.deadline)}`}</p></div>
            <div className="flex items-center gap-2"><StatusBadge status={o.status} /><Link href={`/dashboard/opportunities/${o.id}`} className="btn-ghost py-1.5 text-sm hover:no-underline">Edit</Link>
              {(o.status !== 'PUBLISHED' || can('opportunity.moderate')) && <button className="text-xs font-bold text-error underline" onClick={async () => { if (confirm('Delete this listing?')) { try { await api.del(`/opportunities/${o.id}`); await list.reload(); } catch (x) { alert(errorMessage(x)); } } }}>Delete</button>}</div>
          </li>
        ))}</ul>
      )}
    </div>
  );
}
