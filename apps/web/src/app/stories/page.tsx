'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Home } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Empty, ErrorState, Loading, Pager, Tabs } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { Story, StoryMini, StoryRow } from '@/components/StoryCard';
import { CampaignCard } from '@/components/cards';
import { shortDate } from '@/lib/format';

type T = 'all' | 'campaigns' | 'projects' | 'innovations';

function Inner() {
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const type = (sp.get('type') as T) || 'all';
  const page = Number(sp.get('page') ?? 1);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp.toString()); n.set(k, v); if (k !== 'page') n.delete('page'); router.replace(`${path}?${n}`, { scroll: k === 'page' }); };
  const list = useApi<{ items: Story[]; total: number; page: number; pageSize: number }>(`/stories?type=${type}&page=${page}&pageSize=8`);
  const reports = useApi<{ items: Story[] }>('/stories?type=projects&pageSize=5');
  const camps = useApi<{ items: any[] }>('/campaigns?pageSize=3&sort=trending');
  const lead = page === 1 ? list.data?.items[0] : undefined;
  return (
    <>
      <section className="relative">
        <Photo slot="stories-hero" alt="" className="h-[380px] w-full md:h-[440px]" />
        {lead && (
          <div className="container relative -mt-56 md:absolute md:inset-x-0 md:top-1/2 md:mt-0 md:-translate-y-1/2">
            <div className="ml-auto max-w-xl rounded-lg bg-white p-7 shadow-card">
              <p className="flex gap-2 text-xs"><span className="rounded bg-brand px-2 py-0.5 font-semibold text-white">Latest story</span><span className="rounded bg-sand px-2 py-0.5 text-muted">{lead.kind}</span></p>
              <h1 className="mt-4 text-2xl font-semibold leading-snug md:text-3xl">{lead.title}</h1>
              <p className="mt-3 line-clamp-3 text-sm text-muted">{lead.excerpt}</p>
              <p className="mt-5 text-sm text-muted">From <Link href={lead.subject.href} className="font-semibold">{lead.subject.title}</Link> · {shortDate(lead.createdAt)}</p>
            </div>
          </div>
        )}
      </section>
      <div className="bg-cream py-10">
        <div className="container">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm"><Link href="/" aria-label="Home" className="text-ink"><Home className="h-4 w-4" /></Link><span className="text-muted">›</span>Stories</nav>
          <h2 className="sr-only">Stories</h2>
          <p className="mt-4 max-w-2xl text-sm text-body">Updates and impact reports written by the people running fundraisers, projects and innovations on the platform. Each one links back to where it was posted.</p>
          <div className="mt-6"><Tabs value={type} onChange={(v) => set('type', v)} items={[{ value: 'all', label: 'All' }, { value: 'campaigns', label: 'Fundraisers' }, { value: 'projects', label: 'Projects' }, { value: 'innovations', label: 'Innovations' }]} /></div>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
            <div>
              {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.items.length ? <Empty title="No stories yet" body="When organizers post updates on their pages, they appear here." /> : (
                <>
                  <div className="space-y-5">{list.data.items.map((s) => <StoryRow key={s.id} s={s} />)}</div>
                  <Pager page={list.data.page} pages={Math.ceil(list.data.total / list.data.pageSize)} onPage={(p) => set('page', String(p))} total={list.data.total} pageSize={list.data.pageSize} noun="stories" />
                </>
              )}
            </div>
            <aside className="space-y-10">
              <section><h3 className="mb-4 font-semibold">Project updates</h3><div className="space-y-4">{reports.data?.items.map((s) => <StoryMini key={s.id} s={s} />)}</div></section>
              <section><h3 className="mb-4 font-semibold">Featured fundraisers</h3><div className="space-y-4">{camps.data?.items.map((c) => <CampaignCard key={c.id} c={c} />)}</div></section>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Stories() { return <Suspense fallback={<Loading />}><Inner /></Suspense>; }
