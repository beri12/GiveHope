'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Home, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { qs } from '@/lib/api';
import { Empty, ErrorState, Loading, Pager } from '@/components/ui';
import { Grid } from '@/components/cards';
import { humanize } from '@/lib/format';

export type Filter = { key: string; label: string; options: (string | [string, string])[] };

type Props = {
  endpoint: string;
  filters?: Filter[];
  sorts?: [string, string][];
  pageSize?: number;
  cols?: 2 | 3 | 4;
  placeholder?: string;
  render: (item: any) => React.ReactNode;
  empty: React.ReactNode;
  extra?: Record<string, string>;
  /** Breadcrumb label and the noun used in "1 – 12 of 40 …". */
  crumb?: string;
  noun?: string;
};

function Inner({ endpoint, filters = [], sorts, pageSize = 12, cols = 3, placeholder = 'Search', render, empty, extra = {}, crumb, noun }: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const get = (k: string) => sp.get(k) ?? '';
  const [text, setText] = useState(get('q'));
  useEffect(() => setText(get('q')), [sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const params: Record<string, string> = { ...extra, pageSize: String(pageSize) };
  for (const k of ['q', 'sort', 'page', ...filters.map((f) => f.key)]) if (get(k)) params[k] = get(k);
  const { data, error, loading, reload } = useApi<{ items: any[]; total: number; page: number; pageSize: number }>(`${endpoint}${qs(params)}`);

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v); else n.delete(k);
    if (k !== 'page') n.delete('page');
    router.replace(`${path}?${n.toString()}`, { scroll: false });
  };
  const active = filters.filter((f) => get(f.key));

  const sel = 'h-12 rounded-md border border-line bg-white px-3.5 text-sm text-ink';
  return (
    <>
      {/* Search band (white), as in the reference directory pages */}
      <div className="bg-white pb-12">
        <form role="search" className="container flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}>
          <div className="relative">
            <label className="sr-only" htmlFor="dir-q">{placeholder}</label>
            <input id="dir-q" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-12 w-full rounded-md border border-line bg-white pl-4 pr-11 text-[15px] placeholder:text-neutral-400" />
            <Search className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:flex">
            {filters.map((f) => (
              <select key={f.key} aria-label={f.label} value={get(f.key)} onChange={(e) => set(f.key, e.target.value)} className={`${sel} lg:flex-1`}>
                <option value="">{f.label}</option>
                {f.options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, humanize(o)]; return <option key={v} value={v}>{l}</option>; })}
              </select>
            ))}
            <button className="btn-primary h-12 lg:w-48">Search</button>
          </div>
        </form>
      </div>

      {/* Results (warm background) */}
      <div className="bg-cream py-10">
        <div className="container">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink">
              <Link href="/" aria-label="Home" className="text-ink hover:text-brand"><Home className="h-4 w-4" /></Link><span className="text-muted">›</span><span>{crumb ?? 'Results'}</span>
            </nav>
            {sorts && (
              <label className="flex items-center gap-2 text-sm text-muted">Sort by
                <select aria-label="Sort" value={get('sort')} onChange={(e) => set('sort', e.target.value)} className="bg-transparent text-sm font-semibold text-ink">
                  {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            )}
          </div>

          {(active.length > 0 || get('q')) && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              {get('q') && <Chip label={`“${get('q')}”`} onClear={() => set('q', '')} />}
              {active.map((f) => <Chip key={f.key} label={`${f.label}: ${humanize(get(f.key))}`} onClear={() => set(f.key, '')} />)}
              <button type="button" className="font-semibold text-muted underline" onClick={() => router.replace(path)}>Clear all</button>
            </div>
          )}

          <div className="mt-6">
            {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data?.items.length ? empty : (
              <>
                <Grid cols={cols}>{data.items.map((i) => <div key={i.id} className="flex [&>*]:flex-1">{render(i)}</div>)}</Grid>
                <Pager page={data.page} pages={Math.ceil(data.total / data.pageSize)} onPage={(p) => set('page', String(p))} total={data.total} pageSize={data.pageSize} noun={noun} />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  return <span className="inline-flex items-center gap-1 rounded-md bg-brand-light px-3 py-1 font-semibold text-brand-ink">{label}<button aria-label={`Remove ${label}`} onClick={onClear}><X className="h-3.5 w-3.5" /></button></span>;
}

export function Directory(p: Props) {
  return <Suspense fallback={<Loading />}><Inner {...p} /></Suspense>;
}
