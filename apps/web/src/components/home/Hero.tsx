'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { Heart } from 'lucide-react';
import { gsap, useGSAP } from '@/lib/gsap';
import type { HeroVariant } from '@/lib/config';
import type { Campaign } from '@/lib/types';
import { CATEGORIES, categoryLabel } from '@/lib/categories';
import { compact, money } from '@/lib/format';
import { Cover } from '@/components/campaign/Cover';
import { ProgressBar } from '@/components/campaign/ProgressBar';
import { SearchBar } from './SearchBar';

const HEADLINE = 'Together, We Can Make a Difference.';
const SUB = 'Start a fundraiser, support a cause, and help people turn hope into real impact.';

/** Splits the headline into word spans for the GSAP intro. */
const Words = ({ text, accentFrom = Infinity }: { text: string; accentFrom?: number }) => (
  <>
    {text.split(' ').map((w, i) => (
      <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
        <span data-word className={`inline-block ${i >= accentFrom ? 'text-brand' : ''}`}>{w}&nbsp;</span>
      </span>
    ))}
  </>
);

export function Hero({ variant, featured, strip }: { variant: HeroVariant; featured?: Campaign; strip: Campaign[] }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('[data-word]', { yPercent: 110, duration: 0.9, stagger: 0.06 })
      .from('[data-hero-fade]', { autoAlpha: 0, y: 20, duration: 0.7, stagger: 0.1 }, '-=0.5')
      .from('[data-hero-media]', { autoAlpha: 0, y: 40, scale: 0.97, duration: 1, stagger: 0.12 }, '-=0.6')
      .from('[data-hero-float]', { autoAlpha: 0, x: -30, duration: 0.6, ease: 'back.out(1.8)' }, '-=0.3');
    gsap.to('[data-hero-parallax]', {
      yPercent: -8, ease: 'none',
      scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
    });
  }, { scope: root });

  const ctas = (outline = false) => (
    <div data-hero-fade className="flex flex-wrap justify-center gap-3 md:justify-start">
      <Link href="/create" className="btn-primary text-base hover:no-underline">Start a fundraiser</Link>
      <Link href="/explore" className={`${outline ? 'btn-outline' : 'btn-ghost'} text-base hover:no-underline`}>Explore fundraisers</Link>
    </div>
  );

  if (variant === 'split') {
    return (
      <section ref={root} className="bg-cream py-[clamp(40px,7vw,88px)]">
        <div className="container flex flex-wrap items-center gap-12">
          <div className="flex flex-[1_1_400px] flex-col gap-5">
            <span data-hero-fade className="self-start rounded-full bg-brand-light px-3.5 py-1.5 text-[13px] font-extrabold text-brand-ink">0% platform fee for personal fundraisers</span>
            <h1 className="text-balance text-[clamp(40px,6vw,68px)] font-black leading-[1.02] tracking-tight"><Words text={HEADLINE} accentFrom={5} /></h1>
            <p data-hero-fade className="max-w-[500px] text-[19px] font-semibold leading-normal text-body">{SUB}</p>
            <div className="[&>div]:justify-start">{ctas()}</div>
            <div data-hero-fade className="max-w-[520px]"><SearchBar variant="compact" placeholder="Search fundraisers" /></div>
          </div>
          <div className="relative grid flex-[1_1_420px] grid-cols-2 grid-rows-[200px_200px] gap-3.5">
            <div data-hero-media className="row-span-2 overflow-hidden rounded-[20px]"><Cover src={strip[0]?.coverUrl} alt="" /></div>
            <div data-hero-media className="overflow-hidden rounded-[20px]"><Cover src={strip[1]?.coverUrl} alt="" /></div>
            <div data-hero-media className="overflow-hidden rounded-[20px]"><Cover src={strip[2]?.coverUrl} alt="" /></div>
            <div data-hero-float className="absolute -left-3 bottom-6 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-float">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-light"><Heart className="h-[18px] w-[18px] fill-brand text-brand" /></span>
              <div><div className="text-sm font-extrabold">Maya donated $50</div><div className="text-xs text-muted">to {strip[1]?.title ?? 'a fundraiser'} · 2 min ago</div></div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'search') {
    return (
      <section ref={root} className="pb-10 pt-[clamp(40px,7vw,88px)]">
        <div className="container flex flex-col gap-6">
          <h1 className="max-w-[1000px] text-[clamp(42px,8.5vw,112px)] font-black leading-[0.95] tracking-[-0.045em]"><Words text="Together, we can make a difference." accentFrom={4} /></h1>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p data-hero-fade className="max-w-[460px] text-[19px] font-semibold leading-normal text-body">{SUB}</p>
            {ctas(true)}
          </div>
          <div data-hero-fade><SearchBar variant="large" placeholder="Find a fundraiser to support" /></div>
          <div data-hero-fade className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link key={c.key} href={`/explore?category=${c.key}`} className="chip border-line text-ink hover:border-brand hover:text-brand hover:no-underline">{c.label}</Link>
            ))}
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3.5">
            {strip.map((c) => (
              <Link key={c.id} href={`/campaigns/${c.slug}`} data-hero-media className="relative h-[300px] overflow-hidden rounded-[20px] text-ink hover:no-underline">
                <Cover src={c.coverUrl} alt={c.title} />
                <div className="absolute inset-x-2.5 bottom-2.5 flex flex-col gap-2 rounded-2xl bg-white px-3.5 py-3">
                  <div className="text-sm font-extrabold leading-snug">{c.title}</div>
                  <ProgressBar pct={c.pct} />
                  <div className="text-xs font-bold text-muted">{money(c.raisedCents)} raised · {c.pct}%</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Default: "illustration" — closest to the Figma reference
  return (
    <section ref={root}>
      <div className="overflow-hidden bg-cream px-6 pt-[clamp(48px,8vw,96px)]">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-[18px] text-center">
          <h1 className="text-balance text-[clamp(38px,7vw,76px)] font-black leading-[1.02] tracking-[-0.03em]"><Words text={HEADLINE} /></h1>
          <p data-hero-fade className="max-w-[620px] text-pretty text-[clamp(17px,2vw,21px)] font-semibold text-body">{SUB}</p>
          <div data-hero-fade className="mt-2 w-full max-w-[620px]"><SearchBar /></div>
          <div className="[&>div]:justify-center">{ctas()}</div>
        </div>
        <div data-hero-media className="mx-auto mt-12 max-w-[1120px]">
          <div data-hero-parallax className="h-[clamp(260px,38vw,440px)] overflow-hidden rounded-t-[240px] bg-sand">
            <Cover alt="People supporting each other" label="Hero photo" />
          </div>
        </div>
      </div>
      {featured && (
        <div className="px-6">
          <Link
            href={`/campaigns/${featured.slug}`}
            data-hero-media
            className="relative mx-auto -mt-[60px] flex max-w-[1120px] flex-wrap overflow-hidden rounded-2xl bg-white text-ink shadow-float hover:no-underline"
          >
            <div className="relative min-h-[240px] flex-[1_1_320px]"><Cover src={featured.coverUrl} alt={featured.title} /></div>
            <div className="flex flex-[1_1_360px] flex-col gap-3 p-7">
              <div className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-brand">Featured · {categoryLabel(featured.category)}</div>
              <div className="text-2xl font-black leading-tight">{featured.title}</div>
              <p className="text-[15px] leading-relaxed text-muted">{featured.summary}</p>
              <ProgressBar pct={featured.pct} thick className="mt-1.5" />
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span><b className="text-[17px]">{money(featured.raisedCents)}</b> <span className="text-muted">raised of {money(featured.goalCents)}</span></span>
                <span className="font-bold text-muted">{compact(featured.supporterCount)} supporters</span>
              </div>
            </div>
          </Link>
        </div>
      )}
    </section>
  );
}
