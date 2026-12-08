'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ExternalLink, Star } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Avatar, Card, DemoBadge, ErrorState, Loading, StatusBadge, Tag, VerificationBadge } from '@/components/ui';
import { MessageButton, ReportButton } from '@/components/social';
import { Section } from '@/components/Detail';
import { decimal, humanize, shortDate } from '@/lib/format';

export default function ProviderPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: p, error, loading, reload } = useApi<any>(`/providers/${slug}`);
  if (loading) return <Loading />;
  if (error || !p) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const reviews = p.reviews?.items ?? p.reviews ?? [];
  const avg = reviews.length ? (reviews.reduce((a: number, r: any) => a + r.rating, 0) / reviews.length).toFixed(1) : null;
  return (
    <div className="container py-10">
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <article>
          <div className="flex flex-wrap gap-2"><VerificationBadge status={p.verificationStatus} />{p.isMentor && <StatusBadge status="SHORTLISTED" label="Mentor" />}<DemoBadge show={p.isDemo} /></div>
          <h1 className="mt-3 text-4xl font-black">{p.displayName}</h1>
          <p className="mt-2 text-lg text-body">{p.headline}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">{p.categories.map((c: string) => <Tag key={c}>{humanize(c)}</Tag>)}</div>
          <Section title="About"><p className="whitespace-pre-line text-body">{p.description}</p></Section>
          {p.skills?.length > 0 && <Section title="Skills"><div className="flex flex-wrap gap-1.5">{p.skills.map((s: string) => <Tag key={s}>{s}</Tag>)}</div></Section>}
          {p.listings?.length > 0 && <Section title="Services"><div className="grid gap-3 sm:grid-cols-2">{p.listings.map((l: any) => <Card key={l.id}><p className="font-black">{l.title}</p><p className="mt-1 text-sm text-body">{l.description}</p>{l.priceFrom && <p className="mt-2 text-sm font-bold">From {decimal(l.priceFrom, l.currency)} {l.priceUnit}</p>}</Card>)}</div></Section>}
          {(p.certifications?.length > 0 || p.portfolioUrls?.length > 0) && (
            <Section title="Credentials & portfolio">
              {p.certifications?.length > 0 && <ul className="list-inside list-disc text-sm text-body">{p.certifications.map((c: string) => <li key={c}>{c}</li>)}</ul>}
              {p.verificationStatus !== 'VERIFIED' && <p className="mt-2 text-xs text-muted">Credentials are self-reported and have not been checked by Givora.</p>}
              {p.portfolioUrls?.map((u: string) => <a key={u} href={u} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 block text-sm font-bold">{u} <ExternalLink className="inline h-3.5 w-3.5" /></a>)}
            </Section>
          )}
          <Section title={`Reviews${avg ? ` · ${avg} / 5` : ''}`}>
            <p className="mb-3 text-xs text-muted">Reviews can only be left by clients after a collaboration on Givora is completed.</p>
            {reviews.length ? <ul className="space-y-4">{reviews.map((r: any) => <li key={r.id}><p className="flex items-center gap-1 text-sm font-bold">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-warning text-warning" />)}<span className="ml-2 text-muted">{shortDate(r.createdAt)}</span></p>{r.comment && <p className="text-body">{r.comment}</p>}</li>)}</ul> : <p className="text-sm text-muted">No reviews yet.</p>}
          </Section>
          <ReportButton subjectType="SERVICE_PROVIDER" subjectId={p.id} />
        </article>
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <div className="flex items-center gap-3"><Avatar name={p.user?.name} src={p.user?.avatarUrl} /><div><Link href={`/users/${p.user?.id}`} className="font-black">{p.user?.name}</Link><p className="text-xs text-muted">{p.location ?? p.country}</p></div></div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <dt className="text-muted">Availability</dt><dd className="text-right font-bold">{humanize(p.availability)}</dd>
              {p.experienceYears != null && <><dt className="text-muted">Experience</dt><dd className="text-right font-bold">{p.experienceYears} years</dd></>}
              <dt className="text-muted">Completed on Givora</dt><dd className="text-right font-bold">{p.completedCollaborations}</dd>
              {p.pricing && <><dt className="text-muted">Pricing</dt><dd className="text-right font-bold">{p.pricing}</dd></>}
            </dl>
            {p.organization && <p className="mt-3 text-sm">Part of <Link href={`/organizations/${p.organization.slug}`} className="font-bold">{p.organization.name}</Link></p>}
            <div className="mt-5 space-y-2"><MessageButton recipientId={p.userId} subject={`Enquiry for ${p.displayName}`} /><Link href="/partners/request" className="btn-primary w-full py-2.5 text-sm hover:no-underline">Request via a facilitator</Link></div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
