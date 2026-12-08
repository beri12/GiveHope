'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { Card, Empty, InlineError, StatusBadge } from '@/components/ui';
import { humanize, timeAgo } from '@/lib/format';
import { PostUpdate } from './PostUpdate';

export function InnovationInbox({ id }: { id: string }) {
  const router = useRouter();
  const offers = useApi<any[]>(`/innovations/${id}/support`);
  const feedback = useApi<any[]>(`/innovations/${id}/feedback`);
  const [err, setErr] = useState<string | null>(null);
  const respond = async (rid: string, status: string) => { try { await api.patch(`/innovations/support/${rid}`, { status }); await offers.reload(); } catch (x) { setErr(errorMessage(x)); } };
  return (
    <div className="container max-w-3xl space-y-6 pb-16">
      <Card>
        <h2 className="text-lg font-black">Support offers</h2>
        <InlineError msg={err} />
        {offers.data?.length ? <ul className="mt-3 divide-y divide-line">{offers.data.map((o) => (
          <li key={o.id} className="py-3">
            <p className="text-sm"><b>{o.from?.name ?? 'Member'}</b> offers <b>{humanize(o.type)}</b> · {timeAgo(o.createdAt)} <StatusBadge status={o.status} /></p>
            <p className="mt-1 text-body">{o.message}</p>
            {o.status === 'PENDING' && <div className="mt-2 flex gap-2"><button className="btn-dark py-1.5 text-sm" onClick={() => respond(o.id, 'ACCEPTED')}>Accept</button><button className="btn-ghost py-1.5 text-sm" onClick={() => respond(o.id, 'DECLINED')}>Decline</button></div>}
            {o.status === 'ACCEPTED' && <button className="btn-ghost mt-2 py-1.5 text-sm" onClick={() => respond(o.id, 'COMPLETED')}>Mark completed</button>}
          </li>
        ))}</ul> : <Empty title="No offers yet" body="Mentors and collaborators can offer support from your public page once it’s published." />}
      </Card>
      <Card>
        <h2 className="text-lg font-black">Private feedback</h2>
        {feedback.data?.length ? <ul className="mt-3 space-y-3">{feedback.data.map((f) => <li key={f.id}><p className="text-xs text-muted">{f.author?.name ?? 'Member'} · {timeAgo(f.createdAt)}</p><p className="text-body">{f.body}</p></li>)}</ul> : <p className="mt-2 text-sm text-muted">No feedback yet.</p>}
      </Card>
      <Card><h2 className="mb-3 text-lg font-black">Post an update</h2><PostUpdate endpoint={`/innovations/${id}/updates`} /></Card>
      <Card>
        <h2 className="text-lg font-black">Ready to build?</h2>
        <p className="mt-1 text-sm text-body">Create a draft project from this idea to plan a budget, milestones and funding.</p>
        <button className="btn-primary mt-3" onClick={async () => { try { const p = await api.post(`/innovations/${id}/project`); router.push(`/dashboard/projects/${p.id}`); } catch (x) { setErr(errorMessage(x)); } }}>Create a project from this idea</button>
      </Card>
    </div>
  );
}
