'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { humanize } from '@/lib/format';
import { Avatar, Card, Empty, ErrorState, Field, InlineError, Loading, PageHeader, Tabs } from '@/components/ui';
import { Select } from '@/components/forms';
import { OrgForm } from '@/components/OrgForm';
import { RequestVerification } from '@/components/dashboard/RequestVerification';

const ROLES = ['OWNER', 'ADMIN', 'EDITOR', 'FINANCE', 'VIEWER'];
const ROLE_HELP: Record<string, string> = {
  OWNER: 'Full control, including owners and deleting',
  ADMIN: 'Edit the profile and manage members',
  EDITOR: 'Create fundraisers, projects and opportunities',
  FINANCE: 'See donations and request withdrawals',
  VIEWER: 'Read-only access',
};
type Tab = 'profile' | 'members' | 'verification';

export default function Page() {
  return <Suspense fallback={<Loading />}><ManageOrg /></Suspense>;
}

function ManageOrg() {
  const { slug } = useParams<{ slug: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const { user, ready, refresh } = useRequireAuth();
  const o = useApi<any>(user ? `/organizations/${slug}` : null);
  const [tab, setTab] = useState<Tab>('profile');
  const [msg, setMsg] = useState<string | null>(sp.get('created') ? 'Organization created. Add your team and request verification.' : null);
  if (!ready || !user || o.loading) return <Loading />;
  if (o.error || !o.data) return <div className="container py-16"><ErrorState error={o.error ?? 'Not found'} /></div>;
  const org = o.data;
  if (!org.myRole) return <div className="container py-16"><Empty title="You are not a member of this organization" action={<Link href={`/organizations/${slug}`} className="btn-ghost hover:no-underline">View public profile</Link>} /></div>;
  const admin = ['OWNER', 'ADMIN'].includes(org.myRole);
  return (
    <>
      <PageHeader eyebrow={`Organization · your role: ${humanize(org.myRole)}`} title={org.name} body={<Link href={`/organizations/${org.slug}`} className="font-bold">View public profile</Link>} />
      <div className="container space-y-6 py-8">
        {msg && <p role="status" className="rounded-xl bg-surface p-3 text-sm font-bold">{msg}</p>}
        <Tabs value={tab} onChange={setTab} items={[{ value: 'profile', label: 'Profile' }, { value: 'members', label: 'Members', count: org.members.length }, { value: 'verification', label: 'Verification' }]} />
        {tab === 'profile' && (admin ? <div className="max-w-3xl"><OrgForm existing={org} onSaved={async (n) => { await refresh(); if (n.slug !== slug) router.replace(`/dashboard/organizations/${n.slug}`); else { await o.reload(); setMsg('Profile saved.'); } }} /></div> : <p className="text-sm text-muted">Only owners and admins can edit the profile.</p>)}
        {tab === 'members' && <Members org={org} admin={admin} me={user.id} reload={async () => { await o.reload(); await refresh(); }} />}
        {tab === 'verification' && (
          <Card className="max-w-2xl">
            {admin ? <RequestVerification subjectType="ORGANIZATION" subjectId={org.id} status={org.verificationStatus} onDone={async () => { await o.reload(); setMsg('Verification requested.'); }} /> : <p className="text-sm">Status: <b>{humanize(org.verificationStatus)}</b>. Owners and admins can request verification.</p>}
            <p className="mt-4 text-xs text-muted">Verified organizations can publish funding opportunities and show a verified badge. Verification confirms registration details at the time of review; it is not an endorsement.</p>
          </Card>
        )}
      </div>
    </>
  );
}

function Members({ org, admin, me, reload }: { org: any; admin: boolean; me: string; reload: () => Promise<void> }) {
  const [f, setF] = useState({ email: '', role: 'EDITOR', title: '' });
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => { setErr(null); try { await fn(); await reload(); return true; } catch (x) { setErr(errorMessage(x)); return false; } };
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card>
        <ul className="divide-y divide-line">{org.members.map((m: any) => (
          <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3"><Avatar name={m.user.name} src={m.user.avatarUrl} /><div><p className="font-bold">{m.user.name}{m.user.id === me && ' (you)'}</p><p className="text-xs text-muted">{m.user.email}{m.title && ` · ${m.title}`}</p></div></div>
            <div className="flex items-center gap-2">
              {admin && m.user.id !== me ? (
                <select aria-label={`Role for ${m.user.name}`} className="field w-auto py-1.5 text-sm" value={m.role} onChange={(e) => run(() => api.patch(`/organizations/${org.id}/members/${m.id}`, { role: e.target.value }))}>{ROLES.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</select>
              ) : <span className="text-sm font-bold">{humanize(m.role)}</span>}
              {(admin || m.user.id === me) && <button className="text-xs font-bold text-error underline" onClick={() => { if (confirm(m.user.id === me ? 'Leave this organization?' : `Remove ${m.user.name}?`)) void run(() => api.del(`/organizations/${org.id}/members/${m.id}`)); }}>{m.user.id === me ? 'Leave' : 'Remove'}</button>}
            </div>
          </li>
        ))}</ul>
        <InlineError msg={err} />
      </Card>
      {admin && (
        <Card>
          <h2 className="mb-3 font-black">Add a member</h2>
          <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.post(`/organizations/${org.id}/members`, { email: f.email.trim(), role: f.role, ...(f.title ? { title: f.title } : {}) }))) setF({ email: '', role: 'EDITOR', title: '' }); }}>
            <Field label="Their Givora account email"><input className="field" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Select label="Role" value={f.role} onChange={(v) => setF({ ...f, role: v })} options={ROLES.map((r) => [r, `${humanize(r)} — ${ROLE_HELP[r]}`] as [string, string])} />
            <Field label="Job title (optional)"><input className="field" maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <button className="btn-dark">Add member</button>
          </form>
          <p className="mt-3 text-xs text-muted">They must already have a Givora account. Organizations always keep at least one owner.</p>
        </Card>
      )}
    </div>
  );
}
