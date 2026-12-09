'use client';

import Link from 'next/link';
import { Building2, Briefcase, Lightbulb, UserRound } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { CenterHero, CtaCard, StatBand } from '@/components/marketing';
import { Photo } from '@/components/ui/Photo';
import { Newsletter } from '@/components/home/Newsletter';
import { BRAND } from '@/lib/config';
import { compact, money } from '@/lib/format';

const WHO = [
  { icon: Lightbulb, title: 'Founders', body: 'Share an idea, find mentors and turn it into a funded project.' },
  { icon: Building2, title: 'NGOs & schools', body: 'Run fundraisers and projects with budgets and public reporting.' },
  { icon: Briefcase, title: 'Businesses', body: 'Partner with organizations, sponsor projects and offer services.' },
  { icon: UserRound, title: 'Supporters', body: 'Give, follow progress and see where the money went.' },
];

const VALUES = [
  ['Honesty over hype', `Numbers on ${BRAND} come from real records. Demo content is labelled as demo content.`],
  ['Trust is earned', 'A badge means a reviewer checked something specific — nothing more, nothing less.'],
  ['People first', 'Donor details and confidential documents stay private.'],
];

export default function About() {
  const stats = useApi<{ providerConfirmedCents: number; campaigns: number; donations: number }>('/campaigns/stats');
  const projects = useApi<{ total: number }>('/projects?pageSize=1');
  return (
    <>
      <CenterHero title="From ideas to impact" body={`${BRAND} is a platform for people who want to turn ideas into impact — and for the people, organizations and funders who want to help them.`} slot="about-hero" />

      <section className="container grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Why use {BRAND}?</p>
          <h2 className="mt-3 text-3xl font-semibold leading-snug md:text-4xl">We believe good ideas stall for the same reasons — money, expertise and the right connections — and that one place can fix all three.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {WHO.map((w) => (
            <div key={w.title} className="rounded-lg bg-brand p-6 text-center text-white">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-brand"><w.icon className="h-5 w-5" /></span>
              <p className="mt-4 font-semibold">{w.title}</p>
              <p className="mt-1 text-sm text-white/85">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container pb-16 md:pb-24">
        <h2 className="h-section">Why we exist</h2>
        <div className="mt-6 grid gap-8 text-body md:grid-cols-2">
          <p>Fundraising sites, idea boards, grant lists and freelancer marketplaces each solve one piece of the problem, in isolation. A founder ends up with five accounts and no single picture of their progress.</p>
          <p>{BRAND} brings those pieces together. A founder can share an idea, find a mentor, turn it into a project with a real budget, discover a grant, hire an engineer and raise the remaining funds — in one place, with one profile.</p>
        </div>
        <Photo slot="about-wide" alt="" className="mt-10 h-64 w-full rounded-lg md:h-96" />
      </section>

      <section className="bg-sand py-16 md:py-24">
        <div className="container">
          <h2 className="h-section text-brand">Our values</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {VALUES.map(([t, b], i) => (
              <div key={t}><p className="text-4xl font-semibold text-brand">0{i + 1}</p><p className="mt-6 font-semibold text-brand">{t}</p><p className="mt-2 text-sm text-body">{b}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="container grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
        <div>
          <h2 className="h-section">Where we are today</h2>
          <p className="mt-4 text-body">{BRAND} is under active development. Some services — such as live card payments, email delivery and file uploads — depend on integrations that each operator must configure. Where something is not available yet, the product says so rather than pretending.</p>
          <p className="mt-4 text-body">Questions or ideas? <Link href="/contact" className="font-semibold">Get in touch</Link>, or meet the <Link href="/team" className="font-semibold">team</Link>.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Photo slot="about-story-1" alt="" className="aspect-square rounded-lg" />
          <Photo slot="about-story-2" alt="" className="mt-10 aspect-square rounded-lg" />
          <Photo slot="about-story-3" alt="" className="aspect-square rounded-lg" />
          <Photo slot="about-story-4" alt="" className="mt-10 aspect-square rounded-lg" />
        </div>
      </section>

      <section className="bg-sand pt-16 text-center md:pt-24">
        <h2 className="h-section">Our vision</h2>
        <p className="mx-auto mt-3 max-w-xl text-body">That anyone with a good idea can find the money, the expertise and the partners to make it real.</p>
        <Photo slot="about-vision" alt="" className="container mt-10 h-56 max-w-4xl rounded-t-lg md:h-80" />
      </section>
      {stats.data && (
        <StatBand note="Live figures from this platform’s records." items={[
          { label: 'Live fundraisers', value: compact(stats.data.campaigns) },
          { label: 'Confirmed donations', value: money(stats.data.providerConfirmedCents) },
          { label: 'Published projects', value: projects.data ? compact(projects.data.total) : '—' },
        ]} />
      )}

      <CtaCard title="Meet the people behind the work" body="The team, how we work and the roles we’re hiring for." href="/team" label="Our team" slot="about-team" />

      <section className="bg-brand py-14">
        <div className="container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <h2 className="text-3xl font-semibold text-white">Try something fresh<br className="hidden md:block" /> and new, right now</h2>
          <Newsletter onBrand />
        </div>
      </section>
    </>
  );
}
