'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApi } from '@/lib/hooks';
import { Avatar, Card, ErrorState, Loading, Tag } from '@/components/ui';
import { MessageButton } from '@/components/social';
import { ProposePartnership } from '@/components/ProposePartnership';
import { humanize, money, shortDate } from '@/lib/format';

export default function UserPage() {
  const { id } = useParams<{ id: string }>();
  const { data: u, error, loading, reload } = useApi<any>(`/users/${id}`);
  if (loading) return <Loading />;
  if (error || !u) return <div className="container py-16"><ErrorState error={error ?? 'Not found'} onRetry={reload} /></div>;
  const list = (title: string, items: any[], href: (x: any) => string, extra?: (x: any) => string) => items.length > 0 && (
    <Card><p className="mb-3 font-black">{title}</p><ul className="space-y-2">{items.map((x) => <li key={x.id ?? x.slug}><Link href={href(x)} className="font-bold">{x.title ?? x.name}</Link>{extra && <span className="text-sm text-muted"> · {extra(x)}</span>}</li>)}</ul></Card>
  );
  return (
    <div className="container max-w-4xl py-12">
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={u.name} src={u.avatarUrl} size={80} />
        <div className="flex-1">
          <h1 className="text-3xl font-black">{u.name}</h1>
          {u.profile?.headline && <p className="text-lg text-body">{u.profile.headline}</p>}
          <p className="text-sm text-muted">{u.profile?.location ?? u.profile?.country}{u.profile?.country && ' · '}Member since {shortDate(u.createdAt)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{u.accountTypes.filter((t: string) => t !== 'INDIVIDUAL').map((t: string) => <Tag key={t}>{humanize(t)}</Tag>)}</div>
        </div>
        <div className="w-64 space-y-2"><MessageButton recipientId={u.id} /><ProposePartnership toUserId={u.id} name={u.name} /></div>
      </div>
      {u.profile?.bio && <p className="mt-8 whitespace-pre-line text-body">{u.profile.bio}</p>}
      {u.profile?.skills?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{u.profile.skills.map((s: string) => <Tag key={s}>{s}</Tag>)}</div>}
      {u.profile === null && <p className="mt-8 text-sm text-muted">This member keeps their profile details private.</p>}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {u.provider && <Card><p className="font-black">Service provider</p><Link href={`/providers/${u.provider.slug}`} className="font-bold">{u.provider.displayName} →</Link></Card>}
        {list('Fundraisers', u.campaigns, (c) => `/campaigns/${c.slug}`, (c) => `${money(c.raisedCents, c.currency)} of ${money(c.goalCents, c.currency)}`)}
        {list('Innovations', u.innovations, (i) => `/innovations/${i.slug}`, (i) => humanize(i.stage))}
        {list('Projects', u.projects, (p) => `/projects/${p.slug}`, (p) => humanize(p.stage))}
        {list('Organizations', u.organizations, (o) => `/organizations/${o.slug}`)}
      </div>
    </div>
  );
}
