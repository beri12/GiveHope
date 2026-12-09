'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { CATEGORIES, CURRENCIES } from '@/lib/categories';
import { money, shortDate, timeAgo } from '@/lib/format';
import { Card, Empty, ErrorState, Field, InlineError, Loading, PageHeader, Progress, Stat, StatusBadge, Tabs } from '@/components/ui';
import { Select, URL_HINT } from '@/components/forms';
import { PostUpdate } from '@/components/dashboard/PostUpdate';
import { RequestVerification } from '@/components/dashboard/RequestVerification';
import { isSample } from '@/components/ui/Photo'; // demo AI sample covers are site paths, not editable URLs

type Tab = 'overview' | 'edit' | 'updates' | 'supporters' | 'finance';

export default function Page() {
  return <Suspense fallback={<Loading />}><ManageCampaign /></Suspense>;
}

function ManageCampaign() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const { user, ready } = useRequireAuth();
  const mine = useApi<any[]>(user ? '/campaigns/mine' : null);
  const [tab, setTab] = useState<Tab>('overview');
  const [msg, setMsg] = useState<string | null>(sp.get('created') === 'submitted' ? 'Submitted for review. You will be notified when a moderator decides.' : sp.get('created') === 'draft' ? 'Draft saved. Submit it for review when you are ready.' : null);
  const [err, setErr] = useState<string | null>(null);
  if (!ready || !user || mine.loading) return <Loading />;
  if (mine.error) return <div className="container py-16"><ErrorState error={mine.error} onRetry={mine.reload} /></div>;
  const c = mine.data?.find((x) => x.id === id);
  if (!c) return <div className="container py-16"><Empty title="Fundraiser not found" body="It may have been deleted, or you may not manage it." action={<Link href="/dashboard/fundraising" className="btn-ghost hover:no-underline">Back to your fundraisers</Link>} /></div>;
  const act = async (fn: () => Promise<unknown>, ok: string) => { setErr(null); setMsg(null); try { await fn(); await mine.reload(); setMsg(ok); } catch (x) { setErr(errorMessage(x)); } };
  const live = ['ACTIVE', 'COMPLETED', 'CLOSED'].includes(c.status);

  return (
    <>
      <PageHeader eyebrow="Manage fundraiser" title={c.title} body={<span className="flex flex-wrap items-center gap-2 text-base"><StatusBadge status={c.status} />{live && <Link href={`/campaigns/${c.slug}`} className="font-bold">View public page</Link>}</span>}
        actions={<div className="flex flex-wrap gap-2">
          {['DRAFT', 'REJECTED'].includes(c.status) && <button className="btn-primary" onClick={() => act(() => api.post(`/campaigns/${id}/submit`), 'Submitted for review.')}>Submit for review</button>}
          {c.status === 'ACTIVE' && <button className="btn-ghost" onClick={() => { if (confirm('Close this fundraiser? It will stop accepting donations.')) void act(() => api.post(`/campaigns/${id}/close`), 'Fundraiser closed. It no longer accepts donations.'); }}>Close fundraiser</button>}
          {c.raisedCents === 0 && ['DRAFT', 'REJECTED', 'PENDING_REVIEW'].includes(c.status) && <button className="btn-ghost text-error" onClick={async () => { if (confirm('Delete this fundraiser permanently?')) { try { await api.del(`/campaigns/${id}`); router.push('/dashboard/fundraising'); } catch (x) { setErr(errorMessage(x)); } } }}>Delete</button>}
        </div>} />
      <div className="container space-y-6 py-8">
        {msg && <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
        <InlineError msg={err} />
        {c.status === 'REJECTED' && c.moderationNote && <p className="rounded-xl border border-warning/40 bg-amber-50 p-3 text-sm"><b>Moderator note:</b> {c.moderationNote}</p>}
        {c.status === 'PENDING_REVIEW' && <p className="rounded-xl bg-surface p-3 text-sm">A moderator is reviewing this fundraiser. It goes live once approved.</p>}
        <Tabs value={tab} onChange={setTab} items={[{ value: 'overview', label: 'Overview' }, { value: 'edit', label: 'Edit' }, { value: 'updates', label: 'Updates' }, { value: 'supporters', label: 'Supporters', count: c.supporterCount }, { value: 'finance', label: 'Finance' }]} />
        {tab === 'overview' && (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat label="Raised" value={money(c.raisedCents, c.currency)} hint={`of ${money(c.goalCents, c.currency)}`} />
                <Stat label="Supporters" value={c.supporterCount} />
                <Stat label="Shares" value={c.shareCount ?? 0} />
              </div>
              <Progress pct={c.pct} />
              <p className="text-sm text-muted">{c.endsAt ? `Ends ${shortDate(c.endsAt)}` : 'No end date'}. Raised totals count confirmed payments only.</p>
            </div>
            <Card><RequestVerification subjectType="CAMPAIGN" subjectId={c.id} status={c.verificationStatus} onDone={() => { void mine.reload(); setMsg('Verification requested.'); }} /><p className="mt-3 text-xs text-muted">Withdrawals are released only for verified fundraisers.</p></Card>
          </div>
        )}
        {tab === 'edit' && <EditForm c={c} onSaved={() => { void mine.reload(); setMsg('Changes saved.'); }} />}
        {tab === 'updates' && <Updates c={c} live={live} />}
        {tab === 'supporters' && <Supporters id={id} />}
        {tab === 'finance' && <Finance id={id} />}
      </div>
    </>
  );
}

