'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { daysUntil, humanize, money, shortDate, timeAgo } from '@/lib/format';
import { Card, Loading, PageHeader, Progress, Stat, StatusBadge } from '@/components/ui';
import { START } from '@/components/layout/Header';

const ROLE_LABEL: Record<string, string> = {
  INDIVIDUAL: 'Supporter', FOUNDER: 'Founder', NGO: 'NGO', BUSINESS: 'Business', MENTOR: 'Mentor', SERVICE_PROVIDER: 'Service provider', INVESTOR: 'Investor',
};

export default function DashboardHome() {
  const { user, ready, can } = useRequireAuth();
  const on = (p: string) => (user ? p : null);
  const campaigns = useApi<any[]>(on('/campaigns/mine'));
  const ideas = useApi<any[]>(on('/innovations/mine'));
  const projects = useApi<any[]>(on('/projects/mine'));
  const apps = useApi<any[]>(on('/applications'));
  const partnerships = useApi<any[]>(on('/partnerships/mine'));
  const collabs = useApi<any[]>(on('/collaborations/mine'));
  const notes = useApi<any[]>(on('/notifications?unread=true'));
  if (!ready || !user) return <Loading />;

  const r = new Set(user.roles);
  const types = user.roles.filter((x) => ROLE_LABEL[x]);
  const todo: { label: string; href: string }[] = [];
  campaigns.data?.filter((c) => c.status === 'REJECTED').forEach((c) => todo.push({ label: `Fundraiser “${c.title}” needs changes`, href: `/dashboard/fundraising/${c.id}` }));
  campaigns.data?.filter((c) => c.status === 'DRAFT').forEach((c) => todo.push({ label: `Finish and submit “${c.title}”`, href: `/dashboard/fundraising/${c.id}` }));
  ideas.data?.filter((i) => i._count?.supportRequests > 0).forEach((i) => todo.push({ label: `${i._count.supportRequests} new support offer(s) on “${i.title}”`, href: `/dashboard/innovations/${i.id}` }));
  ideas.data?.filter((i) => ['DRAFT', 'REJECTED'].includes(i.status)).forEach((i) => todo.push({ label: i.status === 'DRAFT' ? `Finish idea “${i.title}”` : `Idea “${i.title}” needs changes`, href: `/dashboard/innovations/${i.id}` }));
  projects.data?.filter((p) => p.pendingInterests > 0).forEach((p) => todo.push({ label: `${p.pendingInterests} interest request(s) on “${p.title}”`, href: `/dashboard/projects/${p.id}` }));
  partnerships.data?.filter((p) => p.direction === 'incoming' && p.status === 'REQUESTED').forEach((p) => todo.push({ label: `Partnership request: ${p.title}`, href: '/dashboard/partnerships' }));
  apps.data?.filter((a) => ['PREPARING', 'INTERESTED'].includes(a.status) && a.deadline && (daysUntil(a.deadline) ?? 99) <= 14 && (daysUntil(a.deadline) ?? -1) >= 0)
    .forEach((a) => todo.push({ label: `Deadline in ${daysUntil(a.deadline)} days: ${a.opportunity.title}`, href: '/dashboard/opportunities' }));
  collabs.data?.filter((c) => c.status === 'ACTIVE').forEach((c) => todo.push({ label: `Active collaboration: ${c.title}`, href: `/collaborations/${c.id}` }));

  return (
    <>
      <PageHeader
        tone="soft"
        eyebrow={types.length ? types.map((t) => ROLE_LABEL[t]).join(' · ') : 'Member'}
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        body="Everything you are building, funding and supporting on Givora."
        actions={<Link href="/start" className="btn-primary hover:no-underline">Start Something</Link>}
      />
      <div className="container space-y-8 py-8">
        {can('admin.access') && (
          <Card className="flex flex-wrap items-center justify-between gap-3 bg-ink text-white">
            <p className="font-bold">You have staff access ({user.roles.filter((x) => !ROLE_LABEL[x]).map(humanize).join(', ')}).</p>
            <Link href="/admin" className="btn bg-white text-ink hover:no-underline">Open admin console</Link>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Raised across your fundraisers" value={money(user.stats?.raisedCents ?? 0)} hint="Campaign totals (may include demo or imported data). See each fundraiser’s Finance tab for the ledger." />
          <Stat label="Active fundraisers" value={user.stats?.activeCampaigns ?? 0} />
          <Stat label="Ideas & projects" value={(ideas.data?.length ?? 0) + (projects.data?.length ?? 0)} />
          <Stat label="Unread notifications" value={notes.data?.length ?? 0} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <h2 className="mb-3 text-lg font-black">Needs your attention</h2>
            {todo.length === 0 ? <p className="text-sm text-muted">Nothing waiting on you right now.</p> : (
              <ul className="divide-y divide-line">{todo.slice(0, 10).map((t, i) => <li key={i}><Link href={t.href} className="block py-2.5 text-sm font-bold text-ink">{t.label} →</Link></li>)}</ul>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 text-lg font-black">Recent notifications</h2>
            {!notes.data?.length ? <p className="text-sm text-muted">You are all caught up.</p> : (
              <ul className="space-y-2">{notes.data.slice(0, 5).map((n) => <li key={n.id} className="text-sm"><Link href={n.link?.startsWith('/') ? n.link : '/notifications'} className="font-bold text-ink">{n.title}</Link><span className="block text-xs text-muted">{timeAgo(n.createdAt)}</span></li>)}</ul>
            )}
            <Link href="/notifications" className="mt-3 inline-block text-sm font-extrabold">All notifications</Link>
          </Card>
        </div>

        {(campaigns.data?.length ?? 0) > 0 && (
          <Section title="Your fundraisers" href="/dashboard/fundraising">
            {campaigns.data!.slice(0, 3).map((c) => (
              <Link key={c.id} href={`/dashboard/fundraising/${c.id}`} className="block rounded-2xl border border-line p-4 text-ink hover:border-ink hover:no-underline">
                <div className="flex items-start justify-between gap-2"><p className="font-extrabold">{c.title}</p><StatusBadge status={c.status} /></div>
                <p className="mt-2 text-sm"><b>{money(c.raisedCents, c.currency)}</b> <span className="text-muted">of {money(c.goalCents, c.currency)}</span></p>
                <Progress pct={c.pct} className="mt-2" />
              </Link>
            ))}
          </Section>
        )}

        {(ideas.data?.length ?? 0) + (projects.data?.length ?? 0) > 0 && (
          <Section title="Ideas and projects" href="/dashboard/projects">
            {[...(ideas.data ?? []).map((i) => ({ ...i, kind: 'Idea', href: `/dashboard/innovations/${i.id}` })), ...(projects.data ?? []).map((p) => ({ ...p, kind: 'Project', href: `/dashboard/projects/${p.id}` }))].slice(0, 6).map((x) => (
              <Link key={x.href} href={x.href} className="block rounded-2xl border border-line p-4 text-ink hover:border-ink hover:no-underline">
                <p className="text-xs font-extrabold uppercase tracking-wide text-muted">{x.kind} · {humanize(x.stage)}</p>
                <div className="mt-1 flex items-start justify-between gap-2"><p className="font-extrabold">{x.title}</p><StatusBadge status={x.status} /></div>
              </Link>
            ))}
          </Section>
        )}

        {(apps.data?.length ?? 0) > 0 && (
          <Section title="Applications you are tracking" href="/dashboard/opportunities">
            {apps.data!.slice(0, 3).map((a) => (
              <Link key={a.id} href="/dashboard/opportunities" className="block rounded-2xl border border-line p-4 text-ink hover:border-ink hover:no-underline">
                <p className="font-extrabold">{a.opportunity.title}</p>
                <p className="mt-1 flex items-center gap-2 text-sm"><StatusBadge status={a.status} />{a.deadline && <span className="text-muted">Deadline {shortDate(a.deadline)}</span>}</p>
              </Link>
            ))}
          </Section>
        )}

        <div>
          <h2 className="mb-3 text-lg font-black">Start something</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {START.map((s) => (
              <Link key={s.href} href={s.href} className="rounded-2xl border border-line p-4 text-ink hover:border-brand hover:no-underline">
                <s.icon className="h-5 w-5 text-brand" />
                <p className="mt-2 font-extrabold">{s.label}</p>
                <p className="text-sm text-muted">{s.body}</p>
              </Link>
            ))}
          </div>
          {(r.has('BUSINESS') || r.has('INVESTOR') || r.has('MENTOR')) && <p className="mt-4 text-sm text-muted">Looking to support others? Browse <Link href="/innovations" className="font-bold">ideas</Link>, <Link href="/projects" className="font-bold">projects seeking funding</Link> and <Link href="/partners" className="font-bold">open partner requests</Link>.</p>}
          {r.has('SERVICE_PROVIDER') && !user.providerProfile && <p className="mt-2 text-sm">You chose “Service provider” — <Link href="/dashboard/provider" className="font-extrabold text-brand">create your provider profile</Link> to appear in the directory.</p>}
        </div>
      </div>
    </>
  );
}

function Section({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="text-lg font-black">{title}</h2><Link href={href} className="text-sm font-extrabold">View all</Link></div>
      <div className="grid gap-4 md:grid-cols-3">{children}</div>
    </section>
  );
}
