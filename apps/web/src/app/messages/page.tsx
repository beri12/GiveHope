'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Avatar, Empty, ErrorState, Loading, PageHeader } from '@/components/ui';

export default function MessagesPage() {
  const { user, ready } = useRequireAuth();
  const list = useApi<any[]>(user ? '/conversations' : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Inbox" title="Messages" body="Conversations with founders, organizations, service providers and facilitators." />
      <div className="container max-w-3xl py-8">
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.length ? (
          <Empty title="No conversations yet" body="Use “Send a message” on a profile, project or provider page to start one." action={<Link href="/explore" className="btn-primary hover:no-underline">Explore Givora</Link>} />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {list.data.map((c) => {
              const other = c.others[0];
              return (
                <li key={c.id}>
                  <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-surface hover:no-underline">
                    <Avatar name={other?.name} src={other?.avatarUrl} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate font-extrabold">{c.others.map((o: any) => o.name).join(', ') || 'Conversation'}</p>
                        <span className="shrink-0 text-xs text-muted">{timeAgo(c.lastMessageAt)}</span>
                      </div>
                      {c.subject && <p className="truncate text-sm font-bold text-body">{c.subject}</p>}
                      <p className="truncate text-sm text-muted">{c.last ? (c.last.senderId === user.id ? 'You: ' : '') + c.last.body : 'No messages'}</p>
                    </div>
                    {c.unread > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-black text-white" aria-label={`${c.unread} unread`}>{c.unread}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
