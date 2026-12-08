'use client';

import Link from 'next/link';
import { ClipboardList, Handshake, Search, UserCheck } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Grid, ProviderCard } from '@/components/cards';
import { Empty, Loading, PageHeader, SectionTitle, StatusBadge } from '@/components/ui';
import { decimal, humanize, timeAgo } from '@/lib/format';
import { useAuth } from '@/lib/auth';

export default function Partners() {
  const { user } = useAuth();
  const providers = useApi<{ items: any[] }>('/providers?pageSize=6');
  const open = useApi<{ items: any[] }>(user ? '/facilitation?pageSize=6' : null);
  return (
    <>
      <PageHeader tone="dark" eyebrow="Facilitation & partnerships" title="Find the right partner for your project"
        body="Tell us what you need. A Givora facilitator reviews your request, suggests suitable providers and introduces you. You choose who to work with."
        actions={<><Link href="/partners/request" className="btn-primary hover:no-underline">Request a partner</Link><Link href="/providers" className="btn border border-white/30 text-white hover:bg-white hover:text-ink hover:no-underline">Browse providers</Link></>} />
      <section className="container py-16">
        <div className="grid gap-5 md:grid-cols-4">
          {[[ClipboardList, 'Describe the need', 'Scope, budget range, timeline and location.'], [UserCheck, 'A facilitator reviews it', 'They clarify details and shortlist providers.'], [Search, 'Matches & introductions', 'You meet suggested providers in a shared conversation.'], [Handshake, 'Proposals & collaboration', 'Compare proposals, accept one, track deliverables and leave a review.']].map(([Icon, t, b]: any) => (
            <div key={t} className="rounded-2xl border border-line p-6"><Icon className="h-7 w-7 text-brand" /><h3 className="mt-4 font-black">{t}</h3><p className="mt-1 text-sm text-body">{b}</p></div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">An introduction is not an agreement. Any contract is between you and the provider; check credentials and references before you commit.</p>
      </section>
      {user && (
        <section className="bg-surface py-16"><div className="container">
          <SectionTitle eyebrow="For providers" title="Open requests looking for partners" body="Submit a proposal if your services fit." />
          {open.loading ? <Loading /> : open.data?.items.length ? <div className="grid gap-4 md:grid-cols-2">{open.data.items.map((r) => (
            <Link key={r.id} href={`/partners/requests/${r.id}`} className="rounded-2xl border border-line bg-white p-5 text-ink hover:no-underline hover:shadow-card">
              <div className="flex gap-2"><StatusBadge status={r.status} /><StatusBadge status="SUBMITTED" label={humanize(r.partnerType)} /></div>
              <p className="mt-2 font-black">{r.title}</p><p className="line-clamp-2 text-sm text-muted">{r.description}</p>
              <p className="mt-2 text-xs font-bold text-muted">{r.country}{r.budgetMax && ` · up to ${decimal(r.budgetMax, r.currency)}`} · {timeAgo(r.createdAt)}</p>
            </Link>
          ))}</div> : <Empty title="No open requests right now" />}
        </div></section>
      )}
      <section className="container py-16">
        <SectionTitle eyebrow="Service providers" title="Experts, suppliers and mentors" href="/providers" linkLabel="All providers" />
        {providers.loading ? <Loading /> : providers.data?.items.length ? <Grid>{providers.data.items.map((p) => <ProviderCard key={p.id} p={p} />)}</Grid> : <Empty title="No providers yet" />}
      </section>
    </>
  );
}
