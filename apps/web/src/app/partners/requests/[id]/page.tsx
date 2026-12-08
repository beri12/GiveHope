'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { decimal, humanize, timeAgo, toDecimalString } from '@/lib/format';
import { Card, ErrorState, Field, InlineError, Loading, PageHeader, StatusBadge, Tag, VerificationBadge } from '@/components/ui';

export default function RequestPage() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  const r = useApi<any>(user ? `/facilitation/${id}` : null);
  const activity = useApi<any[]>(r.data && r.data.role !== 'viewer' ? `/facilitation/${id}/activity` : null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!ready || !user || r.loading) return <Loading />;
  if (r.error || !r.data) return <div className="container py-16"><ErrorState error={r.error ?? 'Not found'} /></div>;
  const q = r.data;
  const act = async (fn: () => Promise<unknown>, ok?: string) => { setMsg(null); try { await fn(); await r.reload(); await activity.reload(); if (ok) setMsg(ok); } catch (x) { setMsg(errorMessage(x)); } };
  const open = ['OPEN', 'IN_REVIEW', 'MATCHING'].includes(q.status);

  return (
    <>
      <PageHeader eyebrow={`Partner request · ${humanize(q.partnerType)}`} title={q.title} body={<span className="flex flex-wrap items-center gap-2 text-base"><StatusBadge status={q.status} />{q.assignedFacilitator && <span>Facilitator: <b>{q.assignedFacilitator.name}</b></span>}<span className="text-muted">Requested by {q.owner?.name}</span></span>} />
      <div className="container grid gap-8 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {msg && <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
          <Card>
            <p className="whitespace-pre-line text-body">{q.description}</p>
            {q.objectives && <p className="mt-3 text-body"><b>Success looks like:</b> {q.objectives}</p>}
            <div className="mt-4 flex flex-wrap gap-1.5">{q.serviceCategories?.map((c: string) => <Tag key={c}>{humanize(c)}</Tag>)}</div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <dt className="text-muted">Budget</dt><dd className="font-bold">{q.budgetMin || q.budgetMax ? `${q.budgetMin ? decimal(q.budgetMin, q.currency) : '—'} – ${q.budgetMax ? decimal(q.budgetMax, q.currency) : '—'}` : 'Not given'}</dd>
              <dt className="text-muted">Timeline</dt><dd className="font-bold">{q.timeline ?? '—'}</dd>
              <dt className="text-muted">Location</dt><dd className="font-bold">{q.location ? `${q.location}, ` : ''}{q.country}</dd>
            </dl>
            {q.outcome && <p className="mt-4 rounded-xl bg-surface p-3 text-sm"><b>Outcome:</b> {q.outcome}</p>}
          </Card>

          {q.role === 'owner' && q.status === 'DRAFT' && <button className="btn-primary" onClick={() => act(() => api.post(`/facilitation/${id}/publish`), 'Published. Facilitators have been notified.')}>Publish request</button>}

          {(q.role !== 'viewer' || q.proposals.length > 0) && (
            <Card>
              <h2 className="mb-3 text-lg font-black">Proposals {q.role === 'viewer' && q.proposalCount > 0 && <span className="text-sm text-muted">(you see only your own)</span>}</h2>
              {q.proposals.length === 0 ? <p className="text-sm text-muted">No proposals yet.</p> : <ul className="space-y-4">{q.proposals.map((p: any) => (
                <li key={p.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/providers/${p.provider.slug}`} className="font-black">{p.provider.displayName}</Link><span className="flex items-center gap-2"><b>{decimal(p.estimatedCost, p.currency)}</b><StatusBadge status={p.status} /></span></div>
                  <VerificationBadge status={p.provider.verificationStatus} />
                  <p className="mt-2 text-sm text-body"><b>Solution:</b> {p.solution}</p>
                  <p className="mt-1 text-sm text-body"><b>Scope:</b> {p.scope}</p>
                  <p className="mt-1 text-sm text-body"><b>Deliverables:</b> {p.deliverables}</p>
                  <p className="mt-1 text-sm text-body"><b>Timeline:</b> {p.timeline}</p>
                  {p.experience && <p className="mt-1 text-sm text-body"><b>Experience:</b> {p.experience}</p>}
                  {q.role === 'owner' && ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'].includes(p.status) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button className="btn-primary py-1.5 text-sm" onClick={() => act(() => api.patch(`/proposals/${p.id}`, { status: 'ACCEPTED' }), 'Proposal accepted — a collaboration has been created.')}>Accept</button>
                      {p.status !== 'SHORTLISTED' && <button className="btn-ghost py-1.5 text-sm" onClick={() => act(() => api.patch(`/proposals/${p.id}`, { status: 'SHORTLISTED' }))}>Shortlist</button>}
                      <button className="btn-ghost py-1.5 text-sm" onClick={() => act(() => api.patch(`/proposals/${p.id}`, { status: 'REJECTED' }))}>Decline</button>
                    </div>
                  )}
                  {q.role === 'viewer' && ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'].includes(p.status) && <button className="btn-ghost mt-3 py-1.5 text-sm" onClick={() => act(() => api.patch(`/proposals/${p.id}`, { status: 'WITHDRAWN' }))}>Withdraw</button>}
                </li>
              ))}</ul>}
            </Card>
          )}
          {q.role === 'viewer' && open && q.myProviderId && !q.proposals.length && <ProposalForm id={id} onDone={() => act(async () => undefined, 'Proposal submitted. The requester will be notified.')} />}
          {q.role === 'viewer' && open && !q.myProviderId && <Card><p className="text-sm">Want to respond? <Link href="/dashboard/provider" className="font-extrabold text-brand">Create a provider profile</Link> first.</p></Card>}

          {q.collaborations?.length > 0 && <Card><h2 className="mb-2 font-black">Collaborations</h2>{q.collaborations.map((c: any) => <Link key={c.id} href={`/collaborations/${c.id}`} className="block font-bold">{c.title} <StatusBadge status={c.status} /></Link>)}</Card>}
          {q.role === 'facilitator' && open && <FacilitatorTools q={q} act={act} />}
        </div>

        <aside className="space-y-5">
          {q.role !== 'viewer' && (
            <Card>
              <h2 className="mb-3 font-black">Suggested matches</h2>
              {q.matches.length ? <ul className="space-y-2">{q.matches.map((m: any) => <li key={m.id} className="text-sm"><Link href={`/providers/${m.provider.slug}`} className="font-bold">{m.provider.displayName}</Link> <StatusBadge status={m.status} />{m.note && <p className="text-muted">{m.note}</p>}</li>)}</ul> : <p className="text-sm text-muted">A facilitator will suggest providers here.</p>}
              {q.introductions?.length > 0 && <p className="mt-3 text-sm">{q.introductions.length} introduction{q.introductions.length > 1 ? 's' : ''} made — see <Link href="/messages" className="font-bold">Messages</Link>.</p>}
            </Card>
          )}
          {q.role !== 'viewer' && activity.data && (
            <Card><h2 className="mb-3 font-black">Activity</h2><ol className="space-y-1.5 text-sm">{activity.data.map((a: any) => <li key={a.id}><span className="text-muted">{timeAgo(a.createdAt)}</span> · {humanize(a.action.replace(/\./g, '_'))}{a.detail?.provider && <> — {a.detail.provider}</>}</li>)}</ol></Card>
          )}
          {(q.role === 'owner' || q.role === 'facilitator') && open && <CloseForm id={id} act={act} />}
        </aside>
      </div>
    </>
  );
}

function ProposalForm({ id, onDone }: { id: string; onDone: () => void }) {
  const [f, setF] = useState({ solution: '', scope: '', deliverables: '', timeline: '', estimatedCost: '', experience: '' });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cost = toDecimalString(f.estimatedCost);
  const t = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }) });
  return (
    <Card>
      <h2 className="mb-3 text-lg font-black">Submit a proposal</h2>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (!cost) return; setBusy(true); setErr(null); try { await api.post(`/facilitation/${id}/proposals`, { ...f, estimatedCost: cost, experience: f.experience || undefined }); onDone(); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); } }}>
        <Field label="Proposed solution" hint="At least 20 characters."><textarea className="field" rows={3} required minLength={20} maxLength={6000} {...t('solution')} /></Field>
        <Field label="Scope of work"><textarea className="field" rows={3} required minLength={10} maxLength={6000} {...t('scope')} /></Field>
        <Field label="Deliverables"><textarea className="field" rows={2} required minLength={10} maxLength={4000} {...t('deliverables')} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Timeline"><input className="field" required minLength={2} maxLength={200} {...t('timeline')} /></Field><Field label="Estimated cost"><input className="field" inputMode="decimal" required {...t('estimatedCost')} /></Field></div>
        <Field label="Relevant experience (optional)"><textarea className="field" rows={2} maxLength={4000} {...t('experience')} /></Field>
        <InlineError msg={err} />
        <button className="btn-primary" disabled={busy || !cost}>Submit proposal</button>
      </form>
    </Card>
  );
}

function FacilitatorTools({ q, act }: { q: any; act: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }) {
  const [search, setSearch] = useState('');
  const found = useApi<{ items: any[] }>(search.length >= 2 ? `/providers?q=${encodeURIComponent(search)}&pageSize=8` : null);
  const [note, setNote] = useState('');
  return (
    <Card>
      <h2 className="mb-3 text-lg font-black">Facilitator tools</h2>
      {!q.assignedFacilitator && <button className="btn-dark mb-4 py-2 text-sm" onClick={() => act(() => api.post(`/facilitation/${q.id}/assign`, {}), 'Assigned to you')}>Assign to me</button>}
      <Field label="Find a provider to match"><input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, skill or service" /></Field>
      <Field label="Note for the requester / introduction" className="mt-3"><textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why this provider fits (introductions need 10+ characters)" /></Field>
      <ul className="mt-3 space-y-2">{found.data?.items.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm"><span><b>{p.displayName}</b> <span className="text-muted">{p.country}</span></span>
          <span className="flex gap-2"><button className="btn-ghost py-1 text-xs" onClick={() => act(() => api.post(`/facilitation/${q.id}/matches`, { providerId: p.id, note: note || undefined }), 'Match added')}>Suggest</button>
            <button className="btn-dark py-1 text-xs" disabled={note.length < 10} onClick={() => act(() => api.post(`/facilitation/${q.id}/introductions`, { providerId: p.id, note }), 'Introduction sent — a shared conversation was created.')}>Introduce</button></span></li>
      ))}</ul>
    </Card>
  );
}

function CloseForm({ id, act }: { id: string; act: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }) {
  const [outcome, setOutcome] = useState('');
  return (
    <Card>
      <h2 className="mb-2 font-black">Close this request</h2>
      <textarea className="field" rows={2} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="Outcome (at least 5 characters)" aria-label="Outcome" />
      <div className="mt-2 flex gap-2"><button className="btn-dark py-1.5 text-sm" disabled={outcome.length < 5} onClick={() => act(() => api.post(`/facilitation/${id}/close`, { outcome }), 'Closed')}>Close</button><button className="btn-ghost py-1.5 text-sm" disabled={outcome.length < 5} onClick={() => act(() => api.post(`/facilitation/${id}/cancel`, { outcome }), 'Cancelled')}>Cancel request</button></div>
    </Card>
  );
}
