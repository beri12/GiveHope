'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { CATEGORIES, CURRENCIES } from '@/lib/categories';
import { Field, InlineError, Loading, PageHeader } from '@/components/ui';
import { OrgPicker, Select, Steps, URL_HINT } from '@/components/forms';

const STEPS = ['Basics', 'Story', 'Goal', 'Media', 'Review'];

export default function CreateCampaign() {
  const { user, ready } = useRequireAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ title: '', category: '', location: '', region: '', beneficiaryName: '', beneficiaryRelation: '', story: '', goal: '', currency: 'usd', endsAt: '', coverUrl: '', videoUrl: '', organizationId: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  if (!ready || !user) return <Loading />;

  const valid = [
    f.title.trim().length >= 8 && f.category && f.location.trim().length >= 2,
    f.story.trim().length >= 50,
    /^\d+$/.test(f.goal) && Number(f.goal) >= 100 && Number(f.goal) <= 10000000,
    true, true,
  ];

  async function save(submit: boolean) {
    setBusy(true); setErr(null);
    try {
      const c = await api.post('/campaigns', {
        title: f.title.trim(), story: f.story.trim(), category: f.category, location: f.location.trim(), region: f.region || undefined,
        goal: Number(f.goal), currency: f.currency, endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : undefined,
        coverUrl: f.coverUrl || undefined, videoUrl: f.videoUrl || undefined, beneficiaryName: f.beneficiaryName || undefined,
        beneficiaryRelation: f.beneficiaryRelation || undefined, organizationId: f.organizationId || undefined, submit,
      });
      router.push(`/dashboard/fundraising/${c.id}?created=${submit ? 'submitted' : 'draft'}`);
    } catch (x) { setErr(errorMessage(x)); setBusy(false); }
  }

  return (
    <>
      <PageHeader eyebrow="Start a fundraiser" title="Tell people what you’re raising money for" body="Your fundraiser is reviewed by our moderators before it goes public. You can save a draft at any time." />
      <div className="container max-w-3xl py-10">
        <Steps steps={STEPS} current={step} onJump={setStep} />
        <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (step < STEPS.length - 1) setStep(step + 1); }}>
          {step === 0 && <>
            <Field label="Fundraiser title" hint="8–120 characters."><input className="field" required minLength={8} maxLength={120} value={f.title} onChange={(e) => set('title')(e.target.value)} /></Field>
            <Select label="Category" value={f.category} onChange={set('category')} required options={CATEGORIES.map((c) => [c.key, c.label])} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location" hint="City and country"><input className="field" required value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
              <Select label="Region (optional)" value={f.region} onChange={set('region')} options={['United States', 'Europe', 'Africa', 'Asia', 'Latin America'].map((r) => [r, r])} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Who benefits? (optional)" hint="A person, group or organization"><input className="field" maxLength={120} value={f.beneficiaryName} onChange={(e) => set('beneficiaryName')(e.target.value)} /></Field>
              <Field label="Your relationship to them (optional)"><input className="field" maxLength={80} value={f.beneficiaryRelation} onChange={(e) => set('beneficiaryRelation')(e.target.value)} /></Field>
            </div>
            <OrgPicker value={f.organizationId} onChange={set('organizationId')} />
          </>}
          {step === 1 && <Field label="Your story" hint={`Explain the need, how the money will be used, and who you are. At least 50 characters (${f.story.trim().length} so far).`}>
            <textarea className="field" rows={14} required minLength={50} maxLength={10000} value={f.story} onChange={(e) => set('story')(e.target.value)} /></Field>}
          {step === 2 && <>
            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <Field label="Fundraising goal" hint="Whole amount, at least 100."><input className="field" inputMode="numeric" required value={f.goal} onChange={(e) => set('goal')(e.target.value.replace(/\D/g, ''))} /></Field>
              <Select label="Currency" value={f.currency} onChange={set('currency')} options={CURRENCIES.map((c) => [c, c.toUpperCase()])} />
            </div>
            <Field label="End date (optional)"><input className="field" type="date" min={new Date().toISOString().slice(0, 10)} value={f.endsAt} onChange={(e) => set('endsAt')(e.target.value)} /></Field>
          </>}
          {step === 3 && <>
            <Field label="Cover image URL (optional)" hint={URL_HINT}><input className="field" type="url" value={f.coverUrl} onChange={(e) => set('coverUrl')(e.target.value)} /></Field>
            <Field label="Video URL (optional)" hint="YouTube, Vimeo or similar."><input className="field" type="url" value={f.videoUrl} onChange={(e) => set('videoUrl')(e.target.value)} /></Field>
          </>}
          {step === 4 && (
            <div className="space-y-2 rounded-2xl bg-surface p-5 text-sm">
              <p><b>{f.title}</b> · {f.location}</p>
              <p>Goal: {f.goal} {f.currency.toUpperCase()}</p>
              <p className="line-clamp-4 text-body">{f.story}</p>
              <p className="pt-2 text-xs text-muted">By submitting, you confirm the information is accurate. Moderators may ask for evidence. Withdrawals are only released after the campaign is verified.</p>
            </div>
          )}
          <InlineError msg={err} />
          <div className="flex flex-wrap justify-between gap-3 pt-2">
            <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            <div className="flex gap-3">
              <button type="button" className="btn-ghost" disabled={busy || !valid[0] || !valid[1] || !valid[2]} onClick={() => save(false)}>Save draft</button>
              {step < STEPS.length - 1 ? <button className="btn-dark" disabled={!valid[step]}>Continue</button>
                : <button type="button" className="btn-primary" disabled={busy || !valid.every(Boolean)} onClick={() => save(true)}>Submit for review</button>}
            </div>
          </div>
          {step < 2 && <p className="text-xs text-muted">You can save a draft once the basics, story and goal are filled in.</p>}
        </form>
      </div>
    </>
  );
}
