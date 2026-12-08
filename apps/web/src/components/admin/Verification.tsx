'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { humanize, timeAgo } from '@/lib/format';
import { Card, Empty, InlineError, Loading, VerificationBadge } from '@/components/ui';

/** Reviewers see evidence here only. Decisions need a note and are written to the audit log. */
export function VerificationQueue() {
  const q = useApi<any[]>('/verifications/queue');
  if (q.loading) return <Loading />;
  if (!q.data?.length) return <Empty title="No verification requests waiting" body="You only see request types your role may decide." />;
  return <div className="space-y-4">{q.data.map((v) => <Request key={v.id} v={v} done={q.reload} />)}</div>;
}

function Request({ v, done }: { v: any; done: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [expires, setExpires] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const ev = (v.evidence ?? {}) as Record<string, any>;
  const decide = async (status: string) => {
    if (note.trim().length < 3) { setErr('Record what you checked (at least a few words).'); return; }
    setErr(null);
    try { await api.patch(`/verifications/${v.id}`, { status, decisionNote: note.trim(), ...(expires && status === 'VERIFIED' ? { expiresAt: new Date(expires).toISOString() } : {}) }); await done(); } catch (x) { setErr(errorMessage(x)); }
  };
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase text-muted">{humanize(v.subjectType)}</p>
          {v.subject ? <Link href={v.subject.href} target="_blank" className="text-lg font-extrabold">{v.subject.name} ↗</Link> : <p className="font-bold">Item no longer exists</p>}
          <p className="text-sm text-muted">Requested by {v.requester?.name ?? 'unknown'} ({v.requester?.email}) · {timeAgo(v.createdAt)}</p>
        </div>
        <VerificationBadge status={v.status} />
      </div>
      <dl className="mt-3 space-y-1 text-sm">
        {ev.registrationNumber && <div><dt className="inline font-bold">Registration number: </dt><dd className="inline">{ev.registrationNumber}</dd></div>}
        {ev.website && <div><dt className="inline font-bold">Website: </dt><dd className="inline"><a href={ev.website} target="_blank" rel="noopener noreferrer nofollow">{ev.website}</a></dd></div>}
        {Array.isArray(ev.documents) && ev.documents.length > 0 && <div><dt className="font-bold">Documents</dt>{ev.documents.map((d: string) => <dd key={d}><a href={d} target="_blank" rel="noopener noreferrer nofollow" className="break-all">{d}</a></dd>)}</div>}
        {v.notes && <div><dt className="font-bold">Requester notes</dt><dd className="whitespace-pre-line">{v.notes}</dd></div>}
        {!ev.registrationNumber && !ev.website && !ev.documents?.length && !v.notes && <p className="text-muted">No evidence was provided. Ask for documents before verifying.</p>}
      </dl>
      <p className="mt-3 text-xs text-muted">Evidence is confidential. Do not copy it outside the review process.</p>
      <div className="mt-3 space-y-2">
        <textarea className="field text-sm" rows={2} maxLength={2000} placeholder="Decision note: what you checked, or what is missing (shown to the requester)" value={note} onChange={(e) => setNote(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><span className="font-bold">Verification expires (optional)</span><input type="date" className="field w-auto py-1.5 text-sm" value={expires} onChange={(e) => setExpires(e.target.value)} /></label>
        <InlineError msg={err} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary py-2 text-sm" onClick={() => decide('VERIFIED')}>Verify</button>
          {v.status === 'PENDING' && <button className="btn-ghost py-2 text-sm" onClick={() => decide('UNDER_REVIEW')}>Mark under review</button>}
          <button className="btn-ghost py-2 text-sm" onClick={() => decide('REJECTED')}>Reject</button>
        </div>
      </div>
    </Card>
  );
}
