'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { decimal, humanize, shortDate, timeAgo } from '@/lib/format';
import { Card, ErrorState, Field, InlineError, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { MessageButton } from '@/components/social';

const NEXT: Record<string, { provider?: string; owner?: string }> = {
  PENDING: { provider: 'IN_PROGRESS' },
  IN_PROGRESS: { provider: 'DELIVERED' },
  DELIVERED: { owner: 'ACCEPTED' },
};

export default function CollaborationPage() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  const c = useApi<any>(user ? `/collaborations/${id}` : null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!ready || !user || c.loading) return <Loading />;
  if (c.error || !c.data) return <div className="container py-16"><ErrorState error={c.error ?? 'Not found'} /></div>;
  const k = c.data;
  const active = k.status === 'ACTIVE';
  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setErr(null); setMsg(null);
    try { await fn(); await c.reload(); if (ok) setMsg(ok); } catch (x) { setErr(errorMessage(x)); }
  };
  const myFeedback = k.feedback?.find((f: any) => f.authorId === user.id);
  const counterpart = k.isOwner ? k.provider?.userId : k.ownerId;

  return (
    <>
      <PageHeader
        eyebrow="Collaboration"
        title={k.title}
        body={<span className="flex flex-wrap items-center gap-2 text-base"><StatusBadge status={k.status} /><span>Requester: <b>{k.owner?.name}</b></span>{k.provider && <span>Provider: <Link className="font-bold" href={`/providers/${k.provider.slug}`}>{k.provider.displayName}</Link></span>}</span>}
        actions={counterpart && counterpart !== user.id ? <MessageButton recipientId={counterpart} subject={k.title} label={k.isOwner ? 'Message provider' : 'Message requester'} /> : undefined}
      />
      <div className="container grid gap-8 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {msg && <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
          <InlineError msg={err} />
          <Card>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-black">Deliverables</h2></div>
            {k.deliverables.length === 0 ? <p className="text-sm text-muted">No deliverables recorded yet. Either side can add the deliverables agreed in the proposal.</p> : (
              <ul className="divide-y divide-line">
                {k.deliverables.map((d: any) => {
                  const step = NEXT[d.status];
                  const mine = k.isProvider ? step?.provider : k.isOwner ? step?.owner : undefined;
                  return (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-bold">{d.title}</p>
                        <p className="text-xs text-muted">{d.dueDate ? `Due ${shortDate(d.dueDate)}` : 'No due date'}{d.evidenceUrl && <> · <a href={d.evidenceUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-bold text-brand">Evidence</a></>}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={d.status} />
                        {active && mine && <DeliverableAction cid={id} d={d} next={mine} act={act} />}
                        {active && k.isOwner && d.status === 'DELIVERED' && <button className="btn-ghost py-1.5 text-sm" onClick={() => act(() => api.patch(`/collaborations/${id}/deliverables/${d.id}`, { status: 'IN_PROGRESS' }), 'Sent back for more work.')}>Request changes</button>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {active && <AddDeliverable id={id} act={act} />}
          </Card>

          {active && k.isOwner && <CompleteForm id={id} act={act} />}
          {k.status === 'COMPLETED' && (
            <Card>
              <h2 className="mb-2 text-lg font-black">Outcome</h2>
              <p className="text-body">{k.outcome}</p>
              {k.completedAt && <p className="mt-1 text-xs text-muted">Completed {shortDate(k.completedAt)}</p>}
              <div className="mt-4 space-y-3">
                {k.feedback?.map((f: any) => <div key={f.id} className="rounded-xl bg-surface p-3 text-sm"><b>{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</b>{f.comment && <p className="mt-1">{f.comment}</p>}<p className="text-xs text-muted">{f.authorId === user.id ? 'Your feedback' : 'Feedback from the other party'} · {timeAgo(f.createdAt)}</p></div>)}
              </div>
              {!myFeedback && (k.isOwner || k.isProvider) && <FeedbackForm id={id} act={act} isOwner={k.isOwner} />}
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          {k.proposal && (
            <Card>
              <h2 className="mb-2 font-black">Accepted proposal</h2>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-muted">Estimated cost</dt><dd className="font-bold">{decimal(k.proposal.estimatedCost, k.proposal.currency)}</dd>
                <dt className="text-muted">Timeline</dt><dd className="font-bold">{k.proposal.timeline}</dd>
              </dl>
              <p className="mt-3 text-sm"><b>Scope:</b> {k.proposal.scope}</p>
              <p className="mt-1 text-sm"><b>Deliverables:</b> {k.proposal.deliverables}</p>
              <p className="mt-3 text-xs text-muted">Givora records the agreed scope but does not hold or move money for service work. Payment terms are between the two parties.</p>
            </Card>
          )}
          {k.request && <Card><p className="text-sm">From partner request <Link href={`/partners/requests/${k.request.id}`} className="font-bold text-brand">{k.request.title}</Link></p></Card>}
          <Card>
            <h2 className="mb-2 font-black">Activity</h2>
            {k.activity?.length ? <ul className="space-y-2 text-sm">{k.activity.map((a: any) => <li key={a.id}><b>{humanize(a.action.replace(".", " "))}</b> <span className="text-muted">· {a.actorId === user.id ? "You" : "Another participant"} · {timeAgo(a.createdAt)}</span></li>)}</ul> : <p className="text-sm text-muted">No activity yet.</p>}
          </Card>
        </aside>
      </div>
    </>
  );
}

type Act = (fn: () => Promise<unknown>, ok?: string) => Promise<void>;

function DeliverableAction({ cid, d, next, act }: { cid: string; d: any; next: string; act: Act }) {
  const [url, setUrl] = useState(d.evidenceUrl ?? '');
  const [open, setOpen] = useState(false);
  if (next !== 'DELIVERED') {
    return <button className="btn-primary py-1.5 text-sm" onClick={() => act(() => api.patch(`/collaborations/${cid}/deliverables/${d.id}`, { status: next }), `Marked ${humanize(next).toLowerCase()}.`)}>{next === 'ACCEPTED' ? 'Accept' : 'Start work'}</button>;
  }
  if (!open) return <button className="btn-primary py-1.5 text-sm" onClick={() => setOpen(true)}>Mark delivered</button>;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); void act(() => api.patch(`/collaborations/${cid}/deliverables/${d.id}`, { status: 'DELIVERED', ...(url.trim() ? { evidenceUrl: url.trim() } : {}) }), 'Marked delivered. The requester can now accept it.'); }}>
      <input className="field py-1.5 text-sm" placeholder="Evidence link (optional, https://…)" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button className="btn-primary py-1.5 text-sm">Confirm</button>
    </form>
  );
}

function AddDeliverable({ id, act }: { id: string; act: Act }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  return (
    <form className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); void act(() => api.post(`/collaborations/${id}/deliverables`, { title: title.trim(), ...(due ? { dueDate: new Date(due).toISOString() } : {}) }), 'Deliverable added.').then(() => { setTitle(''); setDue(''); }); }}>
      <Field label="New deliverable" className="flex-1"><input className="field" required minLength={3} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Due date"><input type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
      <button className="btn-ghost">Add</button>
    </form>
  );
}

function CompleteForm({ id, act }: { id: string; act: Act }) {
  const [outcome, setOutcome] = useState('');
  return (
    <Card>
      <h2 className="mb-2 font-black">Close the collaboration</h2>
      <p className="mb-3 text-sm text-muted">Describe what was delivered. Once closed, both sides can leave feedback.</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (confirm('Mark this collaboration as completed?')) void act(() => api.post(`/collaborations/${id}/complete`, { outcome: outcome.trim() }), 'Collaboration completed.'); }}>
        <textarea className="field min-h-[90px]" required minLength={5} maxLength={4000} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="What was delivered and what changed as a result" />
        <button className="btn-dark">Mark completed</button>
      </form>
    </Card>
  );
}

function FeedbackForm({ id, act, isOwner }: { id: string; act: Act; isOwner: boolean }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  return (
    <form className="mt-4 space-y-3 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); void act(() => api.post(`/collaborations/${id}/feedback`, { rating, ...(comment.trim() ? { comment: comment.trim() } : {}) }), 'Thanks — feedback recorded.'); }}>
      <h3 className="font-black">Leave feedback</h3>
      {isOwner && <p className="text-xs text-muted">Your rating is also published as a review on the provider&apos;s profile.</p>}
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? 'text-warning' : 'text-line'}`}>★</button>)}
      </div>
      <textarea className="field min-h-[80px]" maxLength={3000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional comment" />
      <button className="btn-primary">Submit feedback</button>
    </form>
  );
}
