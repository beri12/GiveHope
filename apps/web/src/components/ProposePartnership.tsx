'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Field, InlineError } from '@/components/ui';
import { OrgPicker } from '@/components/forms';

/** Sends a partnership request to a person or an organization. A request is not an agreement. */
export function ProposePartnership({ toUserId, toOrgId, name }: { toUserId?: string; toOrgId?: string; name: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', message: '', fromOrgId: '' });
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!user) return <Link href="/auth" className="btn-ghost w-full py-2.5 text-sm hover:no-underline">Sign in to propose a partnership</Link>;
  if (toUserId === user.id) return null;
  if (done) return <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">Request sent to {name}. Follow it in <Link href="/dashboard/partnerships">Partnerships</Link>.</p>;
  if (!open) return <button className="btn-ghost w-full py-2.5 text-sm" onClick={() => setOpen(true)}>Propose a partnership</button>;
  return (
    <form className="space-y-3 rounded-2xl border border-line p-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr(null);
      try { await api.post('/partnerships', { title: f.title.trim(), message: f.message.trim(), ...(toUserId ? { toUserId } : {}), ...(toOrgId ? { toOrgId } : {}), ...(f.fromOrgId ? { fromOrgId: f.fromOrgId } : {}) }); setDone(true); }
      catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
    }}>
      <Field label="What would you like to do together?"><input className="field" required minLength={5} maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Message" hint="Who you are, what you propose, and what you hope each side brings."><textarea className="field" rows={4} required minLength={20} maxLength={4000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      <OrgPicker value={f.fromOrgId} onChange={(v) => setF({ ...f, fromOrgId: v })} label="Propose on behalf of" />
      <InlineError msg={err} />
      <div className="flex gap-2"><button className="btn-primary py-2 text-sm" disabled={busy}>Send request</button><button type="button" className="btn-ghost py-2 text-sm" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
