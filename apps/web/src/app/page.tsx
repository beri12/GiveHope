'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, FolderKanban, Handshake, HeartHandshake, Lightbulb, Search, Sparkles, Telescope, Users } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { CampaignCard, Grid, InnovationCard, OpportunityCard, OrgCard, ProjectCard, ProviderCard } from '@/components/cards';
import { Empty, ErrorState, Loading, SectionTitle } from '@/components/ui';
import { Faq } from '@/components/home/Faq';
import { Newsletter } from '@/components/home/Newsletter';
import { FAQ } from '@/lib/content';
import { BRAND } from '@/lib/config';
import { compact, money } from '@/lib/format';

const MODULES = [
  { href: '/fundraisers', icon: HeartHandshake, title: 'Fundraising', body: 'Raise money for medical bills, schools, emergencies and causes — with verified payments and receipts.', tone: 'bg-brand-soft text-brand-ink' },
  { href: '/innovations', icon: Lightbulb, title: 'Innovation Hub', body: 'Share an idea, protect what is confidential, and find mentors, testers and collaborators.', tone: 'bg-sky-50 text-sky-800' },
  { href: '/projects', icon: FolderKanban, title: 'Projects', body: 'Plan budgets and milestones, show funding gaps, and report progress transparently.', tone: 'bg-green-50 text-green-800' },
  { href: '/opportunities', icon: Telescope, title: 'Opportunities', body: 'Discover grants, accelerators, fellowships and challenges — with sources and deadlines.', tone: 'bg-amber-50 text-amber-800' },
  { href: '/partners', icon: Handshake, title: 'Facilitation', body: 'Tell facilitators what you need; they match you with vetted experts and suppliers.', tone: 'bg-violet-50 text-violet-800' },
  { href: '/organizations', icon: Building2, title: 'Partnerships', body: 'NGOs, schools, companies and funders build structured, trackable collaborations.', tone: 'bg-neutral-100 text-neutral-800' },
];

function Block<T>({ path, render, empty }: { path: string; render: (items: T[]) => React.ReactNode; empty: React.ReactNode }) {
  const { data, error, loading, reload } = useApi<{ items: T[] }>(path);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return data?.items.length ? <>{render(data.items)}</> : <>{empty}</>;
}

