'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ChevronLeft, Lock } from 'lucide-react';
import clsx from 'clsx';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { Cover } from '@/components/campaign/Cover';
import { DemoBadge, ErrorState, Field, InlineError, Loading, Progress, VerificationBadge } from '@/components/ui';

const AMOUNTS = [10, 25, 50, 100, 250, 500];
const TIPS = [0, 5, 10, 15];
/** Same integer half-up rounding the API uses, so the preview matches the charge. */
const pctOf = (cents: number, pct: number) => Math.floor((cents * pct * 100 + 5000) / 10000);

export default function DonatePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const c = useApi<any>(`/campaigns/${slug}`);
  const providers = useApi<{ key: string; testMode: boolean }[]>('/payments/providers');
  const settings = useApi<{ fees: { disclosure: string } }>('/settings/public');
  const [amount, setAmount] = useState('50');
  const [tip, setTip] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', message: '', anonymous: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // One key per donation attempt so a double-click or retry never creates two payments.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const whole = /^\d{1,7}$/.test(amount) ? Number(amount) : 0;
  const cents = whole * 100;
  const tipCents = pctOf(cents, tip);
  const provider = providers.data?.[0];
  const name = form.name || user?.name || '';
  const email = form.email || user?.email || '';
  const valid = whole >= 1 && name.trim().length > 0 && /.+@.+\..+/.test(email);
  const cur = c.data?.currency ?? 'usd';
  const total = useMemo(() => money(cents + tipCents, cur, { exact: true }), [cents, tipCents, cur]);

  if (c.loading) return <Loading />;
  if (c.error || !c.data) return <div className="container py-16"><ErrorState error={c.error ?? 'Not found'} onRetry={c.reload} /></div>;
  const camp = c.data;
  if (camp.status !== 'ACTIVE') return <div className="container py-16"><ErrorState error="This fundraiser is not accepting donations." /></div>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !provider) return;
    setBusy(true); setErr(null);
    try {
      const r = await api.post<{ checkoutUrl: string }>('/donations', {
        campaignId: camp.id, amount: whole, tipPercent: tip, donorName: name.trim(), donorEmail: email.trim(),
        anonymous: form.anonymous, message: form.message.trim() || undefined, provider: provider.key, idempotencyKey,
      });
      window.location.assign(r.checkoutUrl); // hand off to the payment provider's hosted checkout
    } catch (x) { setErr(errorMessage(x)); setBusy(false); }
  }

  return (
    <div className="container max-w-5xl py-10">
      <Link href={`/campaigns/${camp.slug}`} className="inline-flex items-center gap-1 text-sm font-bold text-muted"><ChevronLeft className="h-4 w-4" />Back to fundraiser</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-[1.3fr_1fr]">
        <form onSubmit={submit} className="min-w-0 space-y-6 rounded-3xl border border-line bg-white p-5 shadow-soft md:p-8">
          <h1 className="text-2xl font-black">Make a donation</h1>
          {providers.data && providers.data.length === 0 && <ErrorState error="Online payments are not configured on this server yet, so donations cannot be taken." />}
          {provider?.testMode && <p className="rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">Test mode — this server uses a sandbox payment provider. No real money will move.</p>}

          <fieldset>
            <legend className="mb-2 text-sm font-extrabold">Amount ({cur.toUpperCase()})</legend>
            <div className="grid grid-cols-3 gap-2">
              {AMOUNTS.map((a) => <button type="button" key={a} onClick={() => setAmount(String(a))} className={clsx('rounded-xl border py-3 font-black', amount === String(a) ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line')}>{money(a * 100, cur)}</button>)}
            </div>
            <label className="mt-2 flex items-center gap-2 rounded-xl border border-line px-3"><span className="font-bold text-muted">Other</span>
              <input inputMode="numeric" aria-label="Custom amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 7))} className="min-w-0 flex-1 py-3 text-lg font-black" /></label>
          </fieldset>

          <fieldset>
            <legend className="mb-1 text-sm font-extrabold">Optional tip to Givora</legend>
            <p className="mb-2 text-xs text-muted">Entirely optional. It does not change what the fundraiser receives.</p>
            <div className="flex flex-wrap gap-2">{TIPS.map((t) => <button type="button" key={t} onClick={() => setTip(t)} className={clsx('chip', tip === t ? 'border-ink bg-ink text-white' : 'border-line')}>{t === 0 ? 'No tip' : `${t}%`}</button>)}</div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name"><input className="field" required value={form.name || user?.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></Field>
            <Field label="Email for your receipt" hint="Never shown publicly."><input className="field" type="email" required value={form.email || user?.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
          </div>
          <Field label="Message of support (optional)"><textarea className="field" rows={3} maxLength={500} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} />Hide my name from the public donor list</label>

          <div className="rounded-2xl bg-surface p-4 text-sm">
            <div className="flex justify-between"><span>Donation</span><b>{money(cents, cur, { exact: true })}</b></div>
            <div className="flex justify-between"><span>Tip</span><b>{money(tipCents, cur, { exact: true })}</b></div>
            <div className="mt-2 flex justify-between border-t border-line pt-2 text-base"><span className="font-black">Total</span><b>{total}</b></div>
            {settings.data && <p className="mt-2 text-xs text-muted">{settings.data.fees.disclosure}</p>}
          </div>
          <InlineError msg={err} />
          <button className="btn-primary w-full" disabled={!valid || busy || !provider}><Lock className="h-4 w-4" />{busy ? 'Redirecting to secure checkout…' : `Continue to payment · ${total}`}</button>
          <p className="text-center text-xs text-muted">You’ll enter payment details on the payment provider’s secure page. Givora never sees or stores your card number.</p>
        </form>

        <aside className="self-start overflow-hidden rounded-3xl border border-line">
          <div className="h-40"><Cover src={camp.coverUrl} alt={camp.title} /></div>
          <div className="space-y-2 p-5">
            <div className="flex gap-1.5"><DemoBadge show={camp.isDemo} /><VerificationBadge status={camp.verificationStatus} /></div>
            <p className="font-black">{camp.title}</p>
            <p className="text-sm text-muted">Organized by {camp.organizer?.name}</p>
            <Progress pct={camp.pct} />
            <p className="text-sm"><b>{money(camp.raisedCents, cur)}</b> of {money(camp.goalCents, cur)}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
