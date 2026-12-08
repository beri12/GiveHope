'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { api, ApiError, NetworkError, tokens } from '@/lib/api';

export function AuthForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get('next') ?? '/dashboard';
  const [mode, setMode] = useState<'in' | 'up'>(sp.get('mode') === 'up' ? 'up' : 'in');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = mode === 'in' ? await api.login(form.email, form.password) : await api.register(form.name, form.email, form.password);
      tokens.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      router.push(next);
    } catch (err) {
      setError(err instanceof NetworkError ? 'Cannot reach the server. Is the API running?' : err instanceof ApiError ? err.message : 'Something went wrong');
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-[18px]">
      <h1 className="text-[32px] font-black tracking-tight">{mode === 'in' ? 'Welcome back' : 'Create your account'}</h1>
      <div className="flex rounded-full bg-neutral-100 p-1" role="tablist">
        {(['in', 'up'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(''); }}
            className={clsx('flex-1 rounded-full p-2.5 font-extrabold', mode === m && 'bg-white shadow-sm')}>
            {m === 'in' ? 'Sign in' : 'Sign up'}
          </button>
        ))}
      </div>
      {mode === 'up' && (
        <label className="label">Full name<input required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></label>
      )}
      <label className="label">Email<input required type="email" className="field" placeholder="you@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
      <label className="label">Password
        <input required type="password" minLength={mode === 'up' ? 8 : 1} className="field" placeholder="At least 8 characters"
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
      </label>
      {error && <p className="text-sm font-bold text-error">{error}</p>}
      <button disabled={busy} className="btn-primary py-4 font-black">{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
      {mode === 'up' && <p className="text-center text-[13px] leading-normal text-muted">By signing up you agree to our <a href="#">Terms</a> and <a href="#">Privacy Policy</a>.</p>}
    </form>
  );
}