function EditForm({ c, onSaved }: { c: any; onSaved: () => void }) {
  const [f, setF] = useState({
    title: c.title, story: c.story, category: c.category, location: c.location ?? '', region: c.region ?? '', goal: String(Math.round(c.goalCents / 100)), currency: c.currency,
    endsAt: c.endsAt ? c.endsAt.slice(0, 10) : '', coverUrl: isSample(c.coverUrl) ? '' : c.coverUrl ?? '', videoUrl: c.videoUrl ?? '', beneficiaryName: c.beneficiaryName ?? '',
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const closed = ['CLOSED', 'COMPLETED'].includes(c.status);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  if (closed) return <p className="text-sm text-muted">Closed fundraisers cannot be edited.</p>;
  return (
    <form className="max-w-3xl space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr(null);
      try {
        await api.patch(`/campaigns/${c.id}`, {
          title: f.title.trim(), story: f.story.trim(), category: f.category, location: f.location.trim(), ...(f.region ? { region: f.region } : {}),
          goal: Number(f.goal), currency: f.currency, ...(f.endsAt ? { endsAt: new Date(f.endsAt).toISOString() } : {}),
          ...(f.coverUrl ? { coverUrl: f.coverUrl } : {}), ...(f.videoUrl ? { videoUrl: f.videoUrl } : {}), ...(f.beneficiaryName ? { beneficiaryName: f.beneficiaryName } : {}),
        });
        onSaved();
      } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
    }}>
      <Field label="Title"><input className="field" required minLength={8} maxLength={120} value={f.title} onChange={(e) => set('title')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Category" value={f.category} onChange={set('category')} required options={CATEGORIES.map((x) => [x.key, x.label])} />
        <Field label="Location"><input className="field" required value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
      </div>
      <Field label="Story"><textarea className="field" rows={12} required minLength={20} maxLength={10000} value={f.story} onChange={(e) => set('story')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Goal"><input className="field" inputMode="numeric" required value={f.goal} onChange={(e) => set('goal')(e.target.value.replace(/\D/g, ''))} /></Field>
        <Select label="Currency" value={f.currency} onChange={set('currency')} options={CURRENCIES.map((x) => [x, x.toUpperCase()])} />
        <Field label="End date"><input className="field" type="date" value={f.endsAt} onChange={(e) => set('endsAt')(e.target.value)} /></Field>
      </div>
      {c.raisedCents > 0 && <p className="text-xs text-muted">This fundraiser has received donations. Changing the currency does not convert existing donations — avoid it unless nothing has been raised.</p>}
      <Field label="Cover image URL" hint={URL_HINT}><input className="field" type="url" value={f.coverUrl} onChange={(e) => set('coverUrl')(e.target.value)} /></Field>
      <Field label="Video URL"><input className="field" type="url" value={f.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} /></Field>
      <Field label="Beneficiary"><input className="field" maxLength={120} value={f.beneficiaryName} onChange={(e) => set('beneficiaryName')(e.target.value)} /></Field>
      <InlineError msg={err} />
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}

function Updates({ c, live }: { c: any; live: boolean }) {
  const list = useApi<any[]>(`/campaigns/${c.id}/updates`);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>{live ? <><h2 className="mb-3 font-black">Post an update</h2><PostUpdate endpoint={`/campaigns/${c.id}/updates`} onPosted={list.reload} /></> : <p className="text-sm text-muted">You can post updates once the fundraiser is live.</p>}</Card>
      <div className="space-y-3">
        {list.loading ? <Loading /> : !list.data?.length ? <p className="text-sm text-muted">No updates yet.</p> : list.data.map((u) => <Card key={u.id}><p className="font-extrabold">{u.title}</p><p className="text-xs text-muted">{timeAgo(u.createdAt)}</p><p className="mt-2 whitespace-pre-line text-sm">{u.body}</p></Card>)}
      </div>
    </div>
  );
}

function Supporters({ id }: { id: string }) {
  const s = useApi<any[]>(`/campaigns/${id}/supporters`);
  if (s.loading) return <Loading />;
  if (s.error) return <ErrorState error={s.error} />;
  if (!s.data?.length) return <Empty title="No supporters yet" body="Share your fundraiser to reach your first supporters." />;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <p className="bg-surface p-3 text-xs text-muted">Donor contact details are shown only to your fundraiser team, and never for anonymous donations. Use them only to thank donors or report on the fundraiser.</p>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Donor</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Message</th></tr></thead>
        <tbody className="divide-y divide-line">{s.data.map((d) => (
          <tr key={d.id}><td className="p-3"><b>{d.donorName}</b>{d.donorEmail && <span className="block text-xs text-muted">{d.donorEmail}</span>}</td><td className="p-3">{money(d.amountCents, d.currency, { exact: true })}{d.refundedCents > 0 && <span className="block text-xs text-muted">−{money(d.refundedCents, d.currency, { exact: true })} refunded</span>}</td><td className="p-3"><StatusBadge status={d.status} /></td><td className="p-3">{shortDate(d.createdAt)}</td><td className="p-3 text-body">{d.message ?? '—'}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Finance({ id }: { id: string }) {
  const f = useApi<any>(`/campaigns/${id}/finance`);
  const [amount, setAmount] = useState('');
  const [dest, setDest] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  useEffect(() => { setErr(null); }, [amount, dest]);
  if (f.loading) return <Loading />;
  if (f.error) return <ErrorState error={f.error} />;
  const { balance: b, withdrawals, currency, verificationStatus } = f.data;
  const m = (c: number) => money(c, currency, { exact: true });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <Card>
        <h2 className="mb-3 font-black">Balance</h2>
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-muted">Confirmed donations</dt><dd className="text-right font-bold">{m(b.donationsCents)}</dd>
          <dt className="text-muted">Platform fees</dt><dd className="text-right">−{m(b.feesCents)}</dd>
          <dt className="text-muted">Refunds</dt><dd className="text-right">−{m(b.refundsCents)}</dd>
          <dt className="text-muted">Paid out</dt><dd className="text-right">−{m(b.withdrawnCents)}</dd>
          <dt className="text-muted">Pending withdrawals</dt><dd className="text-right">−{m(b.pendingWithdrawalsCents)}</dd>
          <dt className="border-t border-line pt-2 font-black">Available</dt><dd className="border-t border-line pt-2 text-right font-black">{m(b.availableCents)}</dd>
        </dl>
        <p className="mt-3 text-xs text-muted">Figures come from the payment ledger. Payment processor fees may also apply.</p>
      </Card>
      <Card>
        <h2 className="mb-3 font-black">Request a withdrawal</h2>
        {verificationStatus !== 'VERIFIED' && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm">Requests can be made now, but finance staff release funds only after the fundraiser is verified.</p>}
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault(); setErr(null); setOk(null);
          const parts = amount.trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
          if (!parts) { setErr('Enter an amount like 250 or 250.50'); return; }
          const cents = Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'));
          try { await api.post(`/campaigns/${id}/withdrawals`, { amountCents: cents, destination: dest.trim() }); setAmount(''); setDest(''); setOk('Withdrawal requested. Finance staff will review it.'); await f.reload(); } catch (x) { setErr(errorMessage(x)); }
        }}>
          <Field label={`Amount (${currency.toUpperCase()})`} hint="Minimum 1.00"><input className="field" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Payout destination label" hint='A masked label such as "Bank ••4821". Never enter a full account number here.'><input className="field" required minLength={3} maxLength={80} value={dest} onChange={(e) => setDest(e.target.value)} /></Field>
          <InlineError msg={err} />
          {ok && <p role="status" className="text-sm font-bold text-success">{ok}</p>}
          <button className="btn-dark" disabled={b.availableCents < 100}>Request withdrawal</button>
        </form>
      </Card>
      <div className="lg:col-span-2">
        <h2 className="mb-3 font-black">Withdrawal history</h2>
        {!withdrawals.length ? <p className="text-sm text-muted">No withdrawals yet.</p> : (
          <ul className="divide-y divide-line rounded-2xl border border-line">{withdrawals.map((w: any) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span><b>{m(w.amountCents)}</b> to {w.destination}</span><span className="flex items-center gap-2"><StatusBadge status={w.status} /><span className="text-muted">{shortDate(w.createdAt)}</span></span>{w.reviewNote && <p className="w-full text-xs text-muted">Note: {w.reviewNote}</p>}</li>)}</ul>
        )}
      </div>
    </div>
  );
}
