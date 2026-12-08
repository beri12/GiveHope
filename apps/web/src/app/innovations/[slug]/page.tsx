'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FileText, Lock } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { Cover } from '@/components/campaign/Cover';
import { Avatar, Card, DemoBadge, ErrorState, Loading, StatusBadge, Tag, VerificationBadge } from '@/components/ui';
import { Comments, FollowButton, ReportButton, ShareButtons } from '@/components/social';
import { ManagerBanner, OfferForm, Section } from '@/components/Detail';
import { SUPPORT_TYPES } from '@/lib/categories';
import { decimal, humanize, shortDate } from '@/lib/format';

export default function InnovationPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { data: i, error, loading, reload } = useApi<any>(`/innovations/${slug}`);
  if (loading) return <Loading />;
  if (error || !i) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const isOwner = user?.id === i.ownerId;

  return (
    <div className="container py-10">
      {i.canManage && <ManagerBanner status={i.status} note={i.moderationNote} editHref={`/dashboard/innovations/${i.id}`} />}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <article>
          <div className="flex flex-wrap gap-2"><DemoBadge show={i.isDemo} /><StatusBadge status="IN_PROGRESS" label={humanize(i.stage)} /><Tag>{humanize(i.category)}</Tag>{i.country && <Tag>{i.country}</Tag>}</div>
          <h1 className="mt-3 text-[clamp(28px,4vw,42px)] font-black leading-tight">{i.title}</h1>
          <p className="mt-3 text-lg text-body">{i.summary}</p>
          <div className="mt-6 aspect-[16/8] overflow-hidden rounded-3xl"><Cover src={i.coverUrl} alt={i.title} kind="innovation" label={humanize(i.category)} /></div>

          <Section title="The problem"><p className="whitespace-pre-line text-body">{i.problem}</p></Section>
          <Section title="The solution"><p className="whitespace-pre-line text-body">{i.solution}</p></Section>
          {i.targetUsers && <Section title="Who it’s for"><p className="whitespace-pre-line text-body">{i.targetUsers}</p></Section>}
          {(i.prototypeUrl || i.videoUrl) && <Section title="See it in action"><div className="flex gap-3">{i.prototypeUrl && <a className="btn-ghost" href={i.prototypeUrl} target="_blank" rel="noopener noreferrer">Prototype ↗</a>}{i.videoUrl && <a className="btn-ghost" href={i.videoUrl} target="_blank" rel="noopener noreferrer">Video ↗</a>}</div></Section>}
          {i.team?.length > 0 && <Section title="Team"><ul className="grid gap-3 sm:grid-cols-2">{i.team.map((m: any) => <li key={m.id} className="flex items-center gap-3"><Avatar name={m.name} size={40} /><div><p className="font-black">{m.name}</p><p className="text-sm text-muted">{m.role}</p></div></li>)}</ul></Section>}
          {i.documents?.length > 0 && <Section title="Documents"><ul className="space-y-2">{i.documents.map((d: any) => <li key={d.id}><a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-bold">{d.isPublic ? <FileText className="h-4 w-4" /> : <Lock className="h-4 w-4 text-amber-600" />}{d.name}</a>{!d.isPublic && <span className="ml-2 text-xs font-bold text-amber-700">Private — only your team sees this</span>}</li>)}</ul></Section>}
          {i.confidentialNotes && <Section title="Confidential notes"><p className="rounded-xl bg-amber-50 p-4 text-sm"><Lock className="mr-1 inline h-4 w-4" />Visible only to you, your team and reviewing moderators.<br /><br /><span className="whitespace-pre-line">{i.confidentialNotes}</span></p></Section>}
          {i.updates?.length > 0 && <Section title="Updates"><ol className="space-y-5">{i.updates.map((u: any) => <li key={u.id} className="border-l-2 border-sky-400 pl-4"><p className="text-xs font-bold text-muted">{shortDate(u.createdAt)}</p><p className="font-black">{u.title}</p><p className="whitespace-pre-line text-body">{u.body}</p></li>)}</ol></Section>}
          {i.projects?.length > 0 && <Section title="Projects built from this idea"><ul>{i.projects.map((p: any) => <li key={p.id}><Link href={`/projects/${p.slug}`} className="font-bold">{p.title} →</Link></li>)}</ul></Section>}
          <Section title="Discussion"><Comments subjectType="INNOVATION" subjectId={i.id} /></Section>
          <ReportButton subjectType="INNOVATION" subjectId={i.id} />
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <div className="flex items-center gap-3"><Avatar name={i.owner?.name} src={i.owner?.avatarUrl} /><div><Link href={`/users/${i.owner?.id}`} className="font-black text-ink">{i.owner?.name}</Link>{i.organization && <p className="text-sm"><Link href={`/organizations/${i.organization.slug}`}>{i.organization.name}</Link> <VerificationBadge status={i.organization.verificationStatus} compact /></p>}</div></div>
            {i.supportNeeded?.length > 0 && <><p className="mt-5 text-xs font-black uppercase text-muted">Looking for</p><div className="mt-2 flex flex-wrap gap-1.5">{i.supportNeeded.map((s: string) => <Tag key={s}>{humanize(s)}</Tag>)}</div></>}
            {i.fundingNeededCents > 0 && <p className="mt-4 text-sm">Estimated funding need: <b>{decimal((i.fundingNeededCents / 100).toFixed(2), i.currency)}</b></p>}
            <div className="mt-5 flex flex-wrap gap-2"><FollowButton subjectType="INNOVATION" subjectId={i.id} /></div>
          </Card>
          {!isOwner && i.status === 'PUBLISHED' && (
            <Card><h2 className="mb-3 font-black">Offer support</h2>
              <OfferForm endpoint={`/innovations/${i.id}/support`} types={i.supportNeeded?.length ? i.supportNeeded : SUPPORT_TYPES} cta="Send offer" intro="Mentorship, testing, introductions or collaboration. The founder decides whether to accept." done="Offer sent. The founder will see it in their dashboard." />
            </Card>
          )}
          {!isOwner && i.status === 'PUBLISHED' && <FeedbackBox id={i.id} />}
          <Card><p className="mb-2 text-sm font-black">Share</p><ShareButtons title={i.title} /></Card>
        </aside>
      </div>
    </div>
  );
}

function FeedbackBox({ id }: { id: string }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Card>
      <h2 className="font-black">Private feedback</h2>
      <p className="mb-3 text-sm text-muted">Only the founder can read this.</p>
      <form onSubmit={async (e) => {
        e.preventDefault(); const f = e.currentTarget; const body = (f.elements.namedItem('fb') as HTMLTextAreaElement).value;
        try { await api.post(`/innovations/${id}/feedback`, { body }); f.reset(); f.querySelector('[data-ok]')!.textContent = 'Feedback sent.'; } catch (x) { f.querySelector('[data-ok]')!.textContent = (x as Error).message; }
      }}>
        <textarea name="fb" className="field" rows={3} minLength={10} maxLength={4000} required aria-label="Feedback" />
        <p data-ok role="status" className="my-2 text-sm font-bold" />
        <button className="btn-ghost w-full py-2 text-sm">Send feedback</button>
      </form>
    </Card>
  );
}
