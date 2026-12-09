'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { CURRENCIES, PARTNER_TYPES, PROJECT_CATEGORIES } from '@/lib/categories';
import { Field, InlineError } from '@/components/ui';
import { MultiPick, OrgPicker, Select, URL_HINT, lines } from '@/components/forms';
import { isSample } from '@/components/ui/Photo'; // demo AI sample covers are site paths, not editable URLs

const d10 = (v?: string | null) => (v ? String(v).slice(0, 10) : '');

/** Create (no project) or edit (project given) the descriptive fields of a project. */
export function ProjectForm({ project, onSaved }: { project?: any; onSaved: (p: any) => void }) {
  const p = project ?? {};
  const [f, setF] = useState({
    title: p.title ?? '', summary: p.summary ?? '', category: p.category ?? '', country: p.country ?? '', location: p.location ?? '',
    problem: p.problem ?? '', objectives: p.objectives ?? '', description: p.description ?? '', implementingOrg: p.implementingOrg ?? '',
    targetBeneficiaries: p.targetBeneficiaries ?? '', beneficiaryCount: p.beneficiaryCount != null ? String(p.beneficiaryCount) : '', expectedResults: p.expectedResults ?? '',
    startDate: d10(p.startDate), endDate: d10(p.endDate), currency: p.currency ?? 'usd', requiredPartners: (p.requiredPartners ?? []) as string[], requiredSkills: (p.requiredSkills ?? []).join(', '),
    risks: p.risks ?? '', indicators: p.indicators ?? '', coverUrl: isSample(p.coverUrl) ? '' : p.coverUrl ?? '', videoUrl: p.videoUrl ?? '', organizationId: p.organizationId ?? '', campaignId: p.campaignId ?? '',
  });
  const myCampaigns = useApi<any[]>('/campaigns/mine');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const set = (k: keyof typeof f) => (v: any) => setF({ ...f, [k]: v });
  const t = (k: keyof typeof f) => ({ value: f[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k)(e.target.value) });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setOk(false);
    const opt = (v: string) => v.trim() || undefined;
    const body = {
      title: f.title.trim(), summary: f.summary.trim(), category: f.category, country: f.country.trim(), location: opt(f.location), problem: opt(f.problem), objectives: opt(f.objectives),
      description: opt(f.description), implementingOrg: opt(f.implementingOrg), targetBeneficiaries: opt(f.targetBeneficiaries), beneficiaryCount: f.beneficiaryCount ? Number(f.beneficiaryCount) : undefined,
      expectedResults: opt(f.expectedResults), startDate: f.startDate ? new Date(f.startDate).toISOString() : undefined, endDate: f.endDate ? new Date(f.endDate).toISOString() : undefined,
      currency: f.currency, requiredPartners: f.requiredPartners, requiredSkills: lines(f.requiredSkills), risks: opt(f.risks), indicators: opt(f.indicators),
      coverUrl: opt(f.coverUrl), videoUrl: opt(f.videoUrl), organizationId: opt(f.organizationId), campaignId: opt(f.campaignId),
    };
    try { const r = project ? await api.patch(`/projects/${project.id}`, body) : await api.post('/projects', body); setOk(true); onSaved(r); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="Project title"><input className="field" required minLength={5} maxLength={140} {...t('title')} /></Field>
      <Field label="Short summary" hint="10–400 characters."><textarea className="field" rows={3} required minLength={10} maxLength={400} {...t('summary')} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Select label="Sector" value={f.category} onChange={set('category')} options={PROJECT_CATEGORIES} required />
        <Field label="Country"><input className="field" required minLength={2} maxLength={60} {...t('country')} /></Field>
        <Field label="Location (optional)"><input className="field" maxLength={120} {...t('location')} /></Field>
      </div>
      {!project && <OrgPicker value={f.organizationId} onChange={set('organizationId')} label="Owning organization" />}
      <Field label="Problem" hint="Required before submitting for review."><textarea className="field" rows={4} maxLength={6000} {...t('problem')} /></Field>
      <Field label="Objectives" hint="Required before submitting for review."><textarea className="field" rows={4} maxLength={6000} {...t('objectives')} /></Field>
      <Field label="Full description (optional)"><textarea className="field" rows={5} maxLength={12000} {...t('description')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Target beneficiaries"><textarea className="field" rows={2} maxLength={4000} {...t('targetBeneficiaries')} /></Field>
        <Field label="Number of beneficiaries"><input className="field" inputMode="numeric" value={f.beneficiaryCount} onChange={(e) => set('beneficiaryCount')(e.target.value.replace(/\D/g, ''))} /></Field>
      </div>
      <Field label="Expected results"><textarea className="field" rows={3} maxLength={4000} {...t('expectedResults')} /></Field>
      <Field label="Monitoring indicators"><textarea className="field" rows={2} maxLength={4000} {...t('indicators')} /></Field>
      <Field label="Risks and mitigation"><textarea className="field" rows={2} maxLength={4000} {...t('risks')} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Start date"><input className="field" type="date" {...t('startDate')} /></Field>
        <Field label="End date"><input className="field" type="date" {...t('endDate')} /></Field>
        <Select label="Currency" value={f.currency} onChange={set('currency')} options={CURRENCIES.map((c) => [c, c.toUpperCase()])} />
      </div>
      <MultiPick label="Partners needed" value={f.requiredPartners} onChange={set('requiredPartners')} options={PARTNER_TYPES} />
      <Field label="Skills needed" hint="Comma separated."><input className="field" {...t('requiredSkills')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cover image URL" hint={URL_HINT}><input className="field" type="url" {...t('coverUrl')} /></Field>
        <Field label="Video URL"><input className="field" type="url" {...t('videoUrl')} /></Field>
      </div>
      {myCampaigns.data && myCampaigns.data.length > 0 && <Select label="Link a fundraiser (its confirmed donations count toward this project)" value={f.campaignId} onChange={set('campaignId')} empty="None" options={myCampaigns.data.map((c) => [c.id, c.title])} />}
      <InlineError msg={err} />
      {ok && <p role="status" className="text-sm font-bold text-success">Saved.</p>}
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : project ? 'Save changes' : 'Create draft project'}</button>
      <p className="text-xs text-muted">The total budget is calculated from the budget items you add next.</p>
    </form>
  );
}
