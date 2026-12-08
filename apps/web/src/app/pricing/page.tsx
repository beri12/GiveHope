'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { humanize, money } from '@/lib/format';
import { ErrorState, Loading, PageHeader } from '@/components/ui';

export default function Pricing() {
  const plans = useApi<any[]>('/plans');
  const pub = useApi<any>('/settings/public');
  const groups = new Map<string, any[]>();
  plans.data?.forEach((p) => groups.set(p.audience, [...(groups.get(p.audience) ?? []), p]));
  return (
    <>
      <PageHeader tone="soft" eyebrow="Pricing" title="Simple, transparent pricing" body="Supporters never pay to use Givora. Organizations and providers can choose a plan for extra tools." />
      <div className="container space-y-12 py-12">
        <section className="rounded-3xl border border-line p-6">
          <h2 className="text-xl font-black">Fundraising fees</h2>
          <p className="mt-2 text-body">{pub.data?.fees?.disclosure ?? 'Loading the current fee policy…'}</p>
          {pub.data?.fees && pub.data.fees.defaultBps > 0 && <p className="mt-1 text-sm font-bold">Current platform fee: {pub.data.fees.defaultBps / 100}% of each donation.</p>}
        </section>
        {plans.loading ? <Loading /> : plans.error ? <ErrorState error={plans.error} onRetry={plans.reload} /> : [...groups].map(([aud, list]) => (
          <section key={aud}>
            <h2 className="mb-4 text-2xl font-black">For {humanize(aud).toLowerCase()}s</h2>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{list.map((p) => (
              <div key={p.id} className="flex flex-col rounded-3xl border border-line p-6">
                <p className="text-lg font-black">{p.name}</p>
                <p className="mt-2 text-3xl font-black">{p.priceCents === 0 ? 'Free' : money(p.priceCents, p.currency, { exact: true })}{p.priceCents > 0 && <span className="text-base font-bold text-muted"> / {p.interval === 'YEAR' ? 'year' : 'month'}</span>}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">{(p.features ?? []).map((f: string) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-success" />{f}</li>)}</ul>
                <Link href={p.priceCents === 0 ? '/auth?mode=register' : '/contact?topic=general'} className={`${p.priceCents === 0 ? 'btn-primary' : 'btn-ghost'} mt-6 hover:no-underline`}>{p.priceCents === 0 ? 'Get started' : 'Talk to us'}</Link>
              </div>
            ))}</div>
          </section>
        ))}
        <p className="text-xs text-muted">Paid plans are arranged with our team; online plan checkout is not available yet. Prices exclude any taxes that may apply.</p>
      </div>
    </>
  );
}
