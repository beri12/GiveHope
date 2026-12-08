'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { ErrorState, Loading } from '@/components/ui';

/** Where the provider sends the donor back. Status comes from our records (set by the verified webhook), never from the URL. */
function Inner() {
  const id = useSearchParams().get('payment');
  const [p, setP] = useState<any>(null);
  const [err, setErr] = useState<Error | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!id) return;
    let stop = false;
    const tick = async () => {
      try { const r = await api.get(`/payments/${id}`); if (!stop) setP(r); if (['SUCCEEDED', 'FAILED', 'REFUNDED'].includes(r.status) || stop) return; } catch (e) { if (!stop) setErr(e as Error); return; }
      setTries((t) => t + 1);
      setTimeout(tick, 2000);
    };
    void tick();
    return () => { stop = true; };
  }, [id]);
  if (!id) return <ErrorState error="Missing payment reference." />;
  if (err) return <ErrorState error={err} />;
  if (!p) return <Loading label="Checking your payment…" />;
  const camp = p.donation?.campaign;
  if (p.status === 'SUCCEEDED') return (
    <div className="text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
      <h1 className="mt-4 text-3xl font-black">Thank you!</h1>
      <p className="mt-2 text-body">Your donation of <b>{money(p.amountCents, p.currency, { exact: true })}</b> to {camp?.title} was confirmed{p.testMode && ' (test mode — no money moved)'}.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href={`/receipts/${p.id}`} className="btn-primary hover:no-underline">View receipt</Link>{camp && <Link href={`/campaigns/${camp.slug}`} className="btn-ghost hover:no-underline">Back to fundraiser</Link>}</div>
    </div>
  );
  if (p.status === 'FAILED') return (
    <div className="text-center">
      <XCircle className="mx-auto h-14 w-14 text-error" />
      <h1 className="mt-4 text-3xl font-black">Payment not completed</h1>
      <p className="mt-2 text-body">{p.failureReason ?? 'The payment provider declined the payment.'} You have not been charged.</p>
      {camp && <Link href={`/campaigns/${camp.slug}/donate`} className="btn-primary mt-6 hover:no-underline">Try again</Link>}
    </div>
  );
  return (
    <div className="text-center">
      <Clock className="mx-auto h-14 w-14 text-warning" />
      <h1 className="mt-4 text-3xl font-black">Waiting for confirmation</h1>
      <p className="mt-2 text-body">We haven’t received confirmation from the payment provider yet. {tries > 10 ? 'This is taking longer than usual — you’ll get an email receipt once it’s confirmed.' : 'This usually takes a few seconds.'}</p>
    </div>
  );
}
export default function Return() { return <div className="container max-w-xl py-20"><Suspense fallback={<Loading />}><Inner /></Suspense></div>; }
