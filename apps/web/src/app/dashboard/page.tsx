'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { api, ApiError, tokens } from '@/lib/api';
import { compact, daysLeftLabel, money, shortDate, timeAgo } from '@/lib/format';
import type { Campaign, MyDonation, PublicDonation, User } from '@/lib/types';
import { gsap, useGSAP } from '@/lib/gsap';
import { Cover } from '@/components/campaign/Cover';
import { ProgressBar } from '@/components/campaign/ProgressBar';
import { ShareActions } from '@/components/campaign/ShareActions';
import { SITE_URL } from '@/lib/config';

type Tab = 'overview' | 'fundraisers' | 'donations';
const TABS: [Tab, string][] = [['overview', 'Overview'], ['fundraisers', 'My fundraisers'], ['donations', 'Donations made']];

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [me, setMe] = useState<User | null>(null);
  const [mine, setMine] = useState<Campaign[]>([]);
  const [gifts, setGifts] = useState<MyDonation[]>([]);
  const [recent, setRecent] = useState<PublicDonation[]>([]);
  const [daily, setDaily] = useState<{ date: string; amountCents: number }[]>([]);
  const chart = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const [u, m, g] = await Promise.all([api.me(), api.myCampaigns(), api.myDonations()]);
        setMe(u); setMine(m); setGifts(g);
        const active = m.find((c) => c.status === 'ACTIVE');
        if (active) {
          const [r, d] = await Promise.all([api.campaignDonations(active.id), api.campaignDaily(active.id)]);
          setRecent(r.slice(0, 5)); setDaily(d);
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) { tokens.clear(); router.replace('/auth?next=/dashboard'); }
      }
    })();
  }, [router]);

  useGSAP(() => {
    if (!chart.current) return;
    gsap.from(chart.current.children, { scaleY: 0, transformOrigin: 'bottom', duration: 0.7, ease: 'power3.out', stagger: 0.03 });
  }, { dependencies: [daily, tab] });

  const active = mine.find((c) => c.status === 'ACTIVE');
  const max = Math.max(1, ...daily.map((d) => d.amountCents));
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  if (!me) return <div className="container py-16 text-muted">Loading…</div>;

  return (
    <div className="min-h-[80vh] bg-cream pb-24 pt-8">
      <div className="container flex flex-wrap items-start gap-7">
        <aside className="flex max-w-full flex-[1_1_220px] flex-col gap-4">
          <div className="flex items-center gap-3 p-1">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-lg font-black text-brand">{me.name[0]}</span>
            <div><div className="font-black">{me.name}</div><div className="text-[13px] text-muted">Member since {new Date(me.createdAt).getFullYear()}</div></div>
          </div>
          <nav className="flex flex-wrap gap-1 md:flex-col">
            {TABS.map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={clsx('whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-[15px] font-extrabold', tab === k ? 'bg-white text-brand' : 'text-ink hover:bg-white/60')}>
                {l}
              </button>
            ))}
          </nav>
          <Link href="/create" className="btn-primary py-3 hover:no-underline">New fundraiser</Link>
          <button onClick={() => { api.logout(); router.push('/'); }} className="text-left text-sm font-bold text-muted hover:text-ink">Sign out</button>
        </aside>

        <div className="flex min-w-0 flex-[4_1_560px] flex-col gap-5">
          {tab === 'overview' && (
            <>
              <h1 className="text-[32px] font-black tracking-tight">{greeting}, {me.name.split(' ')[0]}</h1>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {[
                  ['Total raised', money(me.stats?.raisedCents ?? 0)],
                  ['Supporters', compact(me.stats?.supporters ?? 0)],
                  ['Shares', compact(me.stats?.shares ?? 0)],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-[18px] bg-white p-5">
                    <div className="text-sm font-bold text-muted">{l}</div>
                    <div className="mt-1.5 text-[30px] font-black tracking-tight">{v}</div>
                  </div>
                ))}
              </div>

              {active ? (
                <>
                  <div className="flex flex-col gap-4 rounded-[18px] bg-white p-[22px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-black">Donations, last 14 days</h2>
                      <span className="text-[13px] font-bold text-muted">{active.title}</span>
                    </div>
                    <div ref={chart} className="flex h-40 items-end gap-1.5">
                      {daily.map((d, i) => (
                        <div key={d.date} title={`${d.date}: ${money(d.amountCents)}`}
                          className={clsx('flex-1 rounded-t-md rounded-b-sm', i === daily.length - 1 ? 'bg-brand' : 'bg-[#FFC2DF]')}
                          style={{ height: `${Math.max(3, (d.amountCents / max) * 100)}%` }} />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 rounded-[18px] bg-white p-[22px]">
                    <div className="h-[100px] w-[140px] shrink-0 overflow-hidden rounded-xl"><Cover src={active.coverUrl} alt={active.title} /></div>
                    <div className="flex flex-[1_1_260px] flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-extrabold text-green-700">Active</span>
                        <span className="text-[13px] font-bold text-muted">{daysLeftLabel(active.daysLeft)}</span>
                      </div>
                      <div className="text-lg font-black">{active.title}</div>
                      <ProgressBar pct={active.pct} />
                      <div className="text-sm"><b>{money(active.raisedCents)}</b> <span className="text-muted">of {money(active.goalCents)} · {compact(active.supporterCount)} supporters</span></div>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-[260px]">
                      <Link href={`/campaigns/${active.slug}`} className="btn-outline py-2.5 text-sm hover:no-underline">View</Link>
                      <ShareActions variant="copy" campaignId={active.id} url={`${SITE_URL}/campaigns/${active.slug}`} title={active.title} />
                    </div>
                  </div>

                  <div className="rounded-[18px] bg-white p-[22px]">
                    <h2 className="mb-1.5 text-lg font-black">Recent donations</h2>
                    {recent.map((d) => (
                      <div key={d.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft font-black text-brand">{d.donorName[0]}</span>
                        <div className="min-w-0 flex-1"><div className="font-extrabold">{d.donorName}</div><div className="text-[13px] text-muted">{timeAgo(d.createdAt)}</div></div>
                        <div className="font-black">{money(d.amountCents)}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-start gap-3 rounded-[18px] bg-white p-8">
                  <h2 className="text-xl font-black">You don&apos;t have an active fundraiser yet</h2>
                  <Link href="/create" className="btn-primary hover:no-underline">Start a fundraiser</Link>
                </div>
              )}
            </>
          )}

          {tab === 'fundraisers' && (
            <>
              <h1 className="text-[32px] font-black tracking-tight">My fundraisers</h1>
              <div className="overflow-hidden rounded-[18px] bg-white">
                {mine.length === 0 && <p className="p-6 text-muted">No fundraisers yet.</p>}
                {mine.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center gap-4 border-b border-line px-[22px] py-[18px] last:border-0">
                    <div className="flex-[2_1_240px]"><div className="font-black">{m.title}</div><div className="mt-0.5 text-[13px] text-muted">{daysLeftLabel(m.daysLeft)} · {compact(m.supporterCount)} supporters</div></div>
                    <span className={clsx('rounded-full px-2.5 py-1 text-xs font-extrabold', m.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700')}>
                      {m.status[0] + m.status.slice(1).toLowerCase()}
                    </span>
                    <div className="flex flex-[1_1_160px] flex-col gap-1.5">
                      <ProgressBar pct={m.pct} />
                      <div className="text-[13px]"><b>{money(m.raisedCents)}</b> <span className="text-muted">of {money(m.goalCents)}</span></div>
                    </div>
                    <Link href={`/campaigns/${m.slug}`} className="btn-outline px-4 py-2 text-sm hover:no-underline">View</Link>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'donations' && (
            <>
              <h1 className="text-[32px] font-black tracking-tight">Donations you&apos;ve made</h1>
              <div className="overflow-hidden rounded-[18px] bg-white">
                {gifts.length === 0 && <p className="p-6 text-muted">No donations yet.</p>}
                {gifts.map((g) => (
                  <Link key={g.id} href={`/campaigns/${g.campaign.slug}`} className="flex items-center gap-4 border-b border-line px-[22px] py-4 text-ink last:border-0 hover:bg-cream hover:no-underline">
                    <div className="min-w-0 flex-1"><div className="font-extrabold">{g.campaign.title}</div><div className="text-[13px] text-muted">{shortDate(g.createdAt)} · Receipt sent</div></div>
                    <div className="font-black">{money(g.amountCents)}</div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
