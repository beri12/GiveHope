'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { ArrowRight, FolderKanban, Handshake, HeartHandshake, Lightbulb, MapPin, Search, Telescope, UserRound } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Photo } from '@/components/ui/Photo';
import { Cover } from '@/components/campaign/Cover';
import { DemoBadge, Progress, VerificationBadge } from '@/components/ui';
import { categoryLabel } from '@/lib/categories';
import { compact, daysLeftLabel, money } from '@/lib/format';
import { BRAND } from '@/lib/config';

export const HERO_VARIANTS = ['centered', 'split', 'search'] as const;
export type HeroVariant = (typeof HERO_VARIANTS)[number];
const DEFAULT = (process.env.NEXT_PUBLIC_HERO_VARIANT as HeroVariant) || 'centered';

const TITLE = 'Big Ideas Need People Who Believe in Them.';
const BODY = 'Discover opportunities, fund meaningful causes, develop innovative projects, and connect with the people who can turn ideas into impact.';

function Ctas({ center = false, onWhite = false }: { center?: boolean; onWhite?: boolean }) {
  return (
    <div className={clsx('mt-8 flex flex-wrap gap-3', center && 'justify-center')}>
      <Link href="/start" className="btn-primary hover:no-underline">Start Something</Link>
      <Link href="/opportunities" className={`${onWhite ? 'btn-ghost' : 'btn-white'} hover:no-underline`}>Explore Opportunities</Link>
    </div>
  );
}

export function useHeroVariant(): HeroVariant {
  const sp = useSearchParams();
  const v = sp.get('hero') as HeroVariant | null;
  return v && HERO_VARIANTS.includes(v) ? v : HERO_VARIANTS.includes(DEFAULT) ? DEFAULT : 'centered';
}

