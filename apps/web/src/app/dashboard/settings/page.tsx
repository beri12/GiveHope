'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { ACCOUNT_TYPES } from '@/lib/categories';
import { humanize } from '@/lib/format';
import { Card, Field, InlineError, Loading, PageHeader } from '@/components/ui';
import { URL_HINT, lines } from '@/components/forms';

export default function Settings() {
  const { user, ready } = useRequireAuth();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Settings" />
      <div className="container grid gap-8 py-8 lg:grid-cols-[1.4fr_1fr]">
        <Profile />
        <div className="space-y-6"><AccountTypes /><Account /></div>
      </div>
    </>
  );
}

function Profile() {
  const { user, refresh } = useRequireAuth();
  const p = user!.profile ?? {};
  const [f, setF] = useState({ name: user!.name, avatarUrl: user!.avatarUrl ?? '', headline: p.headline ?? '', bio: p.bio ?? '', country: p.country ?? '', location: p.location ?? '', website: p.website ?? '', skills: (p.skills ?? []).join(', '), isPublic: p.isPublic !== false });
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: any) => { setOk(false); setF({ ...f, [k]: v }); };
  return (
    <Card>
      <h2 className="mb-4 text-lg font-black">Public profile</h2>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setErr(null);
        try {
          await api.patch('/users/me', {
            name: f.name.trim(), ...(f.avatarUrl ? { avatarUrl: f.avatarUrl } : {}), headline: f.headline.trim(), bio: f.bio.trim(), country: f.country.trim(), location: f.location.trim(),
            ...(f.website ? { website: f.website } : {}), skills: lines(f.skills), isPublic: f.isPublic,
          });
          await refresh(); setOk(true);
        } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className="field" required maxLength={80} value={f.name} onChange={(e) => set('name')(e.target.value)} /></Field>
          <Field label="Headline"><input className="field" maxLength={140} value={f.headline} onChange={(e) => set('headline')(e.target.value)} /></Field>
        </div>
        <Field label="Bio"><textarea className="field" rows={4} maxLength={4000} value={f.bio} onChange={(e) => set('bio')(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Country"><input className="field" maxLength={60} value={f.country} onChange={(e) => set('country')(e.target.value)} /></Field>
          <Field label="City"><input className="field" maxLength={120} value={f.location} onChange={(e) => set('location')(e.target.value)} /></Field>
          <Field label="Website"><input className="field" type="url" value={f.website} onChange={(e) => set('website')(e.target.value)} /></Field>
          <Field label="Photo URL" hint={URL_HINT}><input className="field" type="url" value={f.avatarUrl} onChange={(e) => set('avatarUrl')(e.target.value)} /></Field>
        </div>
        <Field label="Skills" hint="Comma-separated"><input className="field" value={f.skills} onChange={(e) => set('skills')(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={f.isPublic} onChange={(e) => set('isPublic')(e.target.checked)} />Show my bio, location and skills on my public profile</label>
        <p className="text-xs text-muted">Your email address is never shown publicly.</p>
        <InlineError msg={err} />
        {ok && <p role="status" className="text-sm font-bold text-success">Saved.</p>}
        <button className="btn-primary" disabled={busy}>Save profile</button>
      </form>
    </Card>
  );
}

function AccountTypes() {
  const { user, refresh } = useRequireAuth();
  const [sel, setSel] = useState<string[]>(user!.roles.filter((r) => ACCOUNT_TYPES.some(([k]) => k === r)));
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  return (
    <Card>
      <h2 className="mb-1 text-lg font-black">How you use Givora</h2>
      <p className="mb-3 text-sm text-muted">Choose any that apply. This tailors your dashboard; it does not grant staff permissions.</p>
      <div className="space-y-2">{ACCOUNT_TYPES.map(([k, label, body]) => (
        <label key={k} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3">
          <input type="checkbox" className="mt-1" checked={sel.includes(k)} onChange={(e) => { setOk(false); setSel(e.target.checked ? [...sel, k] : sel.filter((x) => x !== k)); }} />
          <span><b className="text-sm">{label}</b><span className="block text-xs text-muted">{body}</span></span>
        </label>
      ))}</div>
      <InlineError msg={err} />
      {ok && <p role="status" className="mt-2 text-sm font-bold text-success">Saved.</p>}
      <button className="btn-dark mt-3" onClick={async () => { setErr(null); try { await api.put('/users/me/account-types', { types: sel }); await refresh(); setOk(true); } catch (x) { setErr(errorMessage(x)); } }}>Save</button>
    </Card>
  );
}

function Account() {
  const { user, logout } = useRequireAuth();
  const router = useRouter();
  const staff = user!.roles.filter((r) => !ACCOUNT_TYPES.some(([k]) => k === r) && r !== 'INDIVIDUAL');
  return (
    <Card>
      <h2 className="mb-2 text-lg font-black">Account</h2>
      <p className="text-sm">Signed in as <b>{user!.email}</b></p>
      {staff.length > 0 && <p className="mt-1 text-sm">Staff roles: {staff.map(humanize).join(', ')}</p>}
      <button className="btn-ghost mt-4" onClick={async () => { await logout(); router.push('/'); }}>Sign out</button>
      <p className="mt-4 text-xs text-muted">To change your email or password, or to close your account, contact support from the Contact page.</p>
    </Card>
  );
}
