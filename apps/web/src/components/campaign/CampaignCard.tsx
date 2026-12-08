import Link from 'next/link';
import type { Campaign } from '@/lib/types';
import { categoryLabel } from '@/lib/categories';
import { compact, daysLeftLabel, money } from '@/lib/format';
import { Cover } from './Cover';
import { ProgressBar } from './ProgressBar';

export function CampaignCard({ c, showOrganizer = false }: { c: Campaign; showOrganizer?: boolean }) {
  return (
    <Link
      href={`/campaigns/${c.slug}`}
      data-reveal
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-ink transition-shadow hover:no-underline hover:shadow-card"
    >
      <div className="relative h-[200px] overflow-hidden">
        <Cover src={c.coverUrl} alt={c.title} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-[18px]">
        <div className="flex justify-between gap-2 text-[13px] font-bold text-muted">
          <span>{categoryLabel(c.category)}</span><span className="truncate">{c.location}</span>
        </div>
        <h3 className="text-lg font-black leading-tight">{c.title}</h3>
        {showOrganizer ? (
          <p className="flex-1 text-[13px] text-muted">by {c.organizer?.name}</p>
        ) : (
          <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-muted">{c.summary}</p>
        )}
        <ProgressBar pct={c.pct} />
        <div className="flex justify-between text-sm">
          <span><b>{money(c.raisedCents)}</b> <span className="text-muted">of {money(c.goalCents)}</span></span>
          <span className="font-bold text-muted">{showOrganizer ? daysLeftLabel(c.daysLeft) : `${compact(c.supporterCount)} supporters`}</span>
        </div>
      </div>
    </Link>
  );
}

export function CampaignRow({ c }: { c: Campaign }) {
  return (
    <article data-reveal className="flex flex-wrap overflow-hidden rounded-2xl bg-white">
      <Link href={`/campaigns/${c.slug}`} className="relative h-[150px] min-w-[200px] flex-[0_1_240px]">
        <Cover src={c.coverUrl} alt={c.title} />
      </Link>
      <Link href={`/campaigns/${c.slug}`} className="flex flex-[1_1_320px] flex-col gap-2 px-5 py-[18px] text-ink hover:no-underline">
        <div className="text-xs font-bold text-muted">{categoryLabel(c.category)} · {c.location} · by {c.organizer?.name}</div>
        <h3 className="text-lg font-black">{c.title}</h3>
        <p className="text-sm leading-relaxed text-muted">{c.summary}</p>
      </Link>
      <div className="flex flex-[0_1_220px] flex-col justify-center gap-2 border-l border-line px-5 py-[18px]">
        <div className="text-xl font-black">{money(c.raisedCents)}</div>
        <div className="text-[13px] text-muted">of {money(c.goalCents)} · {compact(c.supporterCount)} supporters</div>
        <ProgressBar pct={c.pct} />
        <Link href={`/campaigns/${c.slug}/donate`} className="btn-primary mt-1 py-2 text-sm hover:no-underline">Donate</Link>
      </div>
    </article>
  );
}
