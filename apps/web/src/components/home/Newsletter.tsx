'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('loading');
    try { await api.subscribe(email); setState('done'); } catch { setState('error'); }
  };

  return (
    <div data-reveal className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-brand-soft p-[clamp(32px,5vw,56px)]">
      <div className="flex-[1_1_360px]">
        <h2 className="text-[clamp(26px,3vw,34px)] font-black tracking-tight">Stories of impact, once a month</h2>
        <p className="mt-2 text-base text-body">Fundraisers worth knowing about and tips for running your own.</p>
      </div>
      {state === 'done' ? (
        <p className="flex-[1_1_380px] text-[17px] font-extrabold text-success">You&apos;re subscribed. Look out for our next issue.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-[1_1_380px] flex-col gap-2">
          <div className="flex gap-2 rounded-full bg-white p-1.5">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address"
              aria-label="Email address" className="min-w-0 flex-1 rounded-full px-4 py-2.5 text-base focus-visible:ring-0" />
            <button disabled={state === 'loading'} className="btn-primary px-5 py-3">Subscribe</button>
          </div>
          {state === 'error' && <p className="pl-4 text-sm font-bold text-error">Something went wrong. Please try again.</p>}
        </form>
      )}
    </div>
  );
}
