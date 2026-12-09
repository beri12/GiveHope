'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/api';
import { Field, InlineError, Loading } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { Logo } from '@/components/layout/Logo';
import { ACCOUNT_TYPES } from '@/lib/categories';

const TYPES = ACCOUNT_TYPES;

function AuthInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { login, register, user, ready } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(sp.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [types, setTypes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const next = sp.get('next')?.startsWith('/') && !sp.get('next')?.startsWith('//') ? sp.get('next')! : '/dashboard';
  useEffect(() => { if (ready && user) router.replace(next); }, [ready, user, next, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register({ name: form.name, email: form.email, password: form.password, accountTypes: types });
      router.replace(next);
    } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  }

  return (
    <div className="grid min-h-[80vh] lg:grid-cols-2">
      <div className="hidden flex-col justify-between gap-8 bg-sand p-12 lg:flex">
        <Logo />
        <div>
          <h2 className="text-4xl font-semibold leading-tight">One account for fundraising, ideas, projects and partnerships.</h2>
          <ul className="mt-6 space-y-3 text-body">
            {['Raise and give money with confirmed payments and receipts', 'Share ideas without exposing confidential details', 'Find funding opportunities, mentors and partners'].map((t) => (
              <li key={t} className="flex gap-3"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">✓</span>{t}</li>
            ))}
          </ul>
          <Photo slot="auth" alt="" className="mt-10 aspect-[16/10] w-full max-w-lg rounded-lg" />
        </div>
        <p className="text-sm text-muted">You can add or change account types later in settings.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md space-y-4">
          <h1 className="text-3xl font-black">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="text-sm text-muted">{mode === 'login' ? 'New here? ' : 'Already have an account? '}
            <button type="button" className="font-extrabold text-brand" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(null); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
          {mode === 'register' && <Field label="Full name"><input className="field" required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>}
          <Field label="Email"><input className="field" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Password" hint={mode === 'register' ? 'At least 8 characters.' : undefined}><input className="field" type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          {mode === 'register' && (
            <fieldset>
              <legend className="mb-2 text-sm font-extrabold">How will you use Givora? <span className="font-semibold text-muted">(optional, pick any)</span></legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TYPES.map(([k, l, d]) => (
                  <label key={k} className={clsx('cursor-pointer rounded-xl border p-3 text-sm', types.includes(k) ? 'border-brand bg-brand-soft' : 'border-line')}>
                    <input type="checkbox" className="sr-only" checked={types.includes(k)} onChange={() => setTypes(types.includes(k) ? types.filter((t) => t !== k) : [...types, k])} />
                    <span className="block font-black">{l}</span><span className="text-xs text-muted">{d}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <InlineError msg={err} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          {mode === 'register' && <p className="text-xs text-muted">By creating an account you agree to use Givora honestly. See the <Link href="/help#trust" className="font-bold">trust & safety guidelines</Link>.</p>}
        </form>
      </div>
    </div>
  );
}

export default function AuthPage() { return <Suspense fallback={<Loading />}><AuthInner /></Suspense>; }
