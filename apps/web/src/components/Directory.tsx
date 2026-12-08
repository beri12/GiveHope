'use client';

import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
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
};

function Inner({ endpoint, filters = [], sorts, pageSize = 12, cols = 3, placeholder = 'Search', render, empty, extra = {} }: Props) {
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

  return (
    <div className="container py-10">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 lg:flex-row lg:items-center">
        <form role="search" className="flex flex-1 items-center gap-2" onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}>
          <Search className="ml-2 h-5 w-5 text-muted" />
          <label className="sr-only" htmlFor="dir-q">{placeholder}</label>
          <input id="dir-q" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent py-2 font-semibold" />
          <button className="btn-dark px-4 py-2 text-sm">Search</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <select key={f.key} aria-label={f.label} value={get(f.key)} onChange={(e) => set(f.key, e.target.value)} className="rounded-full border border-line bg-white px-3 py-2 text-sm font-bold">
              <option value="">{f.label}</option>
              {f.options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, humanize(o)]; return <option key={v} value={v}>{l}</option>; })}
            </select>
          ))}
          {sorts && (
            <select aria-label="Sort" value={get('sort')} onChange={(e) => set('sort', e.target.value)} className="rounded-full border border-line bg-white px-3 py-2 text-sm font-bold">
              {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          )}
        </div>
      </div>

      {(active.length > 0 || get('q')) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {get('q') && <Chip label={`“${get('q')}”`} onClear={() => set('q', '')} />}
          {active.map((f) => <Chip key={f.key} label={`${f.label}: ${humanize(get(f.key))}`} onClear={() => set(f.key, '')} />)}
          <button className="font-bold text-muted underline" onClick={() => router.replace(path)}>Clear all</button>
        </div>
      )}

      <div className="mt-8">
        {loading ? <Loading /> : error ? <ErrorState error={error} onRetry={reload} /> : !data?.items.length ? empty : (
          <>
            <p className="mb-4 text-sm font-bold text-muted">{data.total} result{data.total === 1 ? '' : 's'}</p>
            <Grid cols={cols}>{data.items.map((i) => <div key={i.id} className="flex [&>*]:flex-1">{render(i)}</div>)}</Grid>
            <Pager page={data.page} pages={Math.ceil(data.total / data.pageSize)} onPage={(p) => set('page', String(p))} />
          </>
        )}
      </div>
    </div>
  );
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-3 py-1 font-bold text-brand-ink">{label}<button aria-label={`Remove ${label}`} onClick={onClear}><X className="h-3.5 w-3.5" /></button></span>;
}

export function Directory(p: Props) {
  return <Suspense fallback={<Loading />}><Inner {...p} /></Suspense>;
}
