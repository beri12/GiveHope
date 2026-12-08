'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState<string | null>(null);
  return (
    <form className="flex w-full max-w-md flex-col gap-2 sm:flex-row" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr(null);
      try { await api.post('/newsletter', { email }); setState('done'); } catch (x) { setErr(errorMessage(x)); setState('idle'); }
    }}>
      {state === 'done' ? <p role="status" className="font-extrabold">Thanks — you’re subscribed. You can unsubscribe from any email.</p> : (
        <>
          <label className="sr-only" htmlFor="nl-email">Email address</label>
          <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field flex-1 bg-white text-ink" />
          <button className="btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Subscribing…' : 'Subscribe'}</button>
        </>
      )}
      {err && <p role="alert" className="text-sm font-bold text-error">{err}</p>}
    </form>
  );
}
