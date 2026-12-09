'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, FolderKanban, Handshake, HeartHandshake, Lightbulb, Megaphone, Rocket, Search, Telescope, Trophy, Users } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { CampaignCard, Grid, InnovationCard, OpportunityCard, OrgCard, ProjectCard, ProviderCard } from '@/components/cards';
import { Empty, ErrorState, Loading, SectionTitle } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { Faq } from '@/components/home/Faq';
import { Newsletter } from '@/components/home/Newsletter';
import { Hero, HeroSwitcher, useHeroVariant } from '@/components/home/Hero';
import { FAQ } from '@/lib/content';
import { BRAND } from '@/lib/config';
import { compact, money } from '@/lib/format';

const MODULES = [
  { href: '/fundraisers', icon: HeartHandshake, title: 'Fundraising', body: 'Raise money for medical bills, schools, emergencies and causes — with provider-confirmed payments and receipts.' },
  { href: '/innovations', icon: Lightbulb, title: 'Innovation Hub', body: 'Share an idea, keep what is confidential private, and find mentors, testers and collaborators.' },
  { href: '/projects', icon: FolderKanban, title: 'Projects', body: 'Plan budgets and milestones, show funding gaps, and report progress transparently.' },
  { href: '/opportunities', icon: Telescope, title: 'Opportunities', body: 'Discover grants, accelerators, fellowships and challenges — with sources and deadlines.' },
  { href: '/partners', icon: Handshake, title: 'Facilitation', body: 'Tell facilitators what you need; they match you with experts and suppliers.' },
  { href: '/organizations', icon: Building2, title: 'Partnerships', body: 'NGOs, schools, companies and funders build structured, trackable collaborations.' },
];

const START = [
  { href: '/create', icon: HeartHandshake, title: 'Start a fundraiser', body: 'Tell your story, set a goal and share it. A moderator reviews it before it goes live.' },
  { href: '/innovations/new', icon: Lightbulb, title: 'Submit an idea', body: 'Describe the problem and your solution, and say what help you need.' },
  { href: '/projects/new', icon: FolderKanban, title: 'Plan a project', body: 'Budgets, milestones and funding sources, all in one place.' },
  { href: '/partners/request', icon: Handshake, title: 'Request a partner', body: 'A facilitator finds the right expert, supplier or mentor for you.' },
];

function Block<T>({ path, render, empty }: { path: string; render: (items: T[]) => React.ReactNode; empty: React.ReactNode }) {
  const { data, error, loading, reload } = useApi<{ items: T[] }>(path);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return data?.items.length ? <>{render(data.items)}</> : <>{empty}</>;
}

const total = (r: { data?: { total: number } | null }) => (r.data ? compact(r.data.total) : '—');

