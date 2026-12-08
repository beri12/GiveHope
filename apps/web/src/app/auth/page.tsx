'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/api';
import { Field, InlineError, Loading } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';

const TYPES: [string, string, string][] = [
  ['FOUNDER', 'Founder or innovator', 'Publish ideas and build projects'],
  ['NGO', 'NGO or nonprofit', 'Run campaigns and programmes'],
  ['BUSINESS', 'Business', 'Sponsor, partner and run CSR'],
  ['MENTOR', 'Mentor', 'Support founders with your experience'],
  ['SERVICE_PROVIDER', 'Service provider', 'Offer professional services'],
  ['INVESTOR', 'Investor', 'Discover ventures (information only)'],
];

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
      <div className="hidden flex-col justify-between bg-brand-soft p-12 lg:flex">
        <Logo />
        <div>
          <h2 className="text-4xl font-black leading-tight">One account for fundraising, ideas, projects and partnerships.</h2>
          <ul className="mt-6 space-y-2 font-bold text-body">
            <li>• Raise and give money with confirmed payments and receipts</li>
            <li>• Share ideas without exposing confidential details</li>
            <li>• Find funding opportunities, mentors and partners</li>
          </ul>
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
