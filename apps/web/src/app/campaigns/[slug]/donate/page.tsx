'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, Heart, Lock } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '@/lib/api';
import { SITE_URL } from '@/lib/config';
import { money, money2 } from '@/lib/format';
import type { Campaign } from '@/lib/types';
import { gsap } from '@/lib/gsap';
import { Cover } from '@/components/campaign/Cover';
import { ProgressBar } from '@/components/campaign/ProgressBar';
import { ShareActions } from '@/components/campaign/ShareActions';

const AMOUNTS = [25, 50, 100, 250, 500, 1000];
const TIPS = [0, 10, 15, 20];
const METHODS = [['card', 'Card'], ['paypal', 'PayPal'], ['apple_pay', 'Apple Pay'], ['bank', 'Bank']] as const;

export default function DonatePage() {
  const { slug } = useParams<{ slug: string }>();
  const [c, setC] = useState<Campaign | null>(null);
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(100);
  const [tip, setTip] = useState(10);
  const [form, setForm] = useState({ first: '', last: '', email: '', message: '', anonymous: false });
  const [method, setMethod] = useState<(typeof METHODS)[number][0]>('card');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { api.campaign(slug).then(setC).catch(() => setC(null)); }, [slug]);
  useEffect(() => {
    if (panel.current) gsap.fromTo(panel.current, { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out' });
  }, [step]);

  const tipCents = Math.round(amount * 100 * tip / 100);
  const totalCents = amount * 100 + tipCents;
  const detailsValid = form.first.trim() && form.email.includes('@');

  const submit = async () => {
    if (!c || !detailsValid) return;
    setBusy(true); setError('');
    try {
      await api.donate({
        campaignId: c.id, amount, tipPercent: tip, donorName: `${form.first} ${form.last}`.trim(),
        donorEmail: form.email, anonymous: form.anonymous, message: form.message || undefined, method,
      });
      setStep(3);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Payment failed. Please try again.');
    } finally { setBusy(false); }
  };

  if (!c) return <div className="container py-16 text-muted">Loading…</div>;

  return (
    <div className="min-h-[80vh] bg-cream pb-24 pt-8">
      <div className="mx-auto flex max-w-[1080px] flex-wrap-reverse items-start gap-7 px-6">
        <div className="flex flex-[3_1_460px] flex-col gap-6 rounded-3xl bg-white p-[clamp(22px,4vw,40px)]">
          {step < 3 ? (
            <button onClick={() => (step === 1 ? history.back() : setStep(1))} className="flex items-center gap-1.5 self-start text-sm font-bold text-muted">
              <ChevronLeft className="h-4 w-4" />Back
            </button>
          ) : null}
          <ol className="flex gap-1.5">
            {['Amount', 'Details & payment', 'Done'].map((l, i) => (
              <li key={l} className="flex flex-1 flex-col gap-1.5">
                <span className={clsx('h-1 rounded-full', i < step ? 'bg-brand' : 'bg-line')} />
                <span className={clsx('text-xs font-extrabold', i < step ? 'text-ink' : 'text-neutral-400')}>{l}</span>
              </li>
            ))}
          </ol>

          <div ref={panel} className="flex flex-col gap-6">
            {step === 1 && (
              <>
                <h1 className="text-[28px] font-black tracking-tight">Choose an amount</h1>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2.5">
                  {AMOUNTS.map((a) => (
                    <button key={a} onClick={() => setAmount(a)}
                      className={clsx('rounded-[14px] border-2 px-2 py-[18px] text-xl font-black', amount === a ? 'border-brand bg-brand-soft text-brand' : 'border-line')}>
                      {money(a * 100)}
                    </button>
                  ))}
                </div>
                <label className="flex items-center rounded-[14px] border-2 border-line px-[18px]">
                  <span className="text-[28px] font-black text-muted">$</span>
                  <input type="number" min={1} value={amount || ''} onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    aria-label="Custom amount" className="min-w-0 flex-1 px-2 py-3.5 text-right text-[32px] font-black focus-visible:ring-0" />
                  <span className="font-extrabold text-muted">USD</span>
                </label>
                <div className="flex flex-col gap-2.5 rounded-2xl bg-cream p-[18px]">
                  <div className="font-extrabold">Add a tip to keep the platform free for organizers</div>
                  <div className="flex flex-wrap gap-2">
                    {TIPS.map((t) => (
                      <button key={t} onClick={() => setTip(t)} className={clsx('chip', tip === t ? 'border-ink bg-ink text-white' : 'border-line bg-white')}>
                        {t === 0 ? 'No tip' : `${t}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between border-t border-line pt-[18px] text-lg font-black"><span>Total</span><span>{money2(totalCents)}</span></div>
                <button disabled={amount < 1} onClick={() => setStep(2)} className="btn-primary py-4 text-[17px] font-black">Continue</button>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-[28px] font-black tracking-tight">Your details</h1>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                  <label className="label">First name<input className="field" value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} autoComplete="given-name" /></label>
                  <label className="label">Last name<input className="field" value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} autoComplete="family-name" /></label>
                </div>
                <label className="label">Email<input type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
                <label className="label">Leave a message (optional)
                  <textarea rows={3} className="field resize-y" placeholder="Words of support for the organizer" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 font-bold">
                  <input type="checkbox" className="peer sr-only" checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} />
                  <span className={clsx('grid h-[22px] w-[22px] place-items-center rounded-md border-2', form.anonymous ? 'border-brand bg-brand' : 'border-neutral-300')}>
                    <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                  </span>
                  Don&apos;t show my name publicly
                </label>

                <div className="mt-1 text-lg font-black">Payment method</div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5">
                  {METHODS.map(([k, l]) => (
                    <button key={k} onClick={() => setMethod(k)} className={clsx('rounded-xl border-2 p-3.5 font-extrabold', method === k ? 'border-brand bg-brand-soft' : 'border-line')}>{l}</button>
                  ))}
                </div>
                {method === 'card' && (
                  <div className="flex flex-col gap-2.5">
                    {/* Replace with your provider's hosted fields (e.g. Stripe Elements) — never send raw card data to your API. */}
                    <input className="field" placeholder="Card number" inputMode="numeric" autoComplete="cc-number" />
                    <div className="flex gap-2.5">
                      <input className="field" placeholder="MM / YY" autoComplete="cc-exp" />
                      <input className="field" placeholder="CVC" autoComplete="cc-csc" />
                    </div>
                  </div>
                )}
                {error && <p className="text-sm font-bold text-error">{error}</p>}
                <button disabled={!detailsValid || busy} onClick={submit} className="btn-primary py-4 text-[17px] font-black">
                  <Lock className="h-[17px] w-[17px]" />{busy ? 'Processing…' : `Donate ${money2(totalCents)}`}
                </button>
                <p className="text-center text-[13px] text-muted">Payments are encrypted and processed by our payment partners.</p>
              </>
            )}

            {step === 3 && (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <span className="grid h-[76px] w-[76px] place-items-center rounded-full bg-brand-light"><Heart className="h-9 w-9 fill-brand text-brand" /></span>
                <h1 className="text-[32px] font-black tracking-tight">Thank you{form.first ? `, ${form.first}` : ''}.</h1>
                <p className="max-w-[420px] text-[17px] leading-normal text-body">
                  Your {money(amount * 100)} donation to {c.organizer?.name} is on its way. A receipt has been sent to {form.email}.
                </p>
                <div className="mt-2 font-extrabold">Sharing helps even more</div>
                <div className="w-full max-w-[400px]"><ShareActions variant="copy" campaignId={c.id} url={`${SITE_URL}/campaigns/${c.slug}`} title={c.title} /></div>
                <Link href={`/campaigns/${c.slug}`} className="btn-outline hover:no-underline">Back to fundraiser</Link>
              </div>
            )}
          </div>
        </div>

        <aside className="flex-[2_1_300px] overflow-hidden rounded-3xl bg-white">
          <div className="h-[180px]"><Cover src={c.coverUrl} alt={c.title} /></div>
          <div className="flex flex-col gap-2.5 p-5">
            <div className="text-[13px] font-bold text-muted">You&apos;re supporting</div>
            <div className="text-lg font-black leading-tight">{c.title}</div>
            <div className="text-sm text-muted">Benefits {c.organizer?.name}</div>
            <ProgressBar pct={c.pct} />
            <div className="text-sm"><b>{money(c.raisedCents)}</b> <span className="text-muted">of {money(c.goalCents)}</span></div>
            <div className="flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Your donation</span><b>{money2(amount * 100)}</b></div>
              <div className="flex justify-between"><span className="text-muted">Tip</span><b>{money2(tipCents)}</b></div>
              <div className="flex justify-between text-base"><span className="font-extrabold">Total</span><b>{money2(totalCents)}</b></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
