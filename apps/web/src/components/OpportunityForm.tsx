'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CURRENCIES, INFO_ONLY_TYPES, OPPORTUNITY_TYPES } from '@/lib/categories';
import { toDecimalString } from '@/lib/format';
import { Field, InlineError } from '@/components/ui';
import { Select, lines } from '@/components/forms';

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');
const iso = (d: string) => (d ? new Date(d).toISOString() : undefined);

/**
 * Create or edit a funding opportunity. Verified organizations publish their own programmes;
 * platform moderators may list third-party programmes, which must cite a source.
 */
export function OpportunityForm({ existing }: { existing?: any }) {
  const { user, can } = useAuth();
  const router = useRouter();
  const verifiedOrgs = (user?.organizations ?? []).filter((o) => ['OWNER', 'ADMIN', 'EDITOR'].includes(o.memberRole) && o.verificationStatus === 'VERIFIED');
  const moderator = can('opportunity.moderate');
  const [f, setF] = useState({
    title: existing?.title ?? '', providerName: existing?.providerName ?? '', providerOrgId: existing?.providerOrgId ?? (moderator ? '' : verifiedOrgs[0]?.id ?? ''),
    type: existing?.type ?? '', description: existing?.description ?? '', eligibility: existing?.eligibility ?? '',
    countries: (existing?.countries ?? []).join(', '), applicantTypes: (existing?.applicantTypes ?? []).join(', '), sectors: (existing?.sectors ?? []).join(', '), stages: (existing?.stages ?? []).join(', '),
    amountMin: existing?.amountMin ?? '', amountMax: existing?.amountMax ?? '', benefit: existing?.benefit ?? '', currency: existing?.currency ?? 'usd',
    deadline: day(existing?.deadline), startDate: day(existing?.startDate), applicationUrl: existing?.applicationUrl ?? '', requiredDocuments: (existing?.requiredDocuments ?? []).join('\n'),
    contactEmail: existing?.contactEmail ?? '', terms: existing?.terms ?? '', sourceUrl: existing?.sourceUrl ?? '', lastCheckedAt: day(existing?.lastCheckedAt) || new Date().toISOString().slice(0, 10),
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  if (!moderator && !verifiedOrgs.length) {
    return <p className="rounded-2xl bg-surface p-5 text-sm">Opportunities are published by verified organizations. Ask an owner of your organization to request verification from its dashboard, then come back here.</p>;
  }
  const thirdParty = !f.providerOrgId;

  async function save(submit: boolean) {
    setErr(null);
    const amountMin = f.amountMin ? toDecimalString(f.amountMin) : undefined;
    const amountMax = f.amountMax ? toDecimalString(f.amountMax) : undefined;
    if ((f.amountMin && !amountMin) || (f.amountMax && !amountMax)) { setErr('Amounts must be numbers with up to two decimals.'); return; }
    if (thirdParty && !f.sourceUrl) { setErr('Third-party opportunities need the official source link.'); return; }
    const body = {
      title: f.title.trim(), providerName: f.providerName.trim(), ...(f.providerOrgId ? { providerOrgId: f.providerOrgId } : {}), type: f.type, description: f.description.trim(),
      eligibility: f.eligibility.trim() || undefined, countries: lines(f.countries), applicantTypes: lines(f.applicantTypes), sectors: lines(f.sectors), stages: lines(f.stages),
      amountMin, amountMax, benefit: f.benefit.trim() || undefined, currency: f.currency, deadline: iso(f.deadline), startDate: iso(f.startDate),
      applicationUrl: f.applicationUrl || undefined, requiredDocuments: lines(f.requiredDocuments), contactEmail: f.contactEmail || undefined, terms: f.terms.trim() || undefined,
      sourceUrl: f.sourceUrl || undefined, lastCheckedAt: iso(f.lastCheckedAt),
    };
    setBusy(true);
    try {
      if (existing) {
        await api.patch(`/opportunities/${existing.id}`, body);
        if (submit) await api.post(`/opportunities/${existing.id}/submit`);
      } else {
        await api.post('/opportunities', { ...body, submit });
      }
      router.push('/dashboard/opportunities?tab=published');
    } catch (x) { setErr(errorMessage(x)); setBusy(false); }
  }

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void save(true); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Published by" value={f.providerOrgId} onChange={(v) => { const o = verifiedOrgs.find((x) => x.id === v); setF({ ...f, providerOrgId: v, providerName: o ? o.name : f.providerName }); }}
          options={verifiedOrgs.map((o) => [o.id, o.name] as [string, string])} empty={moderator ? 'A third-party funder (platform listing)' : 'Choose…'} required={!moderator} />
        <Field label="Funder name" hint="The organization that runs the programme."><input className="field" required minLength={2} maxLength={160} value={f.providerName} onChange={(e) => set('providerName')(e.target.value)} /></Field>
      </div>
      <Field label="Title"><input className="field" required minLength={5} maxLength={160} value={f.title} onChange={(e) => set('title')(e.target.value)} /></Field>
      <Select label="Type" value={f.type} onChange={set('type')} required options={OPPORTUNITY_TYPES.map((t) => [t, t.charAt(0) + t.slice(1).toLowerCase().replace(/_/g, ' ')] as [string, string])} />
      {INFO_ONLY_TYPES.includes(f.type) && <p className="rounded-xl bg-amber-50 p-3 text-sm">Investment listings are information only. Givora does not arrange, hold or process investments. Applicants are sent to the funder’s own process.</p>}
      <Field label="Description" hint="What the programme offers and what it is looking for."><textarea className="field" rows={8} required minLength={20} maxLength={12000} value={f.description} onChange={(e) => set('description')(e.target.value)} /></Field>
      <Field label="Eligibility"><textarea className="field" rows={4} maxLength={6000} value={f.eligibility} onChange={(e) => set('eligibility')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Countries" hint="Comma-separated. Leave empty for global."><input className="field" value={f.countries} onChange={(e) => set('countries')(e.target.value)} /></Field>
        <Field label="Who can apply" hint="e.g. NGO, Startup, Researcher"><input className="field" value={f.applicantTypes} onChange={(e) => set('applicantTypes')(e.target.value)} /></Field>
        <Field label="Sectors" hint="e.g. Health, Agriculture"><input className="field" value={f.sectors} onChange={(e) => set('sectors')(e.target.value)} /></Field>
        <Field label="Stages" hint="e.g. Idea, Prototype, Growth"><input className="field" value={f.stages} onChange={(e) => set('stages')(e.target.value)} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Minimum amount"><input className="field" inputMode="decimal" value={f.amountMin} onChange={(e) => set('amountMin')(e.target.value)} /></Field>
        <Field label="Maximum amount"><input className="field" inputMode="decimal" value={f.amountMax} onChange={(e) => set('amountMax')(e.target.value)} /></Field>
        <Select label="Currency" value={f.currency} onChange={set('currency')} options={CURRENCIES.map((c) => [c, c.toUpperCase()] as [string, string])} />
      </div>
      <Field label="Non-financial benefit (optional)" hint="e.g. mentoring, lab access, office space"><input className="field" maxLength={300} value={f.benefit} onChange={(e) => set('benefit')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Application deadline"><input className="field" type="date" value={f.deadline} onChange={(e) => set('deadline')(e.target.value)} /></Field>
        <Field label="Programme start (optional)"><input className="field" type="date" value={f.startDate} onChange={(e) => set('startDate')(e.target.value)} /></Field>
      </div>
      <Field label="Official application link"><input className="field" type="url" value={f.applicationUrl} onChange={(e) => set('applicationUrl')(e.target.value)} /></Field>
      <Field label="Required documents" hint="One per line."><textarea className="field" rows={3} value={f.requiredDocuments} onChange={(e) => set('requiredDocuments')(e.target.value)} /></Field>
      <Field label="Contact email (optional)"><input className="field" type="email" value={f.contactEmail} onChange={(e) => set('contactEmail')(e.target.value)} /></Field>
      <Field label="Terms (optional)"><textarea className="field" rows={3} maxLength={8000} value={f.terms} onChange={(e) => set('terms')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={thirdParty ? 'Source link (required)' : 'Source link (optional)'} hint="Where these details were published by the funder."><input className="field" type="url" required={thirdParty} value={f.sourceUrl} onChange={(e) => set('sourceUrl')(e.target.value)} /></Field>
        <Field label="Details last checked on"><input className="field" type="date" value={f.lastCheckedAt} onChange={(e) => set('lastCheckedAt')(e.target.value)} /></Field>
      </div>
      <InlineError msg={err} />
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={busy}>{moderator ? 'Publish' : 'Submit for review'}</button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={() => save(false)}>Save draft</button>
      </div>
    </form>
  );
}
