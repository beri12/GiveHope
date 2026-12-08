'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Printer } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { money, shortDate } from '@/lib/format';
import { BRAND } from '@/lib/config';
import { ErrorState, Loading } from '@/components/ui';
import { Logo } from '@/components/layout/Logo';

export default function Receipt() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const r = useApi<any>(`/receipts/${paymentId}`);
  if (r.loading) return <Loading />;
  if (r.error || !r.data) return <div className="container py-16"><ErrorState error={r.error ?? 'Receipt not available'} /></div>;
  const d = r.data;
  return (
    <div className="container max-w-2xl py-12">
      <div className="rounded-3xl border border-line p-8 print:border-0">
        <div className="flex items-start justify-between"><Logo /><div className="text-right text-sm"><p className="font-black">Receipt {d.receiptNumber}</p><p className="text-muted">{shortDate(d.date)}</p></div></div>
        {d.testMode && <p className="mt-6 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">TEST MODE — no money was charged. This receipt is for testing only.</p>}
        <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 text-sm">
          <dt className="text-muted">Donor</dt><dd className="font-bold">{d.donorName} ({d.donorEmail})</dd>
          <dt className="text-muted">Fundraiser</dt><dd className="font-bold"><Link href={`/campaigns/${d.campaign.slug}`}>{d.campaign.title}</Link></dd>
          <dt className="text-muted">Recipient</dt><dd className="font-bold">{d.campaign.recipient}</dd>
          <dt className="text-muted">Donation</dt><dd className="font-bold">{money(d.amountCents, d.currency, { exact: true })}</dd>
          {d.tipCents > 0 && <><dt className="text-muted">Tip to {BRAND}</dt><dd className="font-bold">{money(d.tipCents, d.currency, { exact: true })}</dd></>}
          {d.refundedCents > 0 && <><dt className="text-muted">Refunded</dt><dd className="font-bold text-error">−{money(d.refundedCents, d.currency, { exact: true })}</dd></>}
          <dt className="text-muted">Status</dt><dd className="font-bold">{d.status.replace(/_/g, ' ').toLowerCase()}</dd>
          <dt className="text-muted">Processed by</dt><dd className="font-bold">{d.provider}</dd>
        </dl>
        <p className="mt-8 text-xs text-muted">This receipt confirms your payment. It is not a tax receipt unless the recipient is a registered charity that issues one separately.</p>
      </div>
      <button onClick={() => window.print()} className="btn-ghost mt-6 print:hidden"><Printer className="h-4 w-4" />Print or save as PDF</button>
    </div>
  );
}
