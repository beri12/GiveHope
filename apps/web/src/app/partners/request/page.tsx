'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { CURRENCIES, PARTNER_TYPES, SERVICE_CATEGORIES } from '@/lib/categories';
import { toDecimalString } from '@/lib/format';
import { Field, InlineError, Loading, PageHeader } from '@/components/ui';
import { MultiPick, OrgPicker, Select } from '@/components/forms';

export default function RequestPartner() {
  const { user, ready } = useRequireAuth();
  const router = useRouter();
  const projects = useApi<any[]>(user ? '/projects/mine' : null);
  const innovations = useApi<any[]>(user ? '/innovations/mine' : null);
  const [f, setF] = useState({ title: '', description: '', objectives: '', partnerType: '', serviceCategories: [] as string[], budgetMin: '', budgetMax: '', currency: 'usd', timeline: '', country: '', location: '', organizationId: '', projectId: '', innovationId: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: any) => setF({ ...f, [k]: v });
  if (!ready || !user) return <Loading />;
  const bMin = f.budgetMin ? toDecimalString(f.budgetMin) : undefined;
  const bMax = f.budgetMax ? toDecimalString(f.budgetMax) : undefined;

  async function save(submit: boolean) {
    setBusy(true); setErr(null);
    try {
      const r = await api.post('/facilitation', {
        title: f.title.trim(), description: f.description.trim(), objectives: f.objectives.trim() || undefined, partnerType: f.partnerType, serviceCategories: f.serviceCategories,
        budgetMin: bMin ?? undefined, budgetMax: bMax ?? undefined, currency: f.currency, timeline: f.timeline || undefined, country: f.country.trim(), location: f.location || undefined,
        organizationId: f.organizationId || undefined, projectId: f.projectId || undefined, innovationId: f.innovationId || undefined, submit,
      });
      router.push(`/partners/requests/${r.id}`);
    } catch (x) { setErr(errorMessage(x)); setBusy(false); }
  }
  const valid = f.title.trim().length >= 5 && f.description.trim().length >= 30 && f.partnerType && f.country.trim().length >= 2 && bMin !== null && bMax !== null;

  return (
    <>
      <PageHeader eyebrow="Facilitation" title="Request a partner" body="Describe what you need. Facilitators see open requests and suggest providers; providers who fit can send proposals." />
      <form className="container max-w-3xl space-y-5 py-10" onSubmit={(e) => { e.preventDefault(); void save(true); }}>
        <Field label="What do you need?" hint="e.g. “Supplier to install a 40-seat computer lab”"><input className="field" required minLength={5} maxLength={160} value={f.title} onChange={(e) => set('title')(e.target.value)} /></Field>
        <Field label="Describe the work" hint="At least 30 characters. Context, scope, constraints."><textarea className="field" rows={6} required minLength={30} maxLength={8000} value={f.description} onChange={(e) => set('description')(e.target.value)} /></Field>
        <Field label="What does success look like? (optional)"><textarea className="field" rows={3} maxLength={4000} value={f.objectives} onChange={(e) => set('objectives')(e.target.value)} /></Field>
        <Select label="Type of partner" value={f.partnerType} onChange={set('partnerType')} options={PARTNER_TYPES} required />
        <MultiPick label="Relevant services (up to 6)" value={f.serviceCategories} onChange={set('serviceCategories')} options={SERVICE_CATEGORIES} max={6} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Budget from"><input className="field" inputMode="decimal" value={f.budgetMin} onChange={(e) => set('budgetMin')(e.target.value)} aria-invalid={bMin === null} /></Field>
          <Field label="Budget to"><input className="field" inputMode="decimal" value={f.budgetMax} onChange={(e) => set('budgetMax')(e.target.value)} aria-invalid={bMax === null} /></Field>
          <Select label="Currency" value={f.currency} onChange={set('currency')} options={CURRENCIES.map((c) => [c, c.toUpperCase()])} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Timeline"><input className="field" maxLength={200} value={f.timeline} onChange={(e) => set('timeline')(e.target.value)} placeholder="e.g. within 3 months" /></Field>
          <Field label="Country"><input className="field" required maxLength={60} value={f.country} onChange={(e) => set('country')(e.target.value)} /></Field>
          <Field label="Location"><input className="field" maxLength={120} value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
        </div>
        <OrgPicker value={f.organizationId} onChange={set('organizationId')} label="On behalf of" />
        {projects.data && projects.data.length > 0 && <Select label="Related project (optional)" value={f.projectId} onChange={set('projectId')} empty="None" options={projects.data.map((p) => [p.id, p.title])} />}
        {innovations.data && innovations.data.length > 0 && <Select label="Related innovation (optional)" value={f.innovationId} onChange={set('innovationId')} empty="None" options={innovations.data.map((p) => [p.id, p.title])} />}
        <InlineError msg={err} />
        <div className="flex gap-3"><button className="btn-primary" disabled={busy || !valid}>Publish request</button><button type="button" className="btn-ghost" disabled={busy || !valid} onClick={() => save(false)}>Save as draft</button></div>
      </form>
    </>
  );
}
