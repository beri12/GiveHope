'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Search } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { CATEGORIES, REGIONS, categoryLabel } from '@/lib/categories';
import type { Campaign, CategoryKey, SortKey } from '@/lib/types';
import { CampaignCard, CampaignRow } from '@/components/campaign/CampaignCard';
import { Reveal } from '@/components/motion/Reveal';

const TABS: { key: SortKey; label: string }[] = [
  { key: 'trending', label: 'Trending' },
  { key: 'recent', label: 'Recently created' },
  { key: 'funded', label: 'Most funded' },
  { key: 'close', label: 'Close to goal' },
];
const PAGE_SIZE = 12;

export function ExploreClient() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();

  const [q, setQ] = useState(sp.get('q') ?? '');
  const category = (sp.get('category') ?? '') as CategoryKey | '';
  const region = sp.get('region') ?? 'Anywhere';
  const sort = (sp.get('sort') ?? 'trending') as SortKey;
  const page = Number(sp.get('page') ?? 1);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [data, setData] = useState<{ items: Campaign[]; total: number } | null>(null);

  const setParam = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v === undefined || v === '' || v === 'Anywhere' ? next.delete(k) : next.set(k, String(v))));
    if (!('page' in patch)) next.delete('page');
    router.replace(`${path}?${next.toString()}`, { scroll: false });
  };

  // Debounce the free-text query into the URL
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get('q') ?? '') !== q) setParam({ q }); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const key = sp.toString();
  useEffect(() => {
    let live = true;
    api.campaigns({ q: sp.get('q') ?? '', category, region, sort, page, pageSize: PAGE_SIZE })
      .then((r) => live && setData(r))
      .catch(() => live && setData({ items: [], total: 0 }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const hasFilters = !!(category || region !== 'Anywhere' || sp.get('q'));
  const label = useMemo(() => {
    if (!data) return 'Loading…';
    return `${data.total} fundraiser${data.total === 1 ? '' : 's'}${category ? ` in ${categoryLabel(category)}` : ''}${region !== 'Anywhere' ? ` · ${region}` : ''}`;
  }, [data, category, region]);

  return (
    <>
      <section className="border-b border-line pb-7 pt-10">
        <div className="container flex flex-col gap-[18px]">
          <h1 className="text-[clamp(32px,4.5vw,48px)] font-black tracking-tight">Explore fundraisers</h1>
          <div className="flex flex-wrap gap-2.5">
            <label className="flex flex-[3_1_320px] items-center gap-2 rounded-xl border border-line bg-white px-3.5">
              <Search className="h-[18px] w-[18px] shrink-0 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, description, location or organizer"
                className="min-w-0 flex-1 py-3 text-[15px] focus-visible:ring-0" />
            </label>
            <select value={region} onChange={(e) => setParam({ region: e.target.value })} aria-label="Region"
              className="flex-[1_1_160px] rounded-xl border border-line bg-white p-3 text-[15px]">
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <select value={category} onChange={(e) => setParam({ category: e.target.value })} aria-label="Category"
              className="flex-[1_1_160px] rounded-xl border border-line bg-white p-3 text-[15px]">
              <option value="">All causes</option>
              {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TABS.map((t) => (
                <button key={t.key} onClick={() => setParam({ sort: t.key === 'trending' ? undefined : t.key })}
                  className={clsx('chip', sort === t.key ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink')}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1 rounded-[10px] bg-neutral-100 p-1">
              {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
                <button key={v} aria-label={`${v} view`} aria-pressed={view === v} onClick={() => setView(v)}
                  className={clsx('grid h-8 w-9 place-items-center rounded-md', view === v && 'bg-white shadow-sm')}>
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-cream pb-20 pt-7">
        <div className="container flex flex-col gap-5">
          <div className="flex flex-wrap justify-between gap-3 text-sm font-bold text-muted">
            <span>{label}</span>
            {hasFilters && <button onClick={() => { setQ(''); router.replace(path); }} className="font-bold text-brand">Clear filters</button>}
          </div>

          {data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-12 text-center">
              <div className="text-xl font-black">No fundraisers match those filters</div>
              <button onClick={() => { setQ(''); router.replace(path); }} className="btn-primary py-2.5">Clear filters</button>
            </div>
          )}

          <Reveal deps={[key, view, data]} immediate y={16} stagger={0.04}>
            {view === 'grid' ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-5">
                {data?.items.map((c) => <CampaignCard key={c.id} c={c} showOrganizer />)}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {data?.items.map((c) => <CampaignRow key={c.id} c={c} />)}
              </div>
            )}
          </Reveal>

          {pages > 1 && (
            <nav className="flex justify-center gap-2 pt-4" aria-label="Pagination">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <button key={p} onClick={() => setParam({ page: p })}
                  className={clsx('h-9 w-9 rounded-full text-sm font-extrabold', p === page ? 'bg-brand text-white' : 'bg-white text-ink')}>
                  {p}
                </button>
              ))}
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
