'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { humanize, money, shortDate } from '@/lib/format';
import { Card, Empty, InlineError, Loading, StatusBadge, Tabs } from '@/components/ui';

export function Finance() {
  const [tab, setTab] = useState<'withdrawals' | 'payments'>('withdrawals');
  return (
    <div className="space-y-5">
      <Tabs value={tab} onChange={setTab} items={[{ value: 'withdrawals', label: 'Withdrawals' }, { value: 'payments', label: 'Payments & refunds' }]} />
      {tab === 'withdrawals' ? <Withdrawals /> : <Payments />}
    </div>
  );
}

function Withdrawals() {
  const { user } = useAuth();
  const [status, setStatus] = useState('REQUESTED');
  const list = useApi<any[]>(`/withdrawals${status ? `?status=${status}` : ''}`);
  const [err, setErr] = useState<string | null>(null);
  const act = async (id: string, action: string) => {
    const note = action === 'APPROVE' ? '' : prompt(action === 'REJECT' ? 'Reason for rejecting (shown to the organizer):' : 'Payout reference (optional):') ?? null;
    if (note === null || (action === 'REJECT' && !note.trim())) return;
    if (action === 'MARK_PAID' && !confirm('Confirm the payout was sent outside Givora. This writes it to the ledger and cannot be undone.')) return;
    setErr(null);
    try { await api.patch(`/withdrawals/${id}`, { action, ...(note?.trim() ? { note: note.trim() } : {}) }); await list.reload(); } catch (x) { setErr(errorMessage(x)); }
  };
  return (
    <div className="space-y-3">
      <select className="field w-auto py-2 text-sm" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>{['REQUESTED', 'APPROVED', 'PAID', 'REJECTED'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
      </select>
      <InlineError msg={err} />
      {list.loading ? <Loading /> : !list.data?.length ? <Empty title="No withdrawals" /> : (
        <ul className="divide-y divide-line rounded-2xl border border-line">{list.data.map((w) => (
          <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p><b>{money(w.amountCents, w.currency, { exact: true })}</b> to {w.destination}</p>
              <p className="text-muted"><Link href={`/campaigns/${w.campaign.slug}`}>{w.campaign.title}</Link> · campaign {humanize(w.campaign.verificationStatus).toLowerCase()} · requested {shortDate(w.createdAt)}</p>
              {w.reviewNote && <p className="text-xs text-muted">Note: {w.reviewNote}</p>}
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={w.status} />
              {w.requestedById === user?.id ? <span className="text-xs text-muted">Your own request — another reviewer must decide</span> : <>
                {w.status === 'REQUESTED' && <button className="btn-primary py-1.5 text-xs" disabled={w.campaign.verificationStatus !== 'VERIFIED'} title={w.campaign.verificationStatus !== 'VERIFIED' ? 'Verify the campaign first' : undefined} onClick={() => act(w.id, 'APPROVE')}>Approve</button>}
                {w.status === 'APPROVED' && <button className="btn-dark py-1.5 text-xs" onClick={() => act(w.id, 'MARK_PAID')}>Mark paid</button>}
                {['REQUESTED', 'APPROVED'].includes(w.status) && <button className="btn-ghost py-1.5 text-xs" onClick={() => act(w.id, 'REJECT')}>Reject</button>}
              </>}
            </div>
          </li>
        ))}</ul>
      )}
      <p className="text-xs text-muted">Givora does not send payouts automatically. “Mark paid” records a payout that finance staff made through the payment provider or bank.</p>
    </div>
  );
}

function Payments() {
  const [status, setStatus] = useState('');
  const list = useApi<any[]>(`/admin/payments${status ? `?status=${status}` : ''}`);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <select className="field w-auto py-2 text-sm" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>{['REQUIRES_ACTION', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
      </select>
      <InlineError msg={err} />
      {list.loading ? <Loading /> : !list.data?.length ? <Empty title="No payments" /> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Donation</th><th className="p-3">Amount</th><th className="p-3">Provider</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3" /></tr></thead>
            <tbody className="divide-y divide-line">{list.data.map((p) => {
              const d = p.donation;
              const refundable = d && ['SUCCEEDED', 'PARTIALLY_REFUNDED'].includes(p.status) && d.amountCents - d.refundedCents > 0;
              return (
                <tr key={p.id}>
                  <td className="p-3">{d ? <><Link href={`/campaigns/${d.campaign.slug}`} className="font-bold">{d.campaign.title}</Link><span className="block text-xs text-muted">{d.donorName}</span></> : '—'}</td>
                  <td className="p-3">{money(p.amountCents, p.currency, { exact: true })}{d?.refundedCents > 0 && <span className="block text-xs text-muted">−{money(d.refundedCents, p.currency, { exact: true })} refunded</span>}</td>
                  <td className="p-3">{p.provider}{p.provider === 'sandbox' && <span className="block text-xs text-warning">Test — no money moved</span>}</td>
                  <td className="p-3"><StatusBadge status={p.status} /></td>
                  <td className="p-3">{shortDate(p.createdAt)}</td>
                  <td className="p-3 text-right"><Link href={`/receipts/${p.id}`} className="mr-2 text-xs font-bold">Receipt</Link>{refundable && <button className="text-xs font-bold text-error underline" onClick={async () => {
                    const max = d.amountCents - d.refundedCents;
                    const amt = prompt(`Refund amount in cents (max ${max}). Leave empty to refund the full remaining donation (the optional tip is not refunded here):`, '');
                    if (amt === null) return;
                    if (amt && !/^\d+$/.test(amt)) { setErr('Enter a whole number of cents.'); return; }
                    const reason = prompt('Reason for the refund (recorded in the audit log):');
                    if (!reason || reason.trim().length < 3) return;
                    setErr(null);
                    try { await api.post(`/donations/${d.id}/refund`, { ...(amt ? { amountCents: Number(amt) } : {}), reason: reason.trim() }); await list.reload(); } catch (x) { setErr(errorMessage(x)); }
                  }}>Refund</button>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
      <Card><p className="text-xs text-muted">Refunds are sent to the payment provider. A refund is shown as complete only after the provider confirms it.</p></Card>
    </div>
  );
}
