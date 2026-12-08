'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Globe, MapPin } from 'lucide-react';
import { useApi } from '@/lib/hooks';
import { Avatar, Card, DemoBadge, ErrorState, Loading, StatusBadge, VerificationBadge } from '@/components/ui';
import { CampaignCard, Grid } from '@/components/cards';
import { FollowButton, ReportButton } from '@/components/social';
import { Section } from '@/components/Detail';
import { ProposePartnership } from '@/components/ProposePartnership';
import { humanize, shortDate } from '@/lib/format';

export default function OrgPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: o, error, loading, reload } = useApi<any>(`/organizations/${slug}`);
  if (loading) return <Loading />;
  if (error || !o) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const canEdit = ['OWNER', 'ADMIN'].includes(o.myRole);
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container flex flex-wrap items-center gap-6 py-10">
          {o.logoUrl ? <img src={o.logoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-white text-3xl font-black">{o.name[0]}</span>}
          <div className="flex-1">
            <div className="flex flex-wrap gap-2"><VerificationBadge status={o.verificationStatus} /><DemoBadge show={o.isDemo} /></div>
            <h1 className="mt-2 text-4xl font-black">{o.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-sm font-bold text-muted"><span>{humanize(o.type)}</span><span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{o.location ?? o.country}</span>{o.website && <a href={o.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-1"><Globe className="h-4 w-4" />Website</a>}</p>
          </div>
          <div className="flex gap-2"><FollowButton subjectType="ORGANIZATION" subjectId={o.id} />{canEdit && <Link href={`/dashboard/organizations/${o.slug}`} className="btn-dark px-4 py-2 text-sm hover:no-underline">Manage</Link>}</div>
        </div>
      </section>
      <div className="container grid gap-10 py-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {o.mission && <Section title="Mission"><p className="text-lg text-body">{o.mission}</p></Section>}
          {o.description && o.description !== o.mission && <Section title="About"><p className="whitespace-pre-line text-body">{o.description}</p></Section>}
          {o.campaigns?.length > 0 && <Section title="Fundraisers"><Grid cols={2}>{o.campaigns.map((c: any) => <CampaignCard key={c.id} c={c} />)}</Grid></Section>}
          {o.projects?.length > 0 && <Section title="Projects"><ul className="space-y-2">{o.projects.map((p: any) => <li key={p.id}><Link href={`/projects/${p.slug}`} className="font-black">{p.title}</Link> <StatusBadge status="IN_PROGRESS" label={humanize(p.stage)} /><p className="text-sm text-muted">{p.summary}</p></li>)}</ul></Section>}
          {o.innovations?.length > 0 && <Section title="Innovations"><ul className="space-y-2">{o.innovations.map((i: any) => <li key={i.id}><Link href={`/innovations/${i.slug}`} className="font-black">{i.title}</Link><p className="text-sm text-muted">{i.summary}</p></li>)}</ul></Section>}
          {o.opportunities?.length > 0 && <Section title="Opportunities offered"><ul className="space-y-2">{o.opportunities.map((x: any) => <li key={x.id}><Link href={`/opportunities/${x.slug}`} className="font-black">{x.title}</Link> <span className="text-sm text-muted">{humanize(x.type)}{x.deadline && ` · closes ${shortDate(x.deadline)}`}</span></li>)}</ul></Section>}
          <ReportButton subjectType="ORGANIZATION" subjectId={o.id} />
        </div>
        <aside className="space-y-5">
          {!o.myRole && <ProposePartnership toOrgId={o.id} name={o.name} />}
          <Card>
            <p className="text-xs font-black uppercase text-muted">Verification</p>
            <p className="mt-2 text-sm text-body">{o.verificationStatus === 'VERIFIED' ? 'A Givora reviewer has checked this organization’s registration documents.' : 'This organization has not been verified by Givora. Check its details independently before giving or partnering.'}</p>
          </Card>
          <Card>
            <p className="text-xs font-black uppercase text-muted">Team</p>
            <ul className="mt-3 space-y-3">{o.members.map((m: any) => <li key={m.id} className="flex items-center gap-3"><Avatar name={m.user.name} src={m.user.avatarUrl} size={32} /><div><Link href={`/users/${m.user.id}`} className="text-sm font-black">{m.user.name}</Link><p className="text-xs text-muted">{m.title ?? humanize(m.role)}</p></div></li>)}</ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