function HomeInner() {
  const variant = useHeroVariant();
  const router = useRouter();
  const [q, setQ] = useState('');
  const stats = useApi<{ raisedCents: number; providerConfirmedCents: number; campaigns: number; demoCampaigns: number; donations: number }>('/campaigns/stats');
  const projects = useApi<{ total: number }>('/projects?pageSize=1');
  const ideas = useApi<{ total: number }>('/innovations?pageSize=1');
  const opps = useApi<{ total: number }>('/opportunities?pageSize=1');
  const completed = useApi<{ items: any[] }>('/projects?stage=COMPLETED&pageSize=3');
  const pub = useApi<{ homepage?: { announcement?: string } }>('/settings/public');
  const announcement = pub.data?.homepage?.announcement?.trim();

  return (
    <>
      {/* 1 — Announcement (set in Admin → Settings) */}
      {announcement && <div role="status" className="bg-ink px-4 py-2.5 text-center text-sm font-medium text-white">{announcement}</div>}

      {/* 2 — Hero (three options) */}
      <div className="bg-sand"><HeroSwitcher current={variant} /></div>
      <Hero variant={variant} />

      {/* 3 — Main search (the search hero already has one) */}
      {variant !== 'search' && (
        <section className="container py-8">
          <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); }} className="mx-auto flex max-w-3xl items-center gap-2 rounded-md bg-white p-2 shadow-card ring-1 ring-black/[.03]">
            <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
            <label htmlFor="home-q" className="sr-only">Search {BRAND}</label>
            <input id="home-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fundraisers, ideas, projects, grants, experts…" className="min-w-0 flex-1 bg-transparent px-2 py-2.5" />
            <button className="btn-primary px-5 py-2.5">Search</button>
          </form>
        </section>
      )}

      {/* 4 — Platform introduction: start something today */}
      <section className="container section">
        <div className="text-center">
          <h2 className="h-section">Start something today</h2>
          <p className="mx-auto mt-3 max-w-2xl text-body">One account takes an idea all the way to impact: publish it, get feedback, find a mentor, plan the project, find funding, launch a fundraiser, hire partners and report results.</p>
        </div>
        <div className="mt-14 grid items-center gap-12 lg:grid-cols-2">
          <ul className="space-y-8">
            {START.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="group flex gap-5 text-ink hover:no-underline">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white"><s.icon className="h-5 w-5" /></span>
                  <span><span className="block text-lg font-semibold group-hover:text-brand">{s.title}</span><span className="mt-1 block text-sm text-muted">{s.body}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <Photo slot="home-start" alt="" className="aspect-[5/4] w-full rounded-lg" />
        </div>
      </section>

      {/* 5 — Featured fundraisers */}
      <section className="bg-cream section">
        <div className="container">
          <div className="mb-10 text-center">
            <h2 className="h-section">Your support matters</h2>
            <p className="mt-3 text-body">These fundraisers need help to reach their goals. Donations count only once the payment provider confirms them.</p>
          </div>
          <Block path="/campaigns?pageSize=6&sort=trending" render={(items: any[]) => <Grid>{items.map((c) => <CampaignCard key={c.id} c={c} />)}</Grid>}
            empty={<Empty title="No live fundraisers yet" action={<Link href="/create" className="btn-primary">Start a fundraiser</Link>} />} />
          <div className="mt-10 text-center"><Link href="/fundraisers" className="inline-flex items-center gap-1 rounded-md bg-dune/70 px-4 py-2 text-sm font-semibold text-ink hover:bg-brand-light hover:no-underline">All fundraisers ›</Link></div>
        </div>
      </section>

      {/* 6 — Two audiences (reference two-panel band) */}
      <section className="grid md:grid-cols-2">
        <div className="bg-brand px-6 py-16 text-white md:px-12 lg:px-20 lg:py-24">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20"><Rocket className="h-6 w-6" /></span>
          <h2 className="mt-6 text-3xl font-semibold">Have an idea or a cause?</h2>
          <p className="mt-3 max-w-md text-white/85">Raise funds, publish your innovation, plan a project and find the people who can help you deliver it.</p>
          <Link href="/start" className="btn-white mt-8 px-4 py-2.5 text-sm hover:no-underline">Start Something ›</Link>
        </div>
        <div className="bg-sand px-6 py-16 md:px-12 lg:px-20 lg:py-24">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-white"><Users className="h-6 w-6" /></span>
          <h2 className="mt-6 text-3xl font-semibold">Want to help?</h2>
          <p className="mt-3 max-w-md text-body">Give to a fundraiser, mentor a founder, offer your services or partner with an organization doing good work.</p>
          <Link href="/explore" className="btn-primary mt-8 px-4 py-2.5 text-sm hover:no-underline">Explore ›</Link>
        </div>
      </section>

      {/* 7 — Ecosystem */}
      <section className="container section">
        <div className="mb-12 text-center">
          <h2 className="h-section">One platform, six connected spaces</h2>
          <p className="mt-3 text-body">Everything you need to move a good idea forward.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <Link key={m.title} href={m.href} className="group rounded-lg bg-sand p-8 text-center text-ink transition-shadow hover:no-underline hover:shadow-card">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand text-white"><m.icon className="h-6 w-6" /></span>
              <h3 className="mt-5 text-xl font-semibold">{m.title}</h3>
              <p className="mt-2 text-sm text-body">{m.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8 — Innovation */}
      <section className="bg-cream section">
        <div className="container">
          <SectionTitle eyebrow="Innovation Hub" title="Innovative ideas worth supporting" body="Founders share what they’re building and what help they need — mentorship, testing, partners or introductions." href="/innovations" linkLabel="Browse ideas" />
          <Block path="/innovations?pageSize=3&sort=trending" render={(items: any[]) => <Grid>{items.map((i) => <InnovationCard key={i.id} i={i} />)}</Grid>}
            empty={<Empty title="No published ideas yet" action={<Link href="/innovations/new" className="btn-primary">Submit an idea</Link>} />} />
        </div>
      </section>

      {/* 9 — Projects */}
      <section className="container section">
        <SectionTitle eyebrow="Projects & development" title="Featured development projects" body="Budgets, milestones and funding gaps in the open. Funding status is calculated from recorded funds — never typed in." href="/projects" linkLabel="All projects" />
        <Block path="/projects?pageSize=3" render={(items: any[]) => <Grid>{items.map((p) => <ProjectCard key={p.id} p={p} />)}</Grid>}
          empty={<Empty title="No published projects yet" action={<Link href="/projects/new" className="btn-primary">Create a project</Link>} />} />
      </section>

      {/* 10 — Live statistics band (never invented) */}
      <section className="bg-brand py-14 text-white">
        <div className="container">
          {stats.loading ? <Loading /> : stats.error ? <ErrorState error={stats.error} onRetry={stats.reload} /> : stats.data && (
            <>
              <dl className="grid gap-8 text-center sm:grid-cols-2 lg:grid-cols-4">
                <BandStat label="Confirmed by payment providers" value={money(stats.data.providerConfirmedCents)} />
                <BandStat label="Live fundraisers" value={compact(stats.data.campaigns)} />
                <BandStat label="Published projects" value={total(projects)} />
                <BandStat label="Ideas & open opportunities" value={`${total(ideas)} · ${total(opps)}`} />
              </dl>
              <p className="mt-8 text-center text-xs text-white/75">Live figures from this platform’s records.{stats.data.demoCampaigns > 0 && ` ${stats.data.demoCampaigns} live fundraisers are fictional demo campaigns and are excluded from the provider-confirmed total.`}</p>
            </>
          )}
        </div>
      </section>

      {/* 11 — Opportunities */}
      <section className="container section">
        <SectionTitle eyebrow="Funding discovery" title="Funding opportunities closing soon" body="Grants, accelerators, fellowships and challenges — each with its source and deadline. Confirm details with the provider before applying." href="/opportunities" linkLabel="All opportunities" />
        <Block path="/opportunities?pageSize=3&sort=deadline" render={(items: any[]) => <Grid>{items.map((o) => <OpportunityCard key={o.id} o={o} />)}</Grid>}
          empty={<Empty title="No open opportunities right now" body="Save searches in your dashboard and check back." />} />
      </section>

      {/* 12 — Experts and partners */}
      <section className="bg-sand section">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-sm font-semibold text-brand">Facilitation & services</p>
            <h2 className="h-section mt-2">Find experts and partners</h2>
            <p className="mt-3 text-lg text-body">Describe what you need — a software team, an M&amp;E consultant, a supplier, a mentor. A {BRAND} facilitator reviews your request, suggests matches and makes introductions.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/partners/request" className="btn-primary hover:no-underline">Request a partner</Link>
              <Link href="/providers" className="btn-white hover:no-underline">Browse providers</Link>
            </div>
          </div>
          <Block path="/providers?pageSize=4" render={(items: any[]) => <Grid cols={2}>{items.map((p) => <ProviderCard key={p.id} p={p} />)}</Grid>}
            empty={<Empty title="No service providers listed yet" action={<Link href="/dashboard/provider" className="btn-primary">List your services</Link>} />} />
        </div>
      </section>

      {/* 13 — How it works */}
      <section className="container section text-center">
        <h2 className="h-section">Get started in a few minutes</h2>
        <p className="mt-3 text-body">Four steps from sign-up to results.</p>
        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Users, 'Create your account', 'Pick the account types that fit you — individual, founder, NGO, business, mentor or provider.'],
            [Megaphone, 'Share what you’re doing', 'Start a fundraiser, publish an idea or plan a project. Moderators review it before it goes public.'],
            [Handshake, 'Connect and get support', 'Donations, mentorship offers, proposals and introductions — tracked in your dashboard.'],
            [Trophy, 'Show your impact', 'Post updates, milestones and expense records so supporters see what happened.'],
          ].map(([Icon, t, b]: any) => (
            <div key={t}>
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-light text-brand"><Icon className="h-7 w-7" /></span>
              <h3 className="mt-5 text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted">{b}</p>
            </div>
          ))}
        </div>
        <Link href="/how-it-works" className="mt-10 inline-flex items-center gap-1 text-sm font-semibold text-ink">Read the full guide <ArrowRight className="h-4 w-4" /></Link>
      </section>

      {/* 14 — Organizations */}
      <section className="bg-cream section">
        <div className="container">
          <SectionTitle eyebrow="Organizations" title="Featured organizations" body={`NGOs, schools, companies and funders working on ${BRAND}. Verified badges are granted only after document review.`} href="/organizations" linkLabel="All organizations" />
          <Block path="/organizations?pageSize=4" render={(items: any[]) => <Grid cols={4}>{items.map((o) => <OrgCard key={o.id} o={o} />)}</Grid>}
            empty={<Empty title="No organizations yet" />} />
        </div>
      </section>

      {/* 15 — Success stories: completed projects only */}
      <section className="container section">
        <SectionTitle eyebrow="Success stories" title="Projects that reached the finish line" body="Stories here come from projects marked completed, with their published updates and impact reports." href="/stories" linkLabel="All stories" />
        {completed.loading ? <Loading /> : completed.data?.items.length ? <Grid>{completed.data.items.map((p) => <ProjectCard key={p.id} p={p} />)}</Grid> : (
          <Empty title="No completed projects to show yet" body="When projects finish and publish their impact reports, their stories will appear here." action={<Link href="/projects" className="btn-ghost">See active projects</Link>} />
        )}
      </section>

      {/* 16 — Community voices: consent-based, none invented */}
      <section className="container pb-16 md:pb-24">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Photo slot="home-voices" alt="" className="aspect-[4/3] w-full rounded-lg" />
          <div className="rounded-lg bg-sand p-8 md:p-10">
            <p className="text-sm font-semibold text-brand">Community voices</p>
            <h2 className="mt-2 text-2xl font-semibold">Your story could be the first one here</h2>
            <p className="mt-3 text-body">We only publish testimonials from real members, with their written permission. We don’t write them for you, and we don’t show made-up quotes.</p>
            <Link href="/contact?topic=story" className="btn-primary mt-6 hover:no-underline">Share your experience</Link>
          </div>
        </div>
      </section>

      {/* 17 — Become a partner (reference "Start one today" card) */}
      <section className="container pb-16 md:pb-24">
        <div className="grid items-center overflow-hidden rounded-lg bg-sand md:grid-cols-[1.2fr_1fr]">
          <div className="p-8 md:p-12">
            <h2 className="text-3xl font-semibold">Become a partner</h2>
            <p className="mt-3 max-w-xl text-body">Companies, foundations and institutions can sponsor projects, publish opportunities, run challenges and offer services — with clear, auditable records.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/organizations/new" className="btn-primary hover:no-underline">Register an organization</Link>
              <Link href="/membership" className="btn-white hover:no-underline">See membership</Link>
            </div>
          </div>
          <Photo slot="home-partner" alt="" className="h-64 md:h-full md:min-h-[300px]" />
        </div>
      </section>

      {/* 18 — FAQ */}
      <section className="bg-cream section">
        <div className="container grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div><SectionTitle eyebrow="FAQ" title="Questions, answered" /><p className="text-body">More in the <Link href="/faq" className="font-semibold text-brand">FAQs</Link> and the <Link href="/help" className="font-semibold text-brand">Help Center</Link>.</p></div>
          <Faq items={FAQ} />
        </div>
      </section>

      {/* 19 — Newsletter (reference "Try something fresh" band) */}
      <section className="bg-brand py-14">
        <div className="container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="text-white"><h2 className="text-3xl font-semibold">New opportunities and stories, monthly</h2><p className="mt-1 text-white/85">One email a month. Unsubscribe from any email.</p></div>
          <Newsletter onBrand />
        </div>
      </section>
    </>
  );
}

function BandStat({ label, value }: { label: string; value: string }) {
  return <div><dd className="text-4xl font-semibold md:text-5xl">{value}</dd><dt className="mt-2 flex items-center justify-center gap-1 text-sm text-white/85"><BadgeCheck className="h-4 w-4" />{label}</dt></div>;
}

export default function Home() {
  return <Suspense fallback={<Loading />}><HomeInner /></Suspense>;
}
