import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { Cover } from '@/components/campaign/Cover';
import { DemoBadge } from '@/components/ui';
import { shortDate } from '@/lib/format';

export type Story = { id: string; type: 'campaign' | 'project' | 'innovation'; kind: string; title: string; excerpt: string; createdAt: string; subject: { title: string; href: string; coverUrl: string | null; isDemo: boolean } };
const KIND: Record<Story['type'], 'fundraising' | 'project' | 'innovation'> = { campaign: 'fundraising', project: 'project', innovation: 'innovation' };

/** Horizontal story card (reference blog list). */
export function StoryRow({ s }: { s: Story }) {
  return (
    <article className="grid overflow-hidden rounded-lg bg-white shadow-soft ring-1 ring-black/[.03] sm:grid-cols-[220px_1fr]">
      <Link href={s.subject.href} className="relative block h-44 sm:h-auto" aria-label={s.subject.title}><Cover src={s.subject.coverUrl} alt="" kind={KIND[s.type]} /></Link>
      <div className="p-5">
        <p className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded bg-brand px-2 py-0.5 font-semibold text-white">{s.kind}</span><span className="flex items-center gap-1 rounded bg-sand px-2 py-0.5 text-muted"><CalendarDays className="h-3 w-3" />{shortDate(s.createdAt)}</span><DemoBadge show={s.subject.isDemo} /></p>
        <h3 className="mt-3 text-lg font-semibold leading-snug">{s.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{s.excerpt}</p>
        <Link href={s.subject.href} className="mt-3 inline-block text-sm font-semibold text-brand">From: {s.subject.title} ›</Link>
      </div>
    </article>
  );
}

/** Small sidebar item. */
export function StoryMini({ s }: { s: Story }) {
  return (
    <Link href={s.subject.href} className="flex gap-3 text-ink hover:no-underline">
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-md"><Cover src={s.subject.coverUrl} alt="" kind={KIND[s.type]} /></span>
      <span><span className="line-clamp-2 text-sm font-semibold hover:text-brand">{s.title}</span><span className="text-xs text-muted">{shortDate(s.createdAt)}</span></span>
    </Link>
  );
}
