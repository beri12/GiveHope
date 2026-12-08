'use client';

import { useState } from 'react';
import { api, errorMessage, qs } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { humanize, shortDate } from '@/lib/format';
import { Card, InlineError, Loading, Pager, StatusBadge } from '@/components/ui';

export function Users() {
  const { can, user: me } = useAuth();
  const [q, setQ] = useState('');
  const [f, setF] = useState({ q: '', role: '', status: '', page: 1 });
  const list = useApi<any>(`/admin/users${qs({ ...f, pageSize: 20 })}`);
  const roles = useApi<{ selfAssignable: string[]; administrative: string[] }>('/admin/roles');
  const [edit, setEdit] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const all = roles.data ? [...roles.data.selfAssignable, ...roles.data.administrative] : [];
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setF({ ...f, q: q.trim(), page: 1 }); }}>
        <input className="field max-w-xs py-2 text-sm" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field w-auto py-2 text-sm" aria-label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value, page: 1 })}><option value="">Any role</option>{all.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</select>
        <select className="field w-auto py-2 text-sm" aria-label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })}><option value="">Any status</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select>
        <button className="btn-ghost py-2 text-sm">Search</button>
      </form>
      <InlineError msg={err} />
      {list.loading ? <Loading /> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Member</th><th className="p-3">Roles</th><th className="p-3">Status</th><th className="p-3">Joined</th><th className="p-3" /></tr></thead>
            <tbody className="divide-y divide-line">{list.data?.items.map((u: any) => (
              <tr key={u.id} className="align-top">
                <td className="p-3"><b>{u.name}</b><span className="block text-xs text-muted">{u.email}</span></td>
                <td className="p-3">{edit === u.id ? <RoleEditor u={u} all={all} done={async () => { setEdit(null); await list.reload(); }} onError={setErr} /> : <span className="flex flex-wrap gap-1">{u.roles.map((r: string) => <span key={r} className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold">{humanize(r)}</span>)}</span>}</td>
                <td className="p-3"><StatusBadge status={u.status} /></td>
                <td className="p-3">{shortDate(u.createdAt)}</td>
                <td className="space-x-2 whitespace-nowrap p-3 text-right text-xs font-bold">
                  {can('roles.manage') && edit !== u.id && <button className="underline" onClick={() => setEdit(u.id)}>Roles</button>}
                  {can('users.manage') && u.id !== me?.id && <button className="underline" onClick={async () => {
                    const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                    const reason = prompt(`${next === 'SUSPENDED' ? 'Suspend' : 'Reactivate'} ${u.name}. Reason (recorded in the audit log):`);
                    if (!reason || reason.trim().length < 3) return;
                    try { await api.patch(`/admin/users/${u.id}/status`, { status: next, reason: reason.trim() }); await list.reload(); } catch (x) { setErr(errorMessage(x)); }
                  }}>{u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}</button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {list.data && <Pager page={f.page} pages={Math.ceil(list.data.total / 20)} onPage={(p) => setF({ ...f, page: p })} />}
      {can('users.manage') && <Broadcast all={all} />}
    </div>
  );
}

function RoleEditor({ u, all, done, onError }: { u: any; all: string[]; done: () => Promise<void>; onError: (m: string | null) => void }) {
  const [sel, setSel] = useState<string[]>(u.roles);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1">{all.map((r) => <label key={r} className="flex items-center gap-1 text-xs"><input type="checkbox" disabled={r === 'INDIVIDUAL'} checked={sel.includes(r)} onChange={(e) => setSel(e.target.checked ? [...sel, r] : sel.filter((x) => x !== r))} />{humanize(r)}</label>)}</div>
      <div className="flex gap-2"><button className="btn-dark py-1 text-xs" onClick={async () => { onError(null); try { await api.put(`/admin/users/${u.id}/roles`, { roles: sel }); await done(); } catch (x) { onError(errorMessage(x)); } }}>Save roles</button><button className="text-xs underline" onClick={() => done()}>Cancel</button></div>
    </div>
  );
}

function Broadcast({ all }: { all: string[] }) {
  const [f, setF] = useState({ role: '', title: '', body: '', link: '' });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card>
      <h3 className="mb-2 font-black">Send an in-app announcement</h3>
      <form className="space-y-2" onSubmit={async (e) => {
        e.preventDefault(); setErr(null); setMsg(null);
        if (!f.role) { setErr('Choose who receives it.'); return; }
        if (!confirm(`Send this notification to every member with the ${humanize(f.role)} role?`)) return;
        try { const r = await api.post<{ sent: number }>('/admin/broadcast', { role: f.role, title: f.title, body: f.body, ...(f.link ? { link: f.link } : {}) }); setMsg(`Sent to ${r.sent} member(s).`); setF({ role: '', title: '', body: '', link: '' }); } catch (x) { setErr(errorMessage(x)); }
      }}>
        <select className="field py-2 text-sm" aria-label="Recipients" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="">Recipients by role…</option>{all.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}</select>
        <input className="field py-2 text-sm" placeholder="Title" required minLength={3} maxLength={140} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className="field text-sm" rows={2} placeholder="Message" required minLength={3} maxLength={2000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <input className="field py-2 text-sm" placeholder="Link inside Givora (optional), e.g. /help" maxLength={200} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
        <InlineError msg={err} />{msg && <p role="status" className="text-sm font-bold text-success">{msg}</p>}
        <button className="btn-dark py-2 text-sm">Send</button>
      </form>
    </Card>
  );
}