/** Lets you compare the hero options. Shown outside production builds, or when the URL has ?hero=. */
export function HeroSwitcher({ current }: { current: HeroVariant }) {
  const sp = useSearchParams();
  if (process.env.NODE_ENV === 'production' && !sp.get('hero')) return null;
  return (
    <div className="container flex flex-wrap items-center justify-center gap-2 pt-4 text-xs">
      <span className="font-semibold text-muted">Hero option:</span>
      {HERO_VARIANTS.map((v, i) => (
        <Link key={v} href={`/?hero=${v}`} scroll={false} className={clsx('rounded-md px-2.5 py-1 font-semibold hover:no-underline', v === current ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-line')}>{String.fromCharCode(65 + i)} · {v}</Link>
      ))}
    </div>
  );
}

export function Hero({ variant }: { variant: HeroVariant }) {
  if (variant === 'split') return <SplitHero />;
  if (variant === 'search') return <SearchHero />;
  return <CenteredHero />;
}

/** A — centred headline, wide photo, and a live featured fundraiser card with a thumbnail strip (reference homepage). */
function CenteredHero() {
  const { data } = useApi<{ items: any[] }>('/campaigns?pageSize=8&sort=trending');
  const [pick, setPick] = useState(0);
  const items = data?.items ?? [];
  const c = items[pick];
  return (
    <section className="bg-sand">
      <div className="container pt-14 text-center md:pt-20">
        <h1 className="mx-auto max-w-4xl text-[clamp(36px,5.4vw,64px)] font-semibold leading-[1.05] tracking-tight">{TITLE}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-body">{BODY}</p>
        <Ctas center />
      </div>
      <div className="container relative mt-12">
        <Photo slot="home-hero" badge="top" alt="" className="mx-auto h-[260px] max-w-5xl rounded-t-[999px] md:h-[380px]" />
      </div>
      <div className="bg-white pb-6">
        <div className="container">
          {c && (
            <div className="relative z-10 mx-auto -mt-16 grid max-w-5xl overflow-hidden rounded-lg bg-white shadow-card md:-mt-24 md:grid-cols-2">
              <div className="relative h-56 md:h-auto"><Cover src={c.coverUrl} alt={c.title} label={categoryLabel(c.category)} /><div className="absolute left-3 top-3"><DemoBadge show={c.isDemo} /></div></div>
              <div className="p-6 md:p-8">
                <p className="flex items-center gap-2 text-xs text-muted"><span>Featured fundraiser</span><VerificationBadge status={c.verificationStatus} compact /></p>
                <Link href={`/campaigns/${c.slug}`} className="mt-2 block text-xl font-semibold leading-snug text-ink hover:text-brand hover:no-underline">{c.title}</Link>
                <p className="mt-2 line-clamp-3 text-sm text-muted">{c.summary}</p>
                {c.location && <p className="mt-3 flex items-center gap-1 text-xs text-muted"><MapPin className="h-3.5 w-3.5" />{c.location}</p>}
                <Progress className="mt-5" pct={c.pct ?? 0} />
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-brand px-2 py-1 font-semibold text-white">{money(c.raisedCents, c.currency)} raised</span>
                  <span className="rounded-md bg-sand px-2 py-1 font-semibold">{compact(c.supporterCount ?? 0)} donors</span>
                  {c.daysLeft != null && <span className="rounded-md bg-sand px-2 py-1 font-semibold">{daysLeftLabel(c.daysLeft)}</span>}
                </div>
              </div>
            </div>
          )}
          {items.length > 1 && (
            <div className="mx-auto mt-5 flex max-w-5xl gap-3 overflow-x-auto pb-2" role="tablist" aria-label="Featured fundraisers">
              {items.map((x, i) => (
                <button key={x.id} role="tab" aria-selected={i === pick} aria-label={x.title} onClick={() => setPick(i)}
                  className={clsx('h-14 w-24 shrink-0 overflow-hidden rounded-md ring-2 transition', i === pick ? 'ring-brand' : 'ring-transparent opacity-70 hover:opacity-100')}>
                  <Cover src={x.coverUrl} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** B — text on the left, a photo on a warm half-panel on the right (reference About / Team pages). */
function SplitHero() {
  const stats = useApi<{ campaigns: number; donations: number }>('/campaigns/stats');
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="absolute inset-y-0 right-0 hidden w-[44%] bg-sand lg:block" aria-hidden />
      <div className="container relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="text-sm font-semibold text-brand">From Ideas to Impact</p>
          <h1 className="mt-3 text-[clamp(36px,5vw,60px)] font-semibold leading-[1.05] tracking-tight">{TITLE}</h1>
          <p className="mt-5 max-w-xl text-lg text-body">{BODY}</p>
          <Ctas onWhite />
          {stats.data && (
            <dl className="mt-10 flex gap-10">
              <div><dt className="text-sm text-muted">Live fundraisers</dt><dd className="text-3xl font-semibold">{compact(stats.data.campaigns)}</dd></div>
              <div><dt className="text-sm text-muted">Donation records</dt><dd className="text-3xl font-semibold">{compact(stats.data.donations)}</dd></div>
            </dl>
          )}
        </div>
        <Photo slot="home-hero-split" alt="" className="aspect-[4/5] w-full max-w-md justify-self-center rounded-lg shadow-card lg:justify-self-end" />
      </div>
    </section>
  );
}

const QUICK = [
  { href: '/fundraisers', label: 'Fundraisers', icon: HeartHandshake },
  { href: '/innovations', label: 'Ideas', icon: Lightbulb },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/opportunities', label: 'Grants & programmes', icon: Telescope },
  { href: '/providers', label: 'Experts', icon: UserRound },
  { href: '/partners', label: 'Partners', icon: Handshake },
];

/** C — search first: a big search box with shortcuts into each module (reference Help Center). */
function SearchHero() {
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <section className="bg-sand">
      <div className="container py-16 text-center md:py-24">
        <h1 className="mx-auto max-w-3xl text-[clamp(34px,5vw,58px)] font-semibold leading-[1.05] tracking-tight">{TITLE}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-body">{BODY}</p>
        <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); }} className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-md bg-white p-2 shadow-card">
          <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
          <label htmlFor="hero-q" className="sr-only">Search {BRAND}</label>
          <input id="hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fundraisers, ideas, projects, grants, experts…" className="min-w-0 flex-1 bg-transparent px-2 py-2.5" />
          <button className="btn-primary px-5 py-2.5">Search</button>
        </form>
        <div className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-2">
          {QUICK.map((x) => <Link key={x.href} href={x.href} className="inline-flex items-center gap-1.5 rounded-md bg-white/70 px-3 py-1.5 text-sm font-medium text-ink hover:bg-white hover:no-underline"><x.icon className="h-4 w-4 text-brand" />{x.label}</Link>)}
        </div>
        <div className="mt-8"><Link href="/start" className="inline-flex items-center gap-1 text-sm font-semibold text-ink">or start something of your own <ArrowRight className="h-4 w-4" /></Link></div>
      </div>
    </section>
  );
}
