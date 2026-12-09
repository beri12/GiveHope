'use client';

import Link from 'next/link';
import { PenLine, Quote } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Avatar, Empty } from '@/components/ui';
import { CenterHero, CtaCard, StatBand } from '@/components/marketing';
import { StoryRow, Story } from '@/components/StoryCard';
import { TESTIMONIALS } from '@/lib/site-content';
import { compact, money } from '@/lib/format';

export default function Testimonials() {
  const stats = useApi<{ providerConfirmedCents: number; campaigns: number; donations: number }>('/campaigns/stats');
  const reports = useApi<{ items: Story[] }>('/stories?type=projects&pageSize=3');
  return (
    <>
      <CenterHero title="What members say" body="Words from people who use the platform — published only with their written permission." slot="testimonials-hero" />
      {stats.data && <StatBand note="Live figures from this platform’s records." items={[
        { label: 'Live fundraisers', value: compact(stats.data.campaigns) },
        { label: 'Donation records', value: compact(stats.data.donations) },
        { label: 'Confirmed by payment providers', value: money(stats.data.providerConfirmedCents) },
      ]} />}

      <section className="container py-16 md:py-24">
        <p className="text-sm text-muted">Testimonials</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold">Our goal is to help people launch work that makes the world better.</h2>
        {TESTIMONIALS.length ? (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="rounded-lg bg-white p-6 shadow-soft ring-1 ring-black/[.03]">
                <Quote className="h-5 w-5 text-brand" />
                <blockquote className="mt-3 text-body">{t.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3"><Avatar name={t.name} src={t.photo ? `/images/${t.photo}.jpg` : null} size={40} /><span><b className="block text-sm font-semibold">{t.name}</b>{t.role && <span className="text-xs text-muted">{t.role}</span>}</span></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-10"><Empty title="No testimonials published yet" body="We only publish testimonials from real members, with their written permission — never made-up quotes." action={<Link href="/contact?topic=story#form" className="btn-primary">Share your experience</Link>} /></div>
        )}
      </section>

      <section className="bg-brand py-16 text-white md:py-24">
        <div className="container">
          <p className="text-center text-sm text-white/80">Success stories</p>
          <h2 className="h-section mt-2 text-center">From the people doing the work</h2>
          <div className="mt-10 space-y-5 text-ink">
            {reports.data?.items.length ? reports.data.items.map((s) => <StoryRow key={s.id} s={s} />) : <p className="text-center text-white/85">Project updates will appear here as they are published.</p>}
          </div>
          <div className="mt-8 text-center"><Link href="/stories" className="btn-white px-4 py-2.5 text-sm hover:no-underline">All stories ›</Link></div>
        </div>
      </section>

      <CtaCard title="The change you want to see" body="Start a fundraiser, publish an idea or plan a project." href="/start" label="Start Something" slot="testimonials-cta" icon={PenLine} />
    </>
  );
}