export default function Home() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const stats = useApi<{ raisedCents: number; providerConfirmedCents: number; campaigns: number; demoCampaigns: number; donations: number }>('/campaigns/stats');
  const completed = useApi<{ items: any[] }>('/projects?stage=COMPLETED&pageSize=3');
  const pub = useApi<{ homepage?: { announcement?: string } }>('/settings/public');
  const announcement = pub.data?.homepage?.announcement?.trim();

  return (
    <>
      {announcement && <div role="status" className="bg-ink px-4 py-2.5 text-center text-sm font-bold text-white">{announcement}</div>}
      {/* 2 — Hero */}
      <section className="relative overflow-hidden bg-white">
        <div className="absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-brand-soft to-white" aria-hidden />
        <div className="container relative grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-brand shadow-sm"><Sparkles className="h-4 w-4" />From Ideas to Impact</p>
            <h1 className="text-[clamp(40px,6.2vw,72px)] font-black leading-[1.02] tracking-tight">Big Ideas Need People Who Believe in Them.</h1>
            <p className="mt-5 max-w-xl text-lg text-body md:text-xl">Discover opportunities, fund meaningful causes, develop innovative projects, and connect with the people who can turn ideas into impact.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/start" className="btn-primary hover:no-underline">Start Something <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/opportunities" className="btn-outline hover:no-underline">Explore Opportunities</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4" aria-hidden>
            {MODULES.slice(0, 4).map((m, i) => (
              <div key={m.title} className={`rounded-3xl p-5 shadow-card ${m.tone} ${i % 2 ? 'translate-y-8' : ''}`}>
                <m.icon className="h-7 w-7" /><p className="mt-8 text-lg font-black">{m.title}</p><p className="mt-1 text-sm opacity-80">{m.body.split('.')[0]}.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 — Main search */}
      <section className="container -mt-4 pb-6">
        <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); }} className="mx-auto flex max-w-3xl items-center gap-2 rounded-full border border-line bg-white p-2 shadow-float">
          <Search className="ml-3 h-5 w-5 shrink-0 text-muted" />
          <label htmlFor="home-q" className="sr-only">Search {BRAND}</label>
          <input id="home-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search fundraisers, ideas, projects, grants, experts…" className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-base font-semibold" />
          <button className="btn-primary px-6 py-3">Search</button>
        </form>
      </section>

      {/* 4 — Platform introduction */}
      <section className="container py-16 text-center">
        <p className="text-sm font-black uppercase tracking-wider text-brand">One account. Six connected spaces.</p>
        <h2 className="h-section mx-auto mt-2 max-w-3xl">An idea can travel all the way to impact without leaving {BRAND}.</h2>
        <ol className="mx-auto mt-10 flex max-w-5xl flex-wrap justify-center gap-2 text-sm font-extrabold">
          {['Publish an idea', 'Get feedback', 'Find a mentor', 'Build a project plan', 'Find funding', 'Launch a fundraiser', 'Hire implementation partners', 'Report results'].map((s, i) => (
            <li key={s} className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-xs text-white">{i + 1}</span>{s}</li>
          ))}
        </ol>
      </section>

      {/* 5 — Ecosystem */}
      <section className="bg-surface py-20">
        <div className="container">
          <SectionTitle eyebrow="Explore the ecosystem" title="Everything you need to move a good idea forward" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <Link key={m.title} href={m.href} className="group rounded-3xl border border-line bg-white p-6 text-ink transition-shadow hover:no-underline hover:shadow-card">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${m.tone}`}><m.icon className="h-6 w-6" /></span>
                <h3 className="mt-5 text-xl font-black">{m.title}</h3>
                <p className="mt-2 text-body">{m.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-black text-brand">Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6 — Fundraising */}
      <section className="container py-20">
        <SectionTitle eyebrow="Fundraising" title="Featured fundraising campaigns" body="Every donation is confirmed by the payment provider before it counts toward a goal." href="/fundraisers" linkLabel="All fundraisers" />
        <Block path="/campaigns?pageSize=3&sort=trending" render={(items: any[]) => <Grid>{items.map((c) => <CampaignCard key={c.id} c={c} />)}</Grid>}
          empty={<Empty title="No live fundraisers yet" action={<Link href="/create" className="btn-primary">Start a fundraiser</Link>} />} />
      </section>

      {/* 7 — Innovation (distinct visual treatment) */}
      <section className="bg-sky-50/60 py-20">
        <div className="container">
          <SectionTitle eyebrow="Innovation Hub" title="Innovative ideas worth supporting" body="Founders share what they’re building and what help they need — mentorship, testing, partners or introductions." href="/innovations" linkLabel="Browse ideas" />
          <Block path="/innovations?pageSize=3&sort=trending" render={(items: any[]) => <Grid>{items.map((i) => <InnovationCard key={i.id} i={i} />)}</Grid>}
            empty={<Empty title="No published ideas yet" action={<Link href="/innovations/new" className="btn-primary">Submit an idea</Link>} />} />
        </div>
      </section>

      {/* 8 — Projects */}
      <section className="container py-20">
        <SectionTitle eyebrow="Projects & development" title="Featured development projects" body="Budgets, milestones and funding gaps in the open. Funding status is calculated from recorded funds — never typed in." href="/projects" linkLabel="All projects" />
        <Block path="/projects?pageSize=3" render={(items: any[]) => <Grid>{items.map((p) => <ProjectCard key={p.id} p={p} />)}</Grid>}
          empty={<Empty title="No published projects yet" action={<Link href="/projects/new" className="btn-primary">Create a project</Link>} />} />
      </section>

      {/* 9 — Opportunities */}
      <section className="bg-amber-50/50 py-20">
        <div className="container">
          <SectionTitle eyebrow="Funding discovery" title="Funding opportunities closing soon" body="Grants, accelerators, fellowships and challenges — each with its source and deadline. Confirm details with the provider before applying." href="/opportunities" linkLabel="All opportunities" />
          <Block path="/opportunities?pageSize=3&sort=deadline" render={(items: any[]) => <Grid>{items.map((o) => <OpportunityCard key={o.id} o={o} />)}</Grid>}
            empty={<Empty title="No open opportunities right now" body="Save searches in your dashboard and check back." />} />
        </div>
      </section>

      {/* 10 — Experts and partners (distinct facilitation section) */}
      <section className="bg-ink py-20 text-white">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-brand-light">Facilitation & services</p>
            <h2 className="h-section mt-2">Find experts and partners</h2>
            <p className="mt-3 text-lg text-neutral-300">Describe what you need — a software team, an M&amp;E consultant, a supplier, a mentor. A {BRAND} facilitator reviews your request, suggests matches and makes introductions.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/partners/request" className="btn-primary hover:no-underline">Request a partner</Link>
              <Link href="/providers" className="btn border border-white/30 text-white hover:bg-white hover:text-ink hover:no-underline">Browse providers</Link>
            </div>
          </div>
          <div className="text-ink">
            <Block path="/providers?pageSize=4" render={(items: any[]) => <Grid cols={2}>{items.map((p) => <ProviderCard key={p.id} p={p} />)}</Grid>}
              empty={<Empty title="No service providers listed yet" action={<Link href="/dashboard/provider" className="btn-primary">List your services</Link>} />} />
          </div>
        </div>
      </section>

      {/* 11 — How it works */}
      <section className="container py-20">
        <SectionTitle eyebrow="How it works" title={`How ${BRAND} works`} href="/how-it-works" linkLabel="Full guide" />
        <div className="grid gap-5 md:grid-cols-4">
          {[
            ['Create your account', 'One account for everything. Pick the account types that fit you — individual, founder, NGO, business, mentor, provider.'],
            ['Share what you’re doing', 'Start a fundraiser, publish an idea or plan a project. Our moderators review it before it goes public.'],
            ['Connect and get support', 'Receive donations, mentorship offers, partner proposals and introductions — all tracked in your dashboard.'],
            ['Show your impact', 'Post updates, milestones and expense records so supporters can see exactly what happened.'],
          ].map(([t, b], i) => (
            <div key={t} className="rounded-2xl border border-line p-6"><span className="text-3xl font-black text-brand">0{i + 1}</span><h3 className="mt-3 text-lg font-black">{t}</h3><p className="mt-2 text-sm text-body">{b}</p></div>
          ))}
        </div>
      </section>

      {/* 12 — Impact statistics (live, never invented) */}
      <section className="bg-brand-soft py-16">
        <div className="container">
          <h2 className="text-2xl font-black">Activity on {BRAND}</h2>
          <p className="mt-1 text-sm text-body">Live figures from this platform’s records.</p>
          {stats.loading ? <Loading /> : stats.error ? <ErrorState error={stats.error} onRetry={stats.reload} /> : stats.data && (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <BigStat label="Confirmed by payment providers" value={money(stats.data.providerConfirmedCents)} />
                <BigStat label="Live fundraisers" value={compact(stats.data.campaigns)} />
                <BigStat label="Donation records" value={compact(stats.data.donations)} />
                <BigStat label="Total shown on campaign pages" value={money(stats.data.raisedCents)} />
              </div>
              {stats.data.demoCampaigns > 0 && <p className="mt-4 text-sm font-bold text-amber-800">{stats.data.demoCampaigns} of the live fundraisers are fictional demo campaigns; their totals are sample data and are not included in the provider-confirmed figure.</p>}
            </>
          )}
        </div>
      </section>

      {/* 13 — Featured organizations */}
      <section className="container py-20">
        <SectionTitle eyebrow="Organizations" title="Featured organizations" body="NGOs, schools, companies and funders working on Givora. Verified badges are granted only after document review." href="/organizations" linkLabel="All organizations" />
        <Block path="/organizations?pageSize=4" render={(items: any[]) => <Grid cols={4}>{items.map((o) => <OrgCard key={o.id} o={o} />)}</Grid>}
          empty={<Empty title="No organizations yet" />} />
      </section>

      {/* 14 — Success stories: completed projects only */}
      <section className="bg-surface py-20">
        <div className="container">
          <SectionTitle eyebrow="Success stories" title="Projects that reached the finish line" body="Stories here come from projects marked completed, with their published updates and impact reports." />
          {completed.loading ? <Loading /> : completed.data?.items.length ? <Grid>{completed.data.items.map((p) => <ProjectCard key={p.id} p={p} />)}</Grid> : (
            <Empty title="No completed projects to show yet" body="When projects finish and publish their impact reports, their stories will appear here." action={<Link href="/projects" className="btn-ghost">See active projects</Link>} />
          )}
        </div>
      </section>

      {/* 15 — Community testimonials: consent-based, none invented */}
      <section className="container py-20">
        <div className="grid items-center gap-10 rounded-3xl border border-line p-8 md:grid-cols-[1fr_1fr] md:p-12">
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-brand">Community voices</p>
            <h2 className="h-section mt-2">Your story could be the first one here</h2>
            <p className="mt-3 text-body">We only publish testimonials from real members, with their written permission. We don’t write them for you, and we don’t show made-up quotes.</p>
          </div>
          <div className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-6">
            <Users className="h-7 w-7 text-brand" />
            <p className="font-extrabold">Used {BRAND} to raise funds, find a mentor or land a partner?</p>
            <Link href="/contact?topic=story" className="btn-primary hover:no-underline">Share your experience</Link>
          </div>
        </div>
      </section>

      {/* 16 — Become a partner */}
      <section className="container pb-20">
        <div className="grid gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-hover p-8 text-white md:grid-cols-[1.4fr_1fr] md:p-12">
          <div>
            <h2 className="h-section">Become a partner</h2>
            <p className="mt-3 max-w-xl text-lg text-white/90">Companies, foundations and institutions can sponsor projects, publish opportunities, run challenges and offer services — with clear, auditable records.</p>
          </div>
          <div className="flex flex-col justify-center gap-3">
            <Link href="/organizations/new" className="btn bg-white text-ink hover:bg-brand-light hover:no-underline">Register an organization</Link>
            <Link href="/pricing" className="btn border border-white/60 text-white hover:bg-white/10 hover:no-underline">See plans</Link>
          </div>
        </div>
      </section>

      {/* 17 — FAQ */}
      <section className="bg-surface py-20">
        <div className="container grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div><SectionTitle eyebrow="FAQ" title="Questions, answered" /><p className="text-body">More in the <Link href="/help" className="font-extrabold text-brand">Help Center</Link>.</p></div>
          <Faq items={FAQ} />
        </div>
      </section>

      {/* 18 — Newsletter */}
      <section className="container py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line p-8 md:flex-row md:items-center">
          <div><h2 className="text-2xl font-black">New opportunities and stories, monthly</h2><p className="text-body">One email a month. No spam.</p></div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}

function BigStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-white p-5"><p className="text-3xl font-black">{value}</p><p className="mt-1 flex items-center gap-1 text-sm font-bold text-muted"><BadgeCheck className="h-4 w-4 text-brand" />{label}</p></div>;
}
