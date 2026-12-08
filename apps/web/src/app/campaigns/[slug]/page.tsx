import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BadgeCheck, ChevronLeft, MapPin, Play, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { SITE_URL } from '@/lib/config';
import { categoryLabel } from '@/lib/categories';
import { compact, daysLeftLabel, money, timeAgo } from '@/lib/format';
import type { Campaign } from '@/lib/types';
import { Cover } from '@/components/campaign/Cover';
import { ProgressBar } from '@/components/campaign/ProgressBar';
import { ShareActions } from '@/components/campaign/ShareActions';
import { Reveal } from '@/components/motion/Reveal';

async function load(slug: string): Promise<Campaign> {
  try { return await api.campaign(slug); } catch (e) { if (e instanceof ApiError && e.status === 404) notFound(); throw e; }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await load(params.slug);
  return { title: c.title, description: c.summary, openGraph: { title: c.title, description: c.summary, images: c.coverUrl ? [c.coverUrl] : [] } };
}

export default async function CampaignPage({ params }: { params: { slug: string } }) {
  const c = await load(params.slug);
  const donations = await api.campaignDonations(c.id);
  const url = `${SITE_URL}/campaigns/${c.slug}`;
  const gallery = c.gallery.length ? c.gallery : [null, null, null];

  return (
    <div className="pb-24 pt-7">
      <Reveal immediate className="container flex flex-col gap-6" stagger={0.06}>
        <Link data-reveal href="/explore" className="flex items-center gap-1.5 text-sm font-bold text-muted">
          <ChevronLeft className="h-4 w-4" />All fundraisers · {categoryLabel(c.category)}
        </Link>
        <h1 data-reveal className="max-w-[900px] text-balance text-[clamp(30px,4.4vw,48px)] font-black leading-[1.08] tracking-tight">{c.title}</h1>

        <div className="flex flex-wrap items-start gap-10">
          <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-7">
            <div data-reveal className="h-[clamp(240px,40vw,480px)] overflow-hidden rounded-[20px]">
              <Cover src={c.coverUrl} alt={c.title} label="Campaign cover" />
            </div>

            <div data-reveal className="flex flex-wrap items-center gap-3.5 border-b border-line pb-6">
              <span className="grid h-[52px] w-[52px] shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft text-lg font-black text-brand">
                {c.organizer?.avatarUrl ? <img src={c.organizer.avatarUrl} alt="" className="h-full w-full object-cover" /> : c.organizer?.name[0]}
              </span>
              <div className="min-w-[200px] flex-1">
                <div className="flex items-center gap-1.5 text-base font-extrabold">
                  {c.organizer?.name}
                  {c.verified && <span className="flex items-center gap-1 text-[13px] text-success"><BadgeCheck className="h-4 w-4" />Verified</span>}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" />{c.location} · Organizer</div>
              </div>
            </div>

            <section data-reveal className="flex flex-col gap-4">
              <h2 className="text-2xl font-black">The story</h2>
              {c.story.split(/\n{2,}/).map((p, i) => <p key={i} className="text-pretty text-[17px] leading-[1.7] text-neutral-800">{p}</p>)}
            </section>

            <section data-reveal className="flex flex-col gap-3.5">
              <h2 className="text-2xl font-black">Photos</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
                {gallery.map((src, i) => <div key={i} className="h-[170px] overflow-hidden rounded-[14px]"><Cover src={src} alt={`Photo ${i + 1}`} /></div>)}
              </div>
            </section>

            <section data-reveal className="flex flex-col gap-3.5">
              <h2 className="text-2xl font-black">Video update</h2>
              {c.videoUrl ? (
                <video src={c.videoUrl} controls className="aspect-video w-full rounded-[18px] bg-ink" />
              ) : (
                <div className="relative aspect-video overflow-hidden rounded-[18px]">
                  <Cover alt="Video thumbnail" label="Video" />
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-white shadow-float"><Play className="ml-1 h-6 w-6 fill-brand text-brand" /></span>
                  </span>
                </div>
              )}
            </section>

            <section data-reveal className="flex flex-col gap-1.5">
              <h2 className="mb-2 text-2xl font-black">Words of support</h2>
              {donations.map((d) => (
                <div key={d.id} className="flex gap-3 border-b border-line py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft font-black text-brand">{d.donorName[0]}</span>
                  <div>
                    <div className="text-[15px]"><b>{d.donorName}</b> <span className="text-muted">donated</span> <b>{money(d.amountCents)}</b> <span className="text-[13px] text-muted">· {timeAgo(d.createdAt)}</span></div>
                    {d.message && <p className="mt-0.5 text-[15px] text-body">{d.message}</p>}
                  </div>
                </div>
              ))}
            </section>
          </div>

          <aside data-reveal className="sticky top-[90px] flex flex-[1_1_320px] flex-col gap-4">
            <div className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-white p-6 shadow-float">
              <div><span className="text-[30px] font-black tracking-tight">{money(c.raisedCents)}</span> <span className="font-bold text-muted">raised of {money(c.goalCents)}</span></div>
              <ProgressBar pct={c.pct} thick />
              <div className="flex justify-between text-sm font-bold text-body">
                <span>{compact(c.supporterCount)} supporters</span><span>{c.pct}% · {daysLeftLabel(c.daysLeft)}</span>
              </div>
              <Link href={`/campaigns/${c.slug}/donate`} className="btn-primary py-4 text-[17px] font-black hover:no-underline">Donate now</Link>
              <ShareActions campaignId={c.id} url={url} title={c.title} />
            </div>
            <p className="flex items-start gap-2.5 px-2 text-[13px] leading-normal text-muted">
              <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-success" />
              Donations are protected by our giving guarantee. Full refund if something isn&apos;t right.
            </p>
          </aside>
        </div>
      </Reveal>
    </div>
  );
}
