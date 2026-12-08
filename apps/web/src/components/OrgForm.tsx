'use client';

import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { ORG_TYPES } from '@/lib/categories';
import { Field, InlineError } from '@/components/ui';
import { Select, URL_HINT } from '@/components/forms';

/** Create or edit an organization profile. */
export function OrgForm({ existing, onSaved }: { existing?: any; onSaved: (org: any) => void }) {
  const [f, setF] = useState({
    name: existing?.name ?? '', type: existing?.type ?? '', country: existing?.country ?? '', location: existing?.location ?? '', registrationNumber: existing?.registrationNumber ?? '',
    mission: existing?.mission ?? '', description: existing?.description ?? '', website: existing?.website ?? '', logoUrl: existing?.logoUrl ?? '', email: existing?.email ?? '', phone: existing?.phone ?? '',
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr(null);
      // Empty optional fields are omitted (left unchanged when editing).
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v !== ''));
      try { onSaved(existing ? await api.patch(`/organizations/${existing.id}`, body) : await api.post('/organizations', body)); }
      catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organization name"><input className="field" required minLength={2} maxLength={120} value={f.name} onChange={(e) => set('name')(e.target.value)} /></Field>
        <Select label="Type" value={f.type} onChange={set('type')} required options={ORG_TYPES} />
        <Field label="Country"><input className="field" required minLength={2} maxLength={60} value={f.country} onChange={(e) => set('country')(e.target.value)} /></Field>
        <Field label="City (optional)"><input className="field" maxLength={120} value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
      </div>
      <Field label="Registration number (optional)" hint="Shown only to your team and reviewers."><input className="field" maxLength={80} value={f.registrationNumber} onChange={(e) => set('registrationNumber')(e.target.value)} /></Field>
      <Field label="Mission"><textarea className="field" rows={2} maxLength={2000} value={f.mission} onChange={(e) => set('mission')(e.target.value)} /></Field>
      <Field label="About"><textarea className="field" rows={5} maxLength={8000} value={f.description} onChange={(e) => set('description')(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Website"><input className="field" type="url" value={f.website} onChange={(e) => set('website')(e.target.value)} /></Field>
        <Field label="Logo URL" hint={URL_HINT}><input className="field" type="url" value={f.logoUrl} onChange={(e) => set('logoUrl')(e.target.value)} /></Field>
        <Field label="Contact email"><input className="field" type="email" value={f.email} onChange={(e) => set('email')(e.target.value)} /></Field>
        <Field label="Phone"><input className="field" maxLength={40} value={f.phone} onChange={(e) => set('phone')(e.target.value)} /></Field>
      </div>
      <InlineError msg={err} />
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Create organization'}</button>
    </form>
  );
}
