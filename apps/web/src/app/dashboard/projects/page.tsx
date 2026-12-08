'use client';

import Link from 'next/link';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { decimal, humanize } from '@/lib/format';
import { Card, Empty, ErrorState, Loading, PageHeader, Progress, StatusBadge } from '@/components/ui';

export default function MyProjects() {
  const { user, ready } = useRequireAuth();
  const list = useApi<any[]>(user ? '/projects/mine' : null);
  const interests = useApi<any[]>(user ? '/projects/interests/mine' : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Projects" body="Plan budgets and milestones, record funding, and report progress." actions={<Link href="/projects/new" className="btn-primary hover:no-underline">Create a project</Link>} />
      <div className="container space-y-8 py-8">
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.length ? (
          <Empty title="No projects yet" body="Turn an idea or programme into a structured project with a budget, milestones and funding tracking." action={<Link href="/projects/new" className="btn-primary hover:no-underline">Create a project</Link>} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.data.map((p) => {
              const f = p.funding ?? {};
              return (
                <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="block rounded-2xl border border-line p-5 text-ink hover:border-ink hover:no-underline">
                  <div className="flex items-start justify-between gap-2"><p className="font-extrabold">{p.title}</p><StatusBadge status={p.status} /></div>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">{humanize(p.stage)} · {p.country}</p>
                  {p.totalBudget && <><p className="mt-3 text-sm"><b>{decimal(f.received ?? '0', p.currency)}</b> <span className="text-muted">received of {decimal(p.totalBudget, p.currency)}</span></p><Progress pct={f.pct ?? 0} className="mt-1" /></>}
                  <p className="mt-2 text-xs text-muted">Milestones {p.milestoneProgress?.done ?? 0}/{p.milestoneProgress?.total ?? 0}{p.pendingInterests > 0 && <b className="ml-2 text-brand">{p.pendingInterests} pending interest</b>}</p>
                </Link>
              );
            })}
          </div>
        )}
        {(interests.data?.length ?? 0) > 0 && (
          <Card>
            <h2 className="mb-3 font-black">Projects you offered to support</h2>
            <ul className="divide-y divide-line">{interests.data!.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span><b>{humanize(i.type)}</b> · <Link href={`/projects/${i.project.slug}`} className="font-bold">{i.project.title}</Link></span>
                <span className="flex items-center gap-2"><StatusBadge status={i.status} />{i.status === 'PENDING' && <button className="text-xs font-bold text-muted underline" onClick={async () => { try { await api.patch(`/projects/interests/${i.id}`, { status: 'WITHDRAWN' }); await interests.reload(); } catch (x) { alert(errorMessage(x)); } }}>Withdraw</button>}</span>
              </li>
            ))}</ul>
          </Card>
        )}
      </div>
    </>
  );
}
