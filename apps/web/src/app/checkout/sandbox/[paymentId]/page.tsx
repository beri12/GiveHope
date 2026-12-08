'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { money } from '@/lib/format';
import { ErrorState, InlineError, Loading } from '@/components/ui';

/** The sandbox provider's "hosted checkout". It asks the API to emit a signed webhook — the same path real payments take. */
export default function SandboxCheckout() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const router = useRouter();
  const p = useApi<any>(`/payments/${paymentId}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (p.loading) return <Loading />;
  if (p.error || !p.data) return <div className="container py-16"><ErrorState error={p.error ?? 'Payment not found'} /></div>;
  if (p.data.provider !== 'sandbox') return <div className="container py-16"><ErrorState error="This payment does not use the sandbox provider." /></div>;

  const complete = async (outcome: 'succeed' | 'fail') => {
    setBusy(true); setErr(null);
    try { await api.post(`/payments/sandbox/${paymentId}/complete`, { outcome }); router.push(`/checkout/return?payment=${paymentId}`); } catch (x) { setErr(errorMessage(x)); setBusy(false); }
  };
  return (
    <div className="container max-w-lg py-16">
      <div className="rounded-3xl border-2 border-dashed border-amber-400 p-8">
        <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-amber-700"><FlaskConical className="h-4 w-4" />Test mode — no money moves</p>
        <h1 className="mt-3 text-2xl font-black">Sandbox checkout</h1>
        <p className="mt-2 text-body">This page stands in for a payment provider during development. Choose an outcome to simulate the provider’s confirmation.</p>
        <p className="mt-6 text-3xl font-black">{money(p.data.amountCents, p.data.currency, { exact: true })}</p>
        <p className="text-sm text-muted">for {p.data.donation?.campaign?.title}</p>
        {p.data.status === 'SUCCEEDED' ? <p className="mt-6 font-bold text-success">Already paid.</p> : (
          <div className="mt-6 flex flex-col gap-2">
            <button className="btn-primary" disabled={busy} onClick={() => complete('succeed')}>Simulate successful payment</button>
            <button className="btn-ghost" disabled={busy} onClick={() => complete('fail')}>Simulate declined payment</button>
          </div>
        )}
        <div className="mt-3"><InlineError msg={err} /></div>
      </div>
    </div>
  );
}
