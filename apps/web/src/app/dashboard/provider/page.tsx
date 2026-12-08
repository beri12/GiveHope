'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { CURRENCIES, SERVICE_CATEGORIES } from '@/lib/categories';
import { decimal, humanize, toDecimalString } from '@/lib/format';
import { Card, ErrorState, Field, InlineError, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { MultiPick, OrgPicker, Select, lines } from '@/components/forms';
import { RequestVerification } from '@/components/dashboard/RequestVerification';

export default function ProviderDashboard() {
  const { user, ready, refresh } = useRequireAuth();
  const me = useApi<any>(user ? '/providers/me' : null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!ready || !user || me.loading) return <Loading />;
  if (me.error) return <div className="container py-16"><ErrorState error={me.error} onRetry={me.reload} /></div>;
  const p = me.data;
  return (
    <>
      <PageHeader eyebrow="Service provider" title={p ? p.displayName : 'Create your provider profile'}
        body={p ? <span className="flex flex-wrap items-center gap-2"><Link href={`/providers/${p.slug}`} className="font-bold">View public profile</Link></span> : 'List your professional services so founders, NGOs and businesses can find you. Facilitators may also match you with partner requests.'}
        actions={p ? <Link href="/partners" className="btn-primary hover:no-underline">Browse partner requests</Link> : undefined} />
      <div className="container grid gap-8 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {msg && <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
          <ProfileForm p={p} onSaved={async (m) => { await me.reload(); await refresh(); setMsg(m); }} />
          {p && <Listings p={p} reload={me.reload} />}
        </div>
        {p && (
          <aside className="space-y-5">
            <Card><RequestVerification subjectType="SERVICE_PROVIDER" subjectId={p.id} status={p.verificationStatus} onDone={() => { void me.reload(); setMsg('Verification requested.'); }} />
              <p className="mt-3 text-xs text-muted">Changing your certifications after verification resets your badge until it is reviewed again.</p></Card>
            <Card><h2 className="mb-2 font-black">Your work</h2><ul className="space-y-1 text-sm"><li><Link href="/dashboard/partnerships" className="font-bold">Proposals and collaborations</Link></li><li><Link href="/messages" className="font-bold">Messages</Link></li></ul></Card>
          </aside>
        )}
      </div>
    </>
  );
}

function ProfileForm({ p, onSaved }: { p: any; onSaved: (msg: string) => Promise<void> }) {
  const [f, setF] = useState({
    displayName: p?.displayName ?? '', headline: p?.headline ?? '', categories: (p?.categories ?? []) as string[], description: p?.description ?? '',
    skills: (p?.skills ?? []).join(', '), experienceYears: p?.experienceYears != null ? String(p.experienceYears) : '', country: p?.country ?? '', location: p?.location ?? '',
    portfolioUrls: (p?.portfolioUrls ?? []).join('\n'), certifications: (p?.certifications ?? []).join('\n'), contactEmail: p?.contactEmail ?? '', availability: p?.availability ?? 'AVAILABLE',
    pricing: p?.pricing ?? '', isMentor: !!p?.isMentor, organizationId: p?.organizationId ?? '',
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: any) => setF({ ...f, [k]: v });
  return (
    <Card>
      <h2 className="mb-4 text-lg font-black">{p ? 'Profile' : 'Your services'}</h2>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setErr(null);
        const portfolio = lines(f.portfolioUrls);
        if (portfolio.some((u) => !/^https?:\/\//.test(u))) { setErr('Portfolio links must start with https://'); return; }
        if (!f.categories.length) { setErr('Choose at least one service category.'); return; }
        setBusy(true);
        const body = {
          displayName: f.displayName.trim(), headline: f.headline.trim(), categories: f.categories, description: f.description.trim(), skills: lines(f.skills),
          ...(f.experienceYears ? { experienceYears: Number(f.experienceYears) } : {}), country: f.country.trim(), location: f.location.trim() || undefined,
          portfolioUrls: portfolio, certifications: lines(f.certifications), contactEmail: f.contactEmail || undefined, availability: f.availability,
          pricing: f.pricing.trim() || undefined, isMentor: f.isMentor, ...(f.organizationId ? { organizationId: f.organizationId } : {}),
        };
        try { p ? await api.patch('/providers/me', body) : await api.post('/providers', body); await onSaved(p ? 'Profile saved.' : 'Profile created. You now appear in the provider directory.'); }
        catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Display name"><input className="field" required minLength={2} maxLength={120} value={f.displayName} onChange={(e) => set('displayName')(e.target.value)} /></Field>
          <Field label="Headline" hint="e.g. Solar engineering for rural clinics"><input className="field" required minLength={5} maxLength={160} value={f.headline} onChange={(e) => set('headline')(e.target.value)} /></Field>
        </div>
        <MultiPick label="Service categories (up to 6)" value={f.categories} onChange={set('categories')} options={SERVICE_CATEGORIES} max={6} />
        <Field label="About your services" hint="At least 30 characters."><textarea className="field" rows={6} required minLength={30} maxLength={6000} value={f.description} onChange={(e) => set('description')(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Country"><input className="field" required minLength={2} maxLength={60} value={f.country} onChange={(e) => set('country')(e.target.value)} /></Field>
          <Field label="City (optional)"><input className="field" maxLength={120} value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
          <Field label="Years of experience"><input className="field" inputMode="numeric" value={f.experienceYears} onChange={(e) => set('experienceYears')(e.target.value.replace(/\D/g, '').slice(0, 2))} /></Field>
        </div>
        <Field label="Skills" hint="Comma-separated"><input className="field" value={f.skills} onChange={(e) => set('skills')(e.target.value)} /></Field>
        <Field label="Certifications" hint="One per line. These are self-reported until verified."><textarea className="field" rows={3} value={f.certifications} onChange={(e) => set('certifications')(e.target.value)} /></Field>
        <Field label="Portfolio links" hint="One per line"><textarea className="field" rows={3} value={f.portfolioUrls} onChange={(e) => set('portfolioUrls')(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Availability" value={f.availability} onChange={set('availability')} options={['AVAILABLE', 'LIMITED', 'UNAVAILABLE']} />
          <Field label="Contact email (optional)" hint="Shown to people you work with"><input className="field" type="email" value={f.contactEmail} onChange={(e) => set('contactEmail')(e.target.value)} /></Field>
        </div>
        <Field label="Pricing (optional)" hint="e.g. Day rate from 400 USD; discounts for nonprofits"><input className="field" maxLength={300} value={f.pricing} onChange={(e) => set('pricing')(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={f.isMentor} onChange={(e) => set('isMentor')(e.target.checked)} />I also offer mentorship</label>
        <OrgPicker value={f.organizationId} onChange={set('organizationId')} label="Represent an organization (optional)" />
        <InlineError msg={err} />
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : p ? 'Save profile' : 'Create profile'}</button>
      </form>
    </Card>
  );
}

function Listings({ p, reload }: { p: any; reload: () => Promise<void> }) {
  const [f, setF] = useState({ title: '', description: '', category: '', priceFrom: '', priceUnit: '', currency: 'usd' });
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => { setErr(null); try { await fn(); await reload(); return true; } catch (x) { setErr(errorMessage(x)); return false; } };
  return (
    <Card>
      <h2 className="mb-3 text-lg font-black">Service listings</h2>
      {p.listings.length === 0 ? <p className="mb-4 text-sm text-muted">Add specific services with a starting price so people know what to expect.</p> : (
        <ul className="mb-4 divide-y divide-line">{p.listings.map((l: any) => (
          <li key={l.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
            <div><p className="font-bold">{l.title} {!l.active && <StatusBadge status="INACTIVE" label="Hidden" />}</p><p className="text-sm text-muted">{humanize(l.category)}{l.priceFrom && ` · from ${decimal(l.priceFrom, l.currency)}${l.priceUnit ? ` ${l.priceUnit}` : ''}`}</p><p className="text-sm text-body">{l.description}</p></div>
            <div className="flex gap-2 text-xs font-bold">
              <button className="underline" onClick={() => run(() => api.patch(`/providers/me/listings/${l.id}`, { active: !l.active }))}>{l.active ? 'Hide' : 'Show'}</button>
              <button className="text-error underline" onClick={() => { if (confirm('Delete this listing?')) void run(() => api.del(`/providers/me/listings/${l.id}`)); }}>Delete</button>
            </div>
          </li>
        ))}</ul>
      )}
      <form className="space-y-3 border-t border-line pt-4" onSubmit={async (e) => {
        e.preventDefault();
        const price = f.priceFrom ? toDecimalString(f.priceFrom) : undefined;
        if (f.priceFrom && !price) { setErr('Price must be a number with up to two decimals.'); return; }
        const ok = await run(() => api.post('/providers/me/listings', { title: f.title.trim(), description: f.description.trim(), category: f.category, ...(price ? { priceFrom: price, currency: f.currency } : {}), ...(f.priceUnit ? { priceUnit: f.priceUnit } : {}) }));
        if (ok) setF({ title: '', description: '', category: '', priceFrom: '', priceUnit: '', currency: 'usd' });
      }}>
        <h3 className="font-extrabold">Add a listing</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title"><input className="field" required minLength={3} maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Select label="Category" value={f.category} required onChange={(v) => setF({ ...f, category: v })} options={p.categories.length ? p.categories : SERVICE_CATEGORIES} />
        </div>
        <Field label="Description"><textarea className="field" rows={3} required minLength={10} maxLength={4000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Starting price (optional)"><input className="field" inputMode="decimal" value={f.priceFrom} onChange={(e) => setF({ ...f, priceFrom: e.target.value })} /></Field>
          <Select label="Currency" value={f.currency} onChange={(v) => setF({ ...f, currency: v })} options={CURRENCIES.map((c) => [c, c.toUpperCase()] as [string, string])} />
          <Field label="Unit (optional)" hint="e.g. per day"><input className="field" maxLength={40} value={f.priceUnit} onChange={(e) => setF({ ...f, priceUnit: e.target.value })} /></Field>
        </div>
        <InlineError msg={err} />
        <button className="btn-ghost">Add listing</button>
      </form>
    </Card>
  );
}
