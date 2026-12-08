'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { Field, InlineError } from '@/components/ui';

export function PostUpdate({ endpoint, kinds, onPosted }: { endpoint: string; kinds?: [string, string][]; onPosted?: () => void }) {
  const [f, setF] = useState({ title: '', body: '', kind: kinds?.[0]?.[0] ?? '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState<string | null>(null);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr(null);
      try { await api.post(endpoint, { title: f.title, body: f.body, ...(kinds ? { kind: f.kind } : {}) }); setF({ ...f, title: '', body: '' }); setState('done'); onPosted?.(); } catch (x) { setErr(errorMessage(x)); setState('idle'); }
    }}>
      {kinds && <div className="flex gap-2">{kinds.map(([v, l]) => <label key={v} className="flex items-center gap-1 text-sm font-bold"><input type="radio" name="kind" checked={f.kind === v} onChange={() => setF({ ...f, kind: v })} />{l}</label>)}</div>}
      <Field label="Title"><input className="field" required minLength={3} maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Update"><textarea className="field" rows={4} required minLength={10} maxLength={8000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      <InlineError msg={err} />
      {state === 'done' && <p role="status" className="text-sm font-bold text-success">Posted. Followers have been notified.</p>}
      <button className="btn-dark py-2 text-sm" disabled={state === 'busy'}>Post update</button>
    </form>
  );
}
