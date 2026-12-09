'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { INNOVATION_CATEGORIES, INNOVATION_STAGES, SUPPORT_TYPES } from '@/lib/categories';
import { Field, InlineError, Loading, StatusBadge } from '@/components/ui';
import { MultiPick, OrgPicker, Select, Steps, URL_HINT, lines } from '@/components/forms';
import { humanize } from '@/lib/format';
import { isSample } from '@/components/ui/Photo'; // demo AI sample covers are site paths, not editable URLs

const STEPS = ['Basics', 'Summary', 'Problem', 'Solution', 'Users', 'Stage', 'Team', 'Media', 'Support', 'Privacy', 'Review'];
const EMPTY = { title: '', category: '', summary: '', problem: '', solution: '', targetUsers: '', country: '', location: '', stage: '', teamDescription: '', coverUrl: '', prototypeUrl: '', videoUrl: '', images: '', supportNeeded: [] as string[], fundingNeeded: '', visibility: 'PUBLIC', confidentialNotes: '', organizationId: '' };
type Form = typeof EMPTY;

export function InnovationWizard({ id: initialId }: { id?: string }) {
  const [id, setId] = useState(initialId);
  const [f, setF] = useState<Form>(EMPTY);
  const [meta, setMeta] = useState<any>(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(!!initialId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const load = async (key: string) => {
    const i = await api.get(`/innovations/mine`).then((rows: any[]) => rows.find((r) => r.id === key));
    if (!i) throw new Error('Innovation not found');
    const full = await api.get(`/innovations/${i.slug}`);
    setMeta(full);
    setF({
      title: full.title ?? '', category: full.category ?? '', summary: full.summary ?? '', problem: full.problem ?? '', solution: full.solution ?? '', targetUsers: full.targetUsers ?? '',
      country: full.country ?? '', location: full.location ?? '', stage: full.stage ?? '', teamDescription: full.teamDescription ?? '', coverUrl: isSample(full.coverUrl) ? '' : full.coverUrl ?? '', prototypeUrl: full.prototypeUrl ?? '',
      videoUrl: full.videoUrl ?? '', images: (full.images ?? []).join('\n'), supportNeeded: full.supportNeeded ?? [], fundingNeeded: full.fundingNeededCents ? String(full.fundingNeededCents / 100) : '',
      visibility: full.visibility ?? 'PUBLIC', confidentialNotes: full.confidentialNotes ?? '', organizationId: full.organizationId ?? '',
    });
    return full;
  };
  useEffect(() => { if (initialId) load(initialId).then((full) => setStep(Math.min(10, Math.max(0, (full.draftStep ?? 1) - 1)))).catch((e) => setErr(errorMessage(e))).finally(() => setLoading(false)); }, [initialId]); // eslint-disable-line react-hooks/exhaustive-deps

  const payload = (draftStep: number) => ({
    title: f.title.trim(), category: f.category || undefined, summary: f.summary.trim() || undefined, problem: f.problem.trim() || undefined, solution: f.solution.trim() || undefined,
    targetUsers: f.targetUsers.trim() || undefined, country: f.country.trim() || undefined, location: f.location.trim() || undefined, stage: f.stage || undefined,
    teamDescription: f.teamDescription.trim() || undefined, coverUrl: f.coverUrl || undefined, prototypeUrl: f.prototypeUrl || undefined, videoUrl: f.videoUrl || undefined,
    images: lines(f.images), supportNeeded: f.supportNeeded, fundingNeeded: f.fundingNeeded ? Number(f.fundingNeeded) : undefined, visibility: f.visibility,
    confidentialNotes: f.confidentialNotes.trim() || undefined, draftStep, ...(id ? {} : { organizationId: f.organizationId || undefined }),
  });

  async function saveAndGo(next: number) {
    setBusy(true); setErr(null);
    try {
      if (!id) { const r = await api.post('/innovations', payload(next + 1)); setId(r.id); window.history.replaceState(null, '', `/dashboard/innovations/${r.id}`); await load(r.id); }
      else { await api.patch(`/innovations/${id}`, payload(Math.max(next + 1, meta?.draftStep ?? 1))); }
      setSaved('Draft saved'); setStep(next);
    } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setErr(null);
    try { await api.patch(`/innovations/${id}`, payload(11)); await api.post(`/innovations/${id}/submit`); await load(id!); setSaved('Submitted for review'); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  }

  if (loading) return <Loading />;
  const canNext = [f.title.trim().length >= 4 && !!f.category, f.summary.trim().length >= 10, f.problem.trim().length >= 10, f.solution.trim().length >= 10, f.targetUsers.trim().length >= 3 && f.country.trim().length >= 2, !!f.stage, true, true, true, true, true][step];
  const locked = meta && !['DRAFT', 'REJECTED'].includes(meta.status);

  return (
    <div className="container max-w-3xl py-10">
      {meta && <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={meta.status} />{meta.moderationNote && <span className="font-bold text-amber-800">Moderator note: {meta.moderationNote}</span>}{meta.status === 'PUBLISHED' && <Link href={`/innovations/${meta.slug}`} className="font-bold">View public page →</Link>}</div>}
      <Steps steps={STEPS} current={step} onJump={(i) => id && setStep(i)} />
      <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (step < 10) void saveAndGo(step + 1); }}>
        {step === 0 && <>
          <Field label="Name of your idea"><input className="field" required minLength={4} maxLength={140} value={f.title} onChange={(e) => set('title')(e.target.value)} /></Field>
          <Select label="Sector" value={f.category} onChange={set('category')} options={INNOVATION_CATEGORIES} required />
          {!id && <OrgPicker value={f.organizationId} onChange={set('organizationId')} />}
        </>}
        {step === 1 && <Field label="One-paragraph summary" hint="What it is, in plain language. Max 300 characters."><textarea className="field" rows={4} maxLength={300} value={f.summary} onChange={(e) => set('summary')(e.target.value)} /></Field>}
        {step === 2 && <Field label="What problem does it solve?" hint="Who has the problem, how often, and what it costs them."><textarea className="field" rows={8} maxLength={6000} value={f.problem} onChange={(e) => set('problem')(e.target.value)} /></Field>}
        {step === 3 && <Field label="How does your solution work?" hint="Keep secret details for the Privacy step — this text can be public."><textarea className="field" rows={8} maxLength={6000} value={f.solution} onChange={(e) => set('solution')(e.target.value)} /></Field>}
        {step === 4 && <>
          <Field label="Who will use it?"><textarea className="field" rows={4} maxLength={3000} value={f.targetUsers} onChange={(e) => set('targetUsers')(e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Country"><input className="field" maxLength={60} value={f.country} onChange={(e) => set('country')(e.target.value)} /></Field><Field label="City or region (optional)"><input className="field" maxLength={120} value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field></div>
        </>}
        {step === 5 && <Select label="Current stage" value={f.stage} onChange={set('stage')} options={INNOVATION_STAGES} required />}
        {step === 6 && <>
          <Field label="About the team (optional)"><textarea className="field" rows={4} maxLength={4000} value={f.teamDescription} onChange={(e) => set('teamDescription')(e.target.value)} /></Field>
          {id && <TeamEditor id={id} team={meta?.team ?? []} onChange={() => load(id)} />}
        </>}
        {step === 7 && <>
          <Field label="Cover image URL" hint={URL_HINT}><input className="field" type="url" value={f.coverUrl} onChange={(e) => set('coverUrl')(e.target.value)} /></Field>
          <Field label="Prototype or demo URL"><input className="field" type="url" value={f.prototypeUrl} onChange={(e) => set('prototypeUrl')(e.target.value)} /></Field>
          <Field label="Video URL"><input className="field" type="url" value={f.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} /></Field>
          <Field label="More image URLs" hint="One per line, up to 10."><textarea className="field" rows={3} value={f.images} onChange={(e) => set('images')(e.target.value)} /></Field>
          {id && <DocEditor id={id} docs={meta?.documents ?? []} onChange={() => load(id)} />}
        </>}
        {step === 8 && <>
          <MultiPick label="What support do you need?" value={f.supportNeeded} onChange={set('supportNeeded')} options={SUPPORT_TYPES} />
          <Field label="Estimated funding need (optional, whole USD)" hint="Used for discovery only. Givora does not sell equity or take investments."><input className="field" inputMode="numeric" value={f.fundingNeeded} onChange={(e) => set('fundingNeeded')(e.target.value.replace(/\D/g, '').slice(0, 9))} /></Field>
        </>}
        {step === 9 && <>
          <Select label="Who can see this idea once published?" value={f.visibility} onChange={set('visibility')} options={[['PUBLIC', 'Everyone'], ['REGISTERED', 'Signed-in members only'], ['PRIVATE', 'Only me and my team']]} />
          <Field label="Confidential notes" hint="Never shown publicly — only you, your team and the reviewing moderator."><textarea className="field border-amber-300 bg-amber-50/40" rows={6} maxLength={6000} value={f.confidentialNotes} onChange={(e) => set('confidentialNotes')(e.target.value)} /></Field>
          <p className="flex gap-2 text-xs text-muted"><Lock className="h-4 w-4 shrink-0" />Don’t put trade secrets in the public fields. Givora cannot guarantee protection of ideas you publish; consider legal advice on IP before sharing.</p>
        </>}
        {step === 10 && (
          <div className="space-y-2 rounded-2xl bg-surface p-5 text-sm">
            <p className="text-lg font-black">{f.title}</p><p>{humanize(f.category)} · {humanize(f.stage)} · {f.country}</p><p className="text-body">{f.summary}</p>
            <p>Looking for: {f.supportNeeded.map(humanize).join(', ') || '—'}</p><p>Visibility: {humanize(f.visibility)}</p>
            <p className="pt-2 text-xs text-muted">A moderator reviews each idea before it is published. You’ll get a notification with the decision.</p>
          </div>
        )}
        <InlineError msg={err} />
        {saved && !err && <p role="status" className="text-sm font-bold text-success">{saved}</p>}
        <div className="flex justify-between gap-3 pt-2">
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          {step < 10 ? <button className="btn-dark" disabled={busy || !canNext}>{busy ? 'Saving…' : 'Save & continue'}</button>
            : <button type="button" className="btn-primary" disabled={busy || !id || locked} onClick={submit}>{locked ? 'Already submitted' : 'Submit for review'}</button>}
        </div>
      </form>
    </div>
  );
}

function TeamEditor({ id, team, onChange }: { id: string; team: any[]; onChange: () => void }) {
  const [m, setM] = useState({ name: '', role: '' });
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-2 font-extrabold">Team members</p>
      <ul className="mb-3 space-y-1 text-sm">{team.map((t) => <li key={t.id} className="flex items-center justify-between"><span><b>{t.name}</b> — {t.role}</span><button type="button" aria-label={`Remove ${t.name}`} onClick={async () => { await api.del(`/innovations/${id}/team/${t.id}`); onChange(); }}><Trash2 className="h-4 w-4 text-muted" /></button></li>)}</ul>
      <div className="flex flex-wrap gap-2"><input aria-label="Name" placeholder="Name" className="field flex-1" value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} /><input aria-label="Role" placeholder="Role" className="field flex-1" value={m.role} onChange={(e) => setM({ ...m, role: e.target.value })} />
        <button type="button" className="btn-ghost py-2" disabled={m.name.length < 2 || m.role.length < 2} onClick={async () => { try { await api.post(`/innovations/${id}/team`, m); setM({ name: '', role: '' }); setErr(null); onChange(); } catch (x) { setErr(errorMessage(x)); } }}>Add</button></div>
      <InlineError msg={err} />
    </div>
  );
}

export function DocEditor({ id, docs, onChange, base = 'innovations' }: { id: string; docs: any[]; onChange: () => void; base?: 'innovations' | 'projects' }) {
  const [d, setD] = useState({ name: '', url: '', isPublic: false });
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-2 font-extrabold">Documents (links)</p>
      <ul className="mb-3 space-y-1 text-sm">{docs.map((x) => <li key={x.id} className="flex items-center justify-between gap-2"><span>{x.isPublic ? '' : '🔒 '}<b>{x.name}</b> <span className="text-muted">{x.isPublic ? 'public' : 'private'}</span></span><button type="button" aria-label={`Remove ${x.name}`} onClick={async () => { await api.del(`/${base}/${id}/documents/${x.id}`); onChange(); }}><Trash2 className="h-4 w-4 text-muted" /></button></li>)}</ul>
      <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto_auto]"><input aria-label="Document name" placeholder="Name" className="field" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /><input aria-label="Document URL" placeholder="https://…" type="url" className="field" value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} />
        <label className="flex items-center gap-1 text-sm font-bold"><input type="checkbox" checked={d.isPublic} onChange={(e) => setD({ ...d, isPublic: e.target.checked })} />Public</label>
        <button type="button" className="btn-ghost py-2" disabled={d.name.length < 2 || !d.url.startsWith('http')} onClick={async () => { try { await api.post(`/${base}/${id}/documents`, d); setD({ name: '', url: '', isPublic: false }); setErr(null); onChange(); } catch (x) { setErr(errorMessage(x)); } }}>Add</button></div>
      <InlineError msg={err} />
    </div>
  );
}
