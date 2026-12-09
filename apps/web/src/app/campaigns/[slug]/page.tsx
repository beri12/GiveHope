'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CalendarDays, MapPin, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { Cover } from '@/components/campaign/Cover';
import { CampaignCard, Grid } from '@/components/cards';
import { Avatar, Card, DemoBadge, ErrorState, Loading, Progress, StatusBadge, Tabs, VerificationBadge } from '@/components/ui';
import { Comments, FollowButton, ReportButton, ShareButtons } from '@/components/social';
import { categoryLabel } from '@/lib/categories';
import { daysLeftLabel, money, shortDate, timeAgo } from '@/lib/format';

export default function CampaignPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: c, error, loading, reload } = useApi<any>(`/campaigns/${slug}`);
  const donations = useApi<any[]>(c ? `/campaigns/${c.id}/donations` : null);
  const updates = useApi<any[]>(c ? `/campaigns/${c.id}/updates` : null);
  const related = useApi<any[]>(c ? `/campaigns/${slug}/related` : null);
  const [tab, setTab] = useState<'story' | 'updates' | 'donations' | 'comments'>('story');

  if (loading) return <Loading />;
  if (error) return <div className="container py-16"><ErrorState error={error.message.includes('not found') ? 'This fundraiser does not exist or is not public.' : error} onRetry={reload} /></div>;
  if (!c) return null;
  const accepting = c.status === 'ACTIVE';

  return (
    <div className="container py-10">
      {c.canManage && c.status !== 'ACTIVE' && (
        <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-800">
          Only you and moderators can see this page — status: <StatusBadge status={c.status} />. {c.moderationNote && <>Moderator note: “{c.moderationNote}”</>}
        </div>
      )}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2"><DemoBadge show={c.isDemo} /><VerificationBadge status={c.verificationStatus} /><span className="text-sm font-bold text-muted">{categoryLabel(c.category)}</span></div>
          <h1 className="text-[clamp(28px,4vw,42px)] font-black leading-tight tracking-tight">{c.title}</h1>
          <div className="mt-6 aspect-[16/9] overflow-hidden rounded-3xl"><Cover src={c.coverUrl} alt={c.title} label={categoryLabel(c.category)} /></div>
          {c.videoUrl && <p className="mt-3 text-sm"><a href={c.videoUrl} target="_blank" rel="noopener noreferrer" className="font-extrabold text-brand">Watch the campaign video ↗</a></p>}
          {c.gallery?.length > 0 && <div className="mt-3 grid grid-cols-4 gap-2">{c.gallery.map((g: string) => <img key={g} src={g} alt="" className="aspect-square rounded-xl object-cover" loading="lazy" />)}</div>}

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line pb-6 text-sm">
            <span className="flex items-center gap-2"><Avatar name={c.organizer?.name} src={c.organizer?.avatarUrl} size={36} /><span><b>{c.organizer?.name}</b> is organizing{c.beneficiaryName && <> for <b>{c.beneficiaryName}</b>{c.beneficiaryRelation && ` (${c.beneficiaryRelation})`}</>}</span></span>
            {c.organization && <Link href={`/organizations/${c.organization.slug}`} className="font-bold">{c.organization.name} <VerificationBadge status={c.organization.verificationStatus} compact /></Link>}
            <span className="flex items-center gap-1 text-muted"><MapPin className="h-4 w-4" />{c.location}</span>
            {c.publishedAt && <span className="flex items-center gap-1 text-muted"><CalendarDays className="h-4 w-4" />Published {shortDate(c.publishedAt)}</span>}
          </div>

          <div className="mt-6"><Tabs value={tab} onChange={setTab} items={[
            { value: 'story', label: 'Story' }, { value: 'updates', label: 'Updates', count: updates.data?.length },
            { value: 'donations', label: 'Donations', count: donations.data?.length }, { value: 'comments', label: 'Comments' },
          ]} /></div>
          <div className="py-6">
            {tab === 'story' && <div className="whitespace-pre-line text-lg leading-relaxed text-body">{c.story}</div>}
            {tab === 'updates' && (updates.data?.length ? (
              <ol className="space-y-6">{updates.data.map((u) => <li key={u.id} className="border-l-2 border-brand pl-4"><p className="text-xs font-bold text-muted">{shortDate(u.createdAt)}</p><h3 className="font-black">{u.title}</h3><p className="whitespace-pre-line text-body">{u.body}</p></li>)}</ol>
            ) : <p className="text-muted">No updates yet.</p>)}
            {tab === 'donations' && (donations.data?.length ? (
              <ul className="divide-y divide-line">{donations.data.map((d) => (
                <li key={d.id} className="flex gap-3 py-3"><Avatar name={d.donorName} size={32} /><div><p className="text-sm"><b>{d.donorName}</b> · {money(d.amountCents, c.currency)} <span className="text-muted">· {timeAgo(d.createdAt)}</span></p>{d.message && <p className="text-sm text-body">{d.message}</p>}</div></li>
              ))}</ul>
            ) : <p className="text-muted">No confirmed donations yet. Be the first.</p>)}
            {tab === 'comments' && <Comments subjectType="CAMPAIGN" subjectId={c.id} />}
          </div>
          <ReportButton subjectType="CAMPAIGN" subjectId={c.id} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6 shadow-card">
            <p><span className="text-3xl font-black">{money(c.raisedCents, c.currency)}</span> <span className="text-muted">raised of {money(c.goalCents, c.currency)}</span></p>
            <Progress pct={c.pct} className="mt-3 h-2.5" />
            <div className="mt-3 flex justify-between text-sm font-bold text-muted"><span>{c.supporterCount} donors · {c.pct}%</span><span>{daysLeftLabel(c.daysLeft)}</span></div>
            {c.isDemo && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-800">Demo campaign: the totals above are fictional sample data.</p>}
            {accepting ? <Link href={`/campaigns/${c.slug}/donate`} className="btn-primary mt-5 w-full hover:no-underline">Donate now</Link>
              : <p className="mt-5 rounded-xl bg-surface p-3 text-center text-sm font-bold text-muted">This fundraiser is not accepting donations.</p>}
            <div className="mt-4"><ShareButtons title={c.title} onShared={() => api.post(`/campaigns/${c.id}/share`).catch(() => undefined)} /></div>
            <div className="mt-3"><FollowButton subjectType="CAMPAIGN" subjectId={c.id} /></div>
            <p className="mt-5 flex gap-2 text-xs text-muted"><ShieldCheck className="h-4 w-4 shrink-0" />Donations are processed by a licensed payment provider. {c.verificationStatus !== 'VERIFIED' && 'This campaign has not been verified yet — withdrawals are held until it is.'}</p>
            {c.canManage && <Link href={`/dashboard/fundraising/${c.id}`} className="btn-dark mt-4 w-full hover:no-underline">Manage campaign</Link>}
          </Card>
        </aside>
      </div>

      {related.data && related.data.length > 0 && (
        <section className="mt-16"><h2 className="mb-6 text-2xl font-black">More like this</h2><Grid>{related.data.map((r) => <CampaignCard key={r.id} c={r} />)}</Grid></section>
      )}
    </div>
  );
}
