'use client';

import Link from 'next/link';
import { Globe2, HandCoins, Hourglass, Trophy } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { CampaignCard, Grid, ProjectCard } from '@/components/cards';
import { Empty, Loading } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { SectionHead, SplitHero } from '@/components/marketing';
import { BRAND } from '@/lib/config';
import { compact, money } from '@/lib/format';

export default function Impact() {
  const stats = useApi<{ providerConfirmedCents: number; campaigns: number; donations: number; demoCampaigns: number }>('/campaigns/stats');
  const done = useApi<{ items: any[]; total: number }>('/projects?stage=COMPLETED&pageSize=4');
  const projects = useApi<{ total: number }>('/projects?pageSize=1');
  const orgs = useApi<{ total: number }>('/organizations?pageSize=1');
  const camps = useApi<{ items: any[] }>('/campaigns?pageSize=6&sort=trending');
  return (
    <>
      <SplitHero title="The power of people working together" body={`What happens on ${BRAND}, measured from the platform’s own records.`} slot="impact-hero" actions={<Link href="/stories" className="btn-primary px-4 py-2.5 text-sm hover:no-underline">Read the stories ›</Link>} />

      <section className="container py-16 text-center md:py-24">
        <h2 className="h-section">Impact report</h2>
        <p className="mx-auto mt-3 max-w-2xl text-body">Live figures, not estimates. Demo content is excluded from confirmed totals.</p>
        {stats.loading ? <Loading /> : stats.data && (
          <div className="mt-12 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-4">
            {[
              [HandCoins, money(stats.data.providerConfirmedCents), 'Donations confirmed by payment providers'],
              [Trophy, done.data ? compact(done.data.total) : '—', 'Projects completed'],
              [Hourglass, projects.data ? compact(projects.data.total) : '—', 'Projects published'],
              [Globe2, orgs.data ? compact(orgs.data.total) : '—', 'Organizations on the platform'],
            ].map(([I, v, l]: any) => (
              <div key={l} className="rounded-lg bg-brand p-6 text-white">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/20"><I className="h-5 w-5" /></span>
                <p className="mt-6 text-3xl font-semibold">{v}</p><p className="mt-1 text-sm text-white/85">{l}</p>
              </div>
            ))}
          </div>
        )}
        {stats.data && stats.data.demoCampaigns > 0 && <p className="mt-6 text-xs text-muted">{stats.data.demoCampaigns} live fundraisers are fictional demo campaigns.</p>}
        <Photo slot="impact-wide" alt="" className="mt-12 h-64 w-full rounded-lg md:h-96" />
      </section>

      <section className="bg-sand py-16 md:py-24">
        <div className="container">
          <SectionHead title="Projects that reached the finish line" body="Completed projects with their published updates and impact reports." />
          {done.loading ? <Loading /> : done.data?.items.length ? <Grid cols={4}>{done.data.items.map((p) => <ProjectCard key={p.id} p={p} />)}</Grid> : <Empty title="No completed projects yet" body="When projects finish and publish their impact reports, they appear here." action={<Link href="/projects" className="btn-ghost">See active projects</Link>} />}
        </div>
      </section>

      <section className="container grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div>
          <h2 className="h-section">Powered by members</h2>
          <p className="mt-3 text-body">Organizations and providers on paid plans help keep the platform running for everyone else.</p>
          <Link href="/membership" className="btn-primary mt-6 px-4 py-2.5 text-sm hover:no-underline">Become a member ›</Link>
        </div>
        <Photo slot="impact-members" alt="" className="aspect-[4/3] rounded-lg" />
      </section>

      <section className="bg-cream py-16 md:py-24">
        <div className="container">
          <SectionHead title="Your support matters" body="These fundraisers need help to reach their goals." />
          {camps.data?.items.length ? <Grid>{camps.data.items.map((c) => <CampaignCard key={c.id} c={c} />)}</Grid> : <Loading />}
          <div className="mt-10 text-center"><Link href="/fundraisers" className="rounded-md bg-dune/70 px-4 py-2 text-sm font-semibold text-ink hover:no-underline">All fundraisers ›</Link></div>
        </div>
      </section>
    </>
  );
}
