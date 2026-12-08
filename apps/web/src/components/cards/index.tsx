import Link from 'next/link';
import { CalendarClock, MapPin, Users } from 'lucide-react';
import { Cover } from '@/components/campaign/Cover';
import { DemoBadge, Progress, StatusBadge, Tag, VerificationBadge } from '@/components/ui';
import { categoryLabel } from '@/lib/categories';
import { compact, daysLeftLabel, daysUntil, decimal, humanize, money, shortDate } from '@/lib/format';

const shell = 'group flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-ink transition-shadow hover:no-underline hover:shadow-card';

export function CampaignCard({ c }: { c: any }) {
  return (
    <Link href={`/campaigns/${c.slug}`} className={shell}>
      <div className="relative h-44 overflow-hidden"><Cover src={c.coverUrl} alt={c.title} kind="fundraising" label={categoryLabel(c.category)} />
        <div className="absolute left-3 top-3 flex gap-1.5"><DemoBadge show={c.isDemo} /></div></div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-muted"><span className="truncate">{c.location}</span><VerificationBadge status={c.verificationStatus} compact /></div>
        <h3 className="line-clamp-2 text-lg font-black leading-tight">{c.title}</h3>
        <p className="line-clamp-2 flex-1 text-sm text-muted">{c.summary}</p>
        <Progress pct={c.pct ?? (c.goalCents ? Math.floor((c.raisedCents * 100) / c.goalCents) : 0)} />
        <div className="flex justify-between text-sm">
          <span><b>{money(c.raisedCents, c.currency)}</b> <span className="text-muted">of {money(c.goalCents, c.currency)}</span></span>
          {c.supporterCount != null && <span className="font-bold text-muted">{compact(c.supporterCount)} donors</span>}
        </div>
        {c.daysLeft !== undefined && <p className="text-xs font-bold text-muted">{daysLeftLabel(c.daysLeft)}</p>}
      </div>
    </Link>
  );
}

export function InnovationCard({ i }: { i: any }) {
  return (
    <Link href={`/innovations/${i.slug}`} className={shell}>
      <div className="relative h-36 overflow-hidden"><Cover src={i.coverUrl} alt={i.title} kind="innovation" label={humanize(i.category)} />
        <div className="absolute left-3 top-3 flex gap-1.5"><DemoBadge show={i.isDemo} /></div></div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1.5"><StatusBadge status="IN_PROGRESS" label={humanize(i.stage)} />{i.country && <Tag>{i.country}</Tag>}</div>
        <h3 className="line-clamp-2 text-lg font-black leading-tight">{i.title}</h3>
        <p className="line-clamp-3 flex-1 text-sm text-muted">{i.summary}</p>
        {i.supportNeeded?.length > 0 && <p className="text-xs font-bold text-muted">Looking for: {i.supportNeeded.slice(0, 3).map(humanize).join(', ')}</p>}
        {i.followerCount != null && <p className="text-xs text-muted">{i.followerCount} followers · {i.supportCount ?? 0} supporters</p>}
      </div>
    </Link>
  );
}

export function ProjectCard({ p }: { p: any }) {
  const f = p.funding;
  return (
    <Link href={`/projects/${p.slug}`} className={shell}>
      <div className="relative h-36 overflow-hidden"><Cover src={p.coverUrl} alt={p.title} kind="project" label={humanize(p.category)} />
        <div className="absolute left-3 top-3 flex gap-1.5"><DemoBadge show={p.isDemo} /></div></div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5"><StatusBadge status="IN_PROGRESS" label={humanize(p.stage)} />{f && <StatusBadge status={f.fundingStatus} />}</div>
        <h3 className="line-clamp-2 text-lg font-black leading-tight">{p.title}</h3>
        <p className="line-clamp-2 flex-1 text-sm text-muted">{p.summary}</p>
        <p className="flex items-center gap-1 text-xs font-bold text-muted"><MapPin className="h-3.5 w-3.5" />{p.location ?? p.country}{p.organization && <> · {p.organization.name}</>}</p>
        {f && f.fundingStatus !== 'BUDGET_NOT_SET' && (
          <>
            <Progress pct={f.pct} />
            <p className="text-sm"><b>{decimal(f.received, p.currency)}</b> <span className="text-muted">of {decimal(f.totalBudget, p.currency)} budget</span></p>
          </>
        )}
      </div>
    </Link>
  );
}

