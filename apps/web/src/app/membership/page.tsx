'use client';

import Link from 'next/link';
import { useState } from 'react';
import clsx from 'clsx';
import { BadgeCheck, Handshake, LayoutDashboard, Megaphone, Sparkles, Wrench } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Grid, OrgCard } from '@/components/cards';
import { ErrorState, Loading } from '@/components/ui';
import { Photo } from '@/components/ui/Photo';
import { BrandBand, CtaCard, IconItem, SectionHead } from '@/components/marketing';
import { humanize, money } from '@/lib/format';
import { BRAND } from '@/lib/config';

const ROWS = [
  { title: 'Tools for organizations', body: 'Team roles, organization fundraisers and projects, finance access for your treasurer, and partnership tracking.', slot: 'membership-tools' },
  { title: 'Help from facilitators', body: 'Facilitators review partner requests, suggest providers and make introductions so you spend less time searching.', slot: 'membership-facilitation' },
  { title: 'A platform that stays free for supporters', body: 'Donors, volunteers and followers never pay to use the platform. Plans from organizations and providers help keep it that way.', slot: 'membership-free' },
];

export default function Membership() {
  const plans = useApi<any[]>('/plans');
  const orgs = useApi<{ items: any[] }>('/organizations?pageSize=8');
  const [pick, setPick] = useState<string | null>(null);
  const chosen = plans.data?.find((p) => p.id === pick) ?? plans.data?.[0];
  return (
    <>
      <section className="bg-sand">
        <div className="container py-14 text-center md:py-20">
          <h1 className="text-[clamp(34px,5vw,54px)] font-semibold tracking-tight">Become a member</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-body">Supporters never pay to use {BRAND}. Organizations and providers can choose a plan for extra tools.</p>
          <div className="mx-auto mt-10 max-w-lg rounded-lg bg-white p-6 text-left shadow-card md:p-8">
            <p className="font-semibold">Choose a plan</p>
            {plans.loading ? <Loading /> : plans.error ? <ErrorState error={plans.error} onRetry={plans.reload} /> : (
              <>
                <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Plans">
                  {plans.data?.map((p) => (
                    <button key={p.id} role="radio" aria-checked={chosen?.id === p.id} onClick={() => setPick(p.id)}
                      className={clsx('flex items-center justify-between rounded-md border px-4 py-3 text-left text-sm', chosen?.id === p.id ? 'border-brand bg-brand-soft' : 'border-line hover:border-ink')}>
                      <span><b className="font-semibold">{p.name}</b> <span className="text-muted">· for {humanize(p.audience).toLowerCase()}s</span></span>
                      <span className="font-semibold">{p.priceCents === 0 ? 'Free' : `${money(p.priceCents, p.currency, { exact: true })}/${p.interval === 'YEAR' ? 'yr' : 'mo'}`}</span>
                    </button>
                  ))}
                </div>
                {chosen && (chosen.features?.length ?? 0) > 0 && <ul className="mt-4 space-y-1 text-sm text-body">{chosen.features.slice(0, 4).map((f: string) => <li key={f} className="flex gap-2"><BadgeCheck className="h-4 w-4 shrink-0 text-success" />{f}</li>)}</ul>}
                {chosen && <Link href={chosen.priceCents === 0 ? '/auth?mode=register' : '/contact?topic=membership#form'} className="btn-primary mt-5 w-full hover:no-underline">{chosen.priceCents === 0 ? 'Join for free' : 'Talk to us about this plan'}</Link>}
                <p className="mt-3 text-xs text-muted">Paid plans are arranged with our team; online plan checkout is not available yet. <Link href="/pricing">Full pricing ›</Link></p>
              </>
            )}
          </div>
        </div>
        <Photo slot="membership-hero" alt="" className="h-48 w-full md:h-72" />
      </section>

      <section className="container py-16 md:py-24">
        <h2 className="h-section">Organizations on {BRAND}</h2>
        <p className="mb-8 mt-2 text-body">NGOs, schools, companies and funders already working here.</p>
        {orgs.data ? <Grid cols={4}>{orgs.data.items.map((o) => <OrgCard key={o.id} o={o} />)}</Grid> : <Loading />}
      </section>

      <div className="container pt-4"><SectionHead title="What your membership supports" className="mb-4" /></div>
      {ROWS.map((r, i) => (
        <section key={r.title} className={i % 2 ? 'bg-sand' : ''}>
          <div className={clsx('container grid items-center gap-10 py-14 md:grid-cols-2', i % 2 && 'md:[&>*:first-child]:order-2')}>
            <div><h3 className="text-2xl font-semibold">{r.title}</h3><p className="mt-3 max-w-md text-body">{r.body}</p></div>
            <Photo slot={r.slot} alt="" className="aspect-[4/3] w-full rounded-lg" />
          </div>
        </section>
      ))}

      <BrandBand title="What members get" body="Plan details are set by the operator; see each plan for exactly what it includes.">
        <div className="grid gap-5 md:grid-cols-3">
          <IconItem icon={LayoutDashboard} title="Team tools" body="Roles, shared dashboards and finance access." card="white" />
          <IconItem icon={Handshake} title="Partnerships" body="Structured partnership requests with history." card="white" />
          <IconItem icon={Megaphone} title="Opportunities" body="Verified organizations can publish their own programmes." card="white" />
        </div>
      </BrandBand>

      <section className="container grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <Photo slot="membership-change" alt="" className="aspect-video rounded-lg" />
        <div>
          <h2 className="h-section">You can help change the world</h2>
          <p className="mt-3 text-body">Every plan, donation and introduction moves a good idea a little closer to done.</p>
          <div className="mt-6 flex gap-3"><Link href="/stories" className="btn-ghost px-4 py-2.5 text-sm hover:no-underline"><Sparkles className="h-4 w-4" />Read stories</Link></div>
        </div>
      </section>

      <CtaCard title="Need something custom?" body="Foundations and companies with larger programmes can talk to us about a tailored setup." href="/contact?topic=membership#form" label="Talk to us" slot="membership-cta" icon={Wrench} />
    </>
  );
}
