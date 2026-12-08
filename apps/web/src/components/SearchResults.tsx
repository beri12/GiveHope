'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { qs } from '@/lib/api';
import { CampaignCard, Grid, InnovationCard, OpportunityCard, OrgCard, ProjectCard, ProviderCard } from '@/components/cards';
import { Empty, ErrorState, Loading, PageHeader, Tabs } from '@/components/ui';

const TYPES = [
  ['all', 'Everything'], ['campaigns', 'Fundraisers'], ['innovations', 'Innovations'], ['projects', 'Projects'],
  ['opportunities', 'Opportunities'], ['providers', 'Providers'], ['organizations', 'Organizations'],
] as const;
type T = (typeof TYPES)[number][0];

export function SearchResults({ title = 'Search', eyebrow }: { title?: string; eyebrow?: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const q = sp.get('q') ?? '';
  const type = (sp.get('type') ?? 'all') as T;
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const r = useApi<any>(`/search${qs({ q, type })}`);
  const go = (nq: string, nt: T) => router.replace(`?${new URLSearchParams({ ...(nq ? { q: nq } : {}), ...(nt !== 'all' ? { type: nt } : {}) })}`, { scroll: false });

  const sections: [string, T, any[] | undefined, (x: any) => React.ReactNode][] = [
    ['Fundraisers', 'campaigns', r.data?.campaigns, (c) => <CampaignCard c={c} />],
    ['Innovations', 'innovations', r.data?.innovations, (i) => <InnovationCard i={i} />],
    ['Projects', 'projects', r.data?.projects, (p) => <ProjectCard p={p} />],
    ['Opportunities', 'opportunities', r.data?.opportunities, (o) => <OpportunityCard o={o} />],
    ['Service providers', 'providers', r.data?.providers, (p) => <ProviderCard p={p} />],
    ['Organizations', 'organizations', r.data?.organizations, (o) => <OrgCard o={o} />],
  ];
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} body="Search across fundraisers, ideas, projects, opportunities, providers and organizations." />
      <div className="container py-8">
        <form role="search" onSubmit={(e) => { e.preventDefault(); go(text.trim(), type); }} className="flex items-center gap-2 rounded-full border border-line p-2">
          <Search className="ml-2 h-5 w-5 text-muted" /><label htmlFor="sq" className="sr-only">Search</label>
          <input id="sq" value={text} onChange={(e) => setText(e.target.value)} placeholder="Try “water”, “mentor”, “grant”…" className="min-w-0 flex-1 bg-transparent py-2 font-semibold" />
          <button className="btn-primary px-5 py-2.5">Search</button>
        </form>
        <div className="mt-6"><Tabs value={type} onChange={(t) => go(q, t)} items={TYPES.map(([v, l]) => ({ value: v, label: l }))} /></div>
        <div className="mt-8 space-y-12">
          {r.loading ? <Loading /> : r.error ? <ErrorState error={r.error} onRetry={r.reload} /> : r.data?.total === 0 ? <Empty title="Nothing found" body="Try a broader word or another category." /> :
            sections.filter(([, , items]) => items?.length).map(([label, t, items, render]) => (
              <section key={t}>
                <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black">{label}</h2>{type === 'all' && <button onClick={() => go(q, t)} className="text-sm font-black text-brand">See all {label.toLowerCase()} →</button>}</div>
                <Grid cols={t === 'organizations' ? 4 : 3}>{items!.map((x) => <div key={x.id} className="flex [&>*]:flex-1">{render(x)}</div>)}</Grid>
              </section>
            ))}
        </div>
        {type === 'all' && <p className="mt-10 text-sm text-muted">Looking for something specific? Browse <Link href="/fundraisers" className="font-bold">fundraisers</Link>, <Link href="/innovations" className="font-bold">innovations</Link>, <Link href="/projects" className="font-bold">projects</Link> or <Link href="/opportunities" className="font-bold">opportunities</Link> with full filters.</p>}
      </div>
    </>
  );
}