export function OpportunityCard({ o }: { o: any }) {
  const d = daysUntil(o.deadline);
  return (
    <Link href={`/opportunities/${o.slug}`} className={`${shell} p-5`}>
      <div className="flex flex-wrap items-center gap-1.5"><StatusBadge status="PENDING" label={humanize(o.type)} /><DemoBadge show={o.isDemo} />{o.verificationStatus === 'VERIFIED' && <VerificationBadge status="VERIFIED" />}</div>
      <h3 className="mt-3 line-clamp-2 text-lg font-black leading-tight">{o.title}</h3>
      <p className="mt-1 text-sm font-bold text-muted">{o.providerName}</p>
      {(o.amountMin || o.amountMax || o.benefit) && <p className="mt-3 text-sm">{o.amountMax ? <b>{o.amountMin ? `${decimal(o.amountMin, o.currency)} – ` : 'Up to '}{decimal(o.amountMax, o.currency)}</b> : o.benefit}</p>}
      <p className={`mt-auto flex items-center gap-1 pt-4 text-xs font-extrabold ${d !== null && d >= 0 && d <= 10 ? 'text-error' : 'text-muted'}`}>
        <CalendarClock className="h-3.5 w-3.5" />{o.deadline ? (d! < 0 ? `Closed ${shortDate(o.deadline)}` : `Deadline ${shortDate(o.deadline)} · ${d} day${d === 1 ? '' : 's'} left`) : 'Rolling deadline'}
      </p>
    </Link>
  );
}

export function ProviderCard({ p }: { p: any }) {
  return (
    <Link href={`/providers/${p.slug}`} className={`${shell} p-5`}>
      <div className="flex flex-wrap items-center gap-1.5"><VerificationBadge status={p.verificationStatus} />{p.isMentor && <StatusBadge status="SHORTLISTED" label="Mentor" />}<DemoBadge show={p.isDemo} /></div>
      <h3 className="mt-3 text-lg font-black leading-tight">{p.displayName}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{p.headline}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{p.categories?.slice(0, 3).map((c: string) => <Tag key={c}>{humanize(c)}</Tag>)}</div>
      <p className="mt-auto pt-4 text-xs font-bold text-muted">{p.country}{p.availability && ` · ${humanize(p.availability)}`}</p>
    </Link>
  );
}

export function OrgCard({ o }: { o: any }) {
  return (
    <Link href={`/organizations/${o.slug}`} className={`${shell} p-5`}>
      <div className="flex items-center gap-3">
        {o.logoUrl ? <img src={o.logoUrl} alt="" className="h-11 w-11 rounded-xl object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-lg font-black">{o.name[0]}</span>}
        <div className="min-w-0"><h3 className="truncate font-black">{o.name}</h3><p className="text-xs font-bold text-muted">{humanize(o.type)} · {o.country}</p></div>
      </div>
      {o.mission && <p className="mt-3 line-clamp-3 text-sm text-muted">{o.mission}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4"><VerificationBadge status={o.verificationStatus} /><DemoBadge show={o.isDemo} />
        {o._count && <span className="flex items-center gap-1 text-xs text-muted"><Users className="h-3.5 w-3.5" />{o._count.members}</span>}</div>
    </Link>
  );
}

export function Grid({ children, cols = 3 }: { children: React.ReactNode; cols?: 2 | 3 | 4 }) {
  const c = { 2: 'md:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[cols];
  return <div className={`grid gap-5 ${c}`}>{children}</div>;
}
