'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { Field, InlineError, VerificationBadge } from '@/components/ui';
import { lines } from '@/components/forms';

const WHAT: Record<string, string> = {
  USER: 'your identity',
  ORGANIZATION: 'that this organization is registered and that you may act for it',
  CAMPAIGN: 'that the fundraiser is genuine and the funds will reach the beneficiary',
  PROJECT: 'the project, its implementer and its budget',
  INNOVATION: 'that you are the owner of this idea',
  SERVICE_PROVIDER: 'your professional credentials',
  OPPORTUNITY: 'the funder and the source of this opportunity',
};

/**
 * Sends a verification request. Evidence goes only to the review team; it is never shown publicly.
 * The badge changes only when a reviewer records a decision.
 */
export function RequestVerification({ subjectType, subjectId, status, onDone }: { subjectType: string; subjectId: string; status?: string | null; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ registrationNumber: '', website: '', documents: '', notes: '' });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inProgress = status === 'PENDING' || status === 'UNDER_REVIEW';
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold">Verification:</span><VerificationBadge status={status ?? 'NOT_SUBMITTED'} /></div>
      {inProgress && <p className="text-sm text-muted">Your request is with the review team. You will be notified of the decision.</p>}
      {status === 'VERIFIED' && <p className="text-sm text-muted">Verified by the Givora review team. Verification can be reviewed again if details change.</p>}
      {!inProgress && status !== 'VERIFIED' && !open && <button className="btn-ghost py-2 text-sm" onClick={() => setOpen(true)}>{status === 'REJECTED' || status === 'EXPIRED' ? 'Request verification again' : 'Request verification'}</button>}
      {open && (
        <form className="space-y-3 rounded-2xl border border-line p-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr(null);
          const docs = lines(f.documents);
          if (docs.some((d) => !/^https?:\/\//.test(d))) { setErr('Document links must start with https://'); setBusy(false); return; }
          try {
            await api.post('/verifications', {
              subjectType, subjectId,
              evidence: { ...(f.registrationNumber ? { registrationNumber: f.registrationNumber } : {}), ...(f.website ? { website: f.website } : {}), ...(docs.length ? { documents: docs } : {}) },
              ...(f.notes.trim() ? { notes: f.notes.trim() } : {}),
            });
            setOpen(false); onDone?.();
          } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
        }}>
          <p className="text-sm text-body">Give reviewers what they need to confirm {WHAT[subjectType] ?? 'these details'}. Evidence is visible only to the review team.</p>
          {['ORGANIZATION', 'SERVICE_PROVIDER', 'PROJECT'].includes(subjectType) && <Field label="Registration or licence number (optional)"><input className="field" maxLength={80} value={f.registrationNumber} onChange={(e) => setF({ ...f, registrationNumber: e.target.value })} /></Field>}
          <Field label="Official website (optional)"><input className="field" type="url" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></Field>
          <Field label="Links to supporting documents (optional)" hint="One per line. Use private, access-controlled links where possible (file uploads are not available yet)."><textarea className="field" rows={3} value={f.documents} onChange={(e) => setF({ ...f, documents: e.target.value })} /></Field>
          <Field label="Notes for the reviewer (optional)"><textarea className="field" rows={3} maxLength={2000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          <InlineError msg={err} />
          <div className="flex gap-2"><button className="btn-primary py-2 text-sm" disabled={busy}>Send for review</button><button type="button" className="btn-ghost py-2 text-sm" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
    </div>
  );
}
