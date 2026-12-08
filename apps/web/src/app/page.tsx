import Link from 'next/link';
import { ArrowRight, BadgeCheck, Eye, ShieldCheck, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { HERO_VARIANT } from '@/lib/config';
import { CATEGORIES } from '@/lib/categories';
import { Hero } from '@/components/home/Hero';
import { Faq } from '@/components/home/Faq';
import { Newsletter } from '@/components/home/Newsletter';
import { CampaignCard } from '@/components/campaign/CampaignCard';
import { Cover } from '@/components/campaign/Cover';
import { Reveal } from '@/components/motion/Reveal';
import { CountUp } from '@/components/motion/CountUp';

export const dynamic = 'force-dynamic';

const STEPS = [
  { n: '01', t: 'Start your fundraiser', d: "Answer a few questions about who you're raising for. It takes minutes." },
  { n: '02', t: 'Tell your story', d: "Add photos, a video and a clear goal so supporters know what they're funding." },
  { n: '03', t: 'Share with others', d: 'Send your link by text, email and social. Most donations come from shares.' },
  { n: '04', t: 'Receive and track', d: 'Withdraw funds securely and watch progress update in real time.' },
];

const WHY = [
  { icon: ShieldCheck, t: 'Protected giving', d: 'Every donation is covered by our giving guarantee, and every organizer is identity-checked.' },
  { icon: Zap, t: 'Fast, simple payouts', d: 'Connect a bank account once and withdraw funds as they come in. No minimums.' },
  { icon: Eye, t: 'Transparent by default', d: 'Supporters see updates, receipts and exactly how much has been raised.' },
];

const STATS = [
  { v: 48, prefix: '$', suffix: 'M+', l: 'raised by our community' },
  { v: 1.2, suffix: 'M', decimals: 1, l: 'donors' },
  { v: 32000, l: 'fundraisers started' },
  { v: 140, l: 'countries reached' },
];

const TESTIMONIALS = [
  { q: 'I set up the fundraiser from my phone in the hospital waiting room. By the next morning we had covered the first bill.', n: 'Ngozi Okafor', r: 'Organizer, Houston' },
  { q: 'Being able to post receipts and updates made people trust us. Half our donors gave twice.', n: 'Daniel Reyes', r: 'Organizer, Portland' },
  { q: 'I give a little every month to whatever is close to its goal. It feels good to push something over the line.', n: 'Hannah Kim', r: 'Monthly donor' },
];

const NONPROFITS = [
  { n: 'WellSpring Trust', d: 'Clean water access in rural Malawi', q: 'WellSpring' },
  { n: 'GreenBelt Youth', d: 'Youth-led reforestation in Kenya', q: 'GreenBelt' },
  { n: 'Paws & Patience', d: 'Senior dog rescue, Colorado', q: 'Paws' },
  { n: 'Tenant Voice', d: 'Free housing legal aid, New York', q: 'Tenant Voice' },
];

const FAQS = [
  { q: 'Is it free to start a fundraiser?', a: 'Yes. Personal fundraisers have no platform fee. A standard payment processing fee is deducted from each donation.' },
  { q: 'How do I receive the money?', a: 'Connect a bank account in your dashboard and withdraw at any time. Transfers usually arrive in 2–5 business days.' },
  { q: 'Can I raise money for someone else?', a: 'Yes. You can invite the beneficiary to withdraw funds directly to their own account.' },
  { q: 'How do I know a fundraiser is legitimate?', a: 'Organizers verify their identity before withdrawing, and our trust team reviews reported fundraisers. Look for the Verified badge.' },
  { q: 'Are donations tax-deductible?', a: 'Donations to verified nonprofits are tax-deductible in most countries. Personal fundraisers are generally treated as gifts.' },
];

export default async function HomePage() {
  const [close, trending] = await Promise.all([
    api.campaigns({ sort: 'close', pageSize: 6 }),
    api.campaigns({ sort: 'trending', pageSize: 4 }),
  ]);

  return (
    <>
      <Hero variant={HERO_VARIANT} featured={trending.items[0]} strip={trending.items} />

      <section className="py-[clamp(64px,9vw,112px)]">
        <Reveal className="container flex flex-col gap-8">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="h-section">Fundraisers that need you now</h2>
              <p className="text-[17px] text-muted">Verified causes, close to their goals.</p>
            </div>
            <Link href="/explore?sort=close" className="flex items-center gap-1.5 font-extrabold">See all fundraisers <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
            {close.items.map((c) => <CampaignCard key={c.id} c={c} />)}
          </div>
        </Reveal>
      </section>

      <section id="categories" className="bg-cream py-[clamp(56px,8vw,96px)]">
        <Reveal className="container flex flex-col gap-8" stagger={0.04}>
          <h2 data-reveal className="h-section text-center">Browse by cause</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3.5">
            {CATEGORIES.map(({ key, label, icon: Icon }) => (
              <Link key={key} href={`/explore?category=${key}`} data-reveal
                className="flex items-center gap-3.5 rounded-2xl border border-transparent bg-white p-5 text-ink transition-colors hover:border-brand hover:no-underline">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon className="h-[22px] w-[22px]" /></span>
                <span className="text-base font-extrabold">{label}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      <section id="how-it-works" className="scroll-mt-20 py-[clamp(64px,9vw,112px)]">
        <Reveal className="container flex flex-col gap-10">
          <div data-reveal className="flex flex-col items-center gap-2 text-center">
            <h2 className="h-section">Fundraising in four steps</h2>
            <p className="text-[17px] text-muted">Most fundraisers are live in under ten minutes.</p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-7">
            {STEPS.map((s) => (
              <div key={s.n} data-reveal className="flex flex-col gap-3">
                <div className="text-[56px] font-black leading-none tracking-[-0.04em] text-brand">{s.n}</div>
                <div className="text-xl font-black">{s.t}</div>
                <p className="text-[15px] leading-relaxed text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="pb-[clamp(64px,9vw,112px)]">
        <Reveal className="container grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
          {WHY.map(({ icon: Icon, t, d }) => (
            <div key={t} data-reveal className="flex flex-col gap-3.5 rounded-[20px] bg-cream p-8">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-full bg-white text-brand"><Icon className="h-6 w-6" /></span>
              <h3 className="text-[21px] font-black">{t}</h3>
              <p className="text-[15px] leading-relaxed text-body">{d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="bg-brand py-[clamp(48px,6vw,72px)] text-white">
        <div className="container grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-7 text-center">
          {STATS.map((s) => (
            <div key={s.l}>
              <CountUp value={s.v} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals} className="block text-[clamp(40px,5vw,56px)] font-black leading-none tracking-[-0.03em]" />
              <div className="mt-2 text-base font-bold">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="stories" className="py-[clamp(64px,9vw,112px)]">
        <Reveal className="container flex flex-wrap items-center gap-12">
          <div data-reveal className="h-[460px] flex-[1_1_420px] overflow-hidden rounded-3xl"><Cover alt="Success story" label="Success story photo" /></div>
          <div data-reveal className="flex flex-[1_1_380px] flex-col gap-[18px]">
            <div className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-brand">Success story</div>
            <blockquote className="text-pretty text-[clamp(26px,3vw,36px)] font-black leading-tight">
              &ldquo;We needed $80,000 for Leo&apos;s treatment. 2,300 strangers made it happen in 19 days.&rdquo;
            </blockquote>
            <p className="text-base leading-relaxed text-body">Carla shared her son&apos;s story with friends and family. Within a week, it had reached supporters in 31 countries. Leo finished his last round of therapy in March.</p>
            <div className="flex flex-wrap gap-8">
              {[['$112,400', 'raised'], ['2,318', 'supporters'], ['19 days', 'to goal']].map(([v, l]) => (
                <div key={l}><div className="text-[26px] font-black">{v}</div><div className="text-sm text-muted">{l}</div></div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="bg-cream py-[clamp(56px,8vw,96px)]">
        <Reveal className="container flex flex-col gap-8">
          <h2 data-reveal className="h-section text-center">From our community</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-5">
            {TESTIMONIALS.map((t) => (
              <figure key={t.n} data-reveal className="flex flex-col gap-5 rounded-[20px] bg-white p-7">
                <blockquote className="flex-1 text-[17px] font-semibold leading-relaxed">&ldquo;{t.q}&rdquo;</blockquote>
                <figcaption className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft font-black text-brand">{t.n[0]}</span>
                  <div><div className="font-extrabold">{t.n}</div><div className="text-[13px] text-muted">{t.r}</div></div>
                </figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </section>

      <section id="nonprofits" className="py-[clamp(64px,9vw,112px)]">
        <Reveal className="container flex flex-col gap-8">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="h-section">Featured nonprofits</h2>
            <p className="text-[15px] text-muted">Every nonprofit is verified before it can receive donations.</p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
            {NONPROFITS.map((n) => (
              <div key={n.n} data-reveal className="flex flex-col gap-3.5 rounded-2xl border border-line p-[22px]">
                <div className="h-14 w-14 overflow-hidden rounded-xl"><Cover alt={`${n.n} logo`} /></div>
                <div><div className="text-[17px] font-black">{n.n}</div><div className="mt-1 text-sm text-muted">{n.d}</div></div>
                <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-success"><BadgeCheck className="h-4 w-4" />Verified nonprofit</div>
                <Link href={`/explore?q=${encodeURIComponent(n.q)}`} className="btn-outline py-2.5 text-sm hover:no-underline">Donate</Link>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="pb-[clamp(64px,9vw,112px)]">
        <Reveal className="mx-auto flex max-w-[820px] flex-col gap-6 px-6" stagger={0.05}>
          <h2 data-reveal className="h-section text-center">Questions, answered</h2>
          <Faq items={FAQS} />
        </Reveal>
      </section>

      <section className="pb-[clamp(64px,9vw,112px)]">
        <Reveal className="container"><Newsletter /></Reveal>
      </section>
    </>
  );
}
