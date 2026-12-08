'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Field, InlineError, StatusBadge } from '@/components/ui';
import { humanize } from '@/lib/format';

export function ManagerBanner({ status, note, editHref }: { status: string; note?: string | null; editHref: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 text-sm">
      <span className="font-bold">You manage this page · status <StatusBadge status={status} />{note && <span className="ml-2 text-amber-800">Moderator note: “{note}”</span>}</span>
      <Link href={editHref} className="btn-dark px-4 py-2 text-sm hover:no-underline">Manage</Link>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-t border-line py-8"><h2 className="mb-4 text-xl font-black">{title}</h2>{children}</section>;
}

/** A small "offer help" form posting {type, message} to an endpoint. Requires sign-in. */
export function OfferForm({ endpoint, types, cta, intro, done }: { endpoint: string; types: string[]; cta: string; intro: string; done: string }) {
  const { user } = useAuth();
  const [type, setType] = useState(types[0]);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [err, setErr] = useState<string | null>(null);
  if (!user) return <p className="text-sm text-muted"><Link href="/auth" className="font-extrabold text-brand">Sign in</Link> to {cta.toLowerCase()}.</p>;
  if (state === 'sent') return <p role="status" className="rounded-xl bg-green-50 p-3 text-sm font-bold text-success">{done}</p>;
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr(null);
      try { await api.post(endpoint, { type, message }); setState('sent'); } catch (x) { setErr(errorMessage(x)); setState('idle'); }
    }}>
      <p className="text-sm text-body">{intro}</p>
      <Field label="Type of support"><select className="field" value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</select></Field>
      <Field label="Message" hint="At least 20 characters. Say what you can offer and how to work together."><textarea className="field" rows={4} minLength={10} maxLength={3000} required value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
      <InlineError msg={err} />
      <button className="btn-primary w-full" disabled={state === 'busy'}>{cta}</button>
    </form>
  );
}
