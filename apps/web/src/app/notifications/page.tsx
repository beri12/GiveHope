'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { Empty, ErrorState, InlineError, Loading, PageHeader, Tabs } from '@/components/ui';

export default function NotificationsPage() {
  const { user, ready, refresh } = useRequireAuth();
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const list = useApi<any[]>(user ? `/notifications${tab === 'unread' ? '?unread=true' : ''}` : null);
  const [err, setErr] = useState<string | null>(null);
  if (!ready || !user) return <Loading />;
  const markRead = async (ids?: string[]) => {
    setErr(null);
    try { await api.post('/notifications/read', ids ? { ids } : {}); await list.reload(); await refresh(); } catch (x) { setErr(errorMessage(x)); }
  };
  const unread = list.data?.filter((n) => !n.readAt).length ?? 0;
  return (
    <>
      <PageHeader eyebrow="Updates" title="Notifications" actions={unread > 0 ? <button className="btn-ghost" onClick={() => markRead()}>Mark all as read</button> : undefined} />
      <div className="container max-w-3xl space-y-4 py-8">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} />
        <InlineError msg={err} />
        {list.loading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data?.length ? (
          <Empty title={tab === 'unread' ? 'You are all caught up' : 'No notifications yet'} body="Updates about your campaigns, ideas, projects, applications and messages appear here." />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {list.data.map((n) => {
              const inner = (
                <>
                  <p className="font-extrabold">{!n.readAt && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand align-middle" aria-label="Unread" />}{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-body">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                </>
              );
              return (
                <li key={n.id} className={n.readAt ? '' : 'bg-brand-light/40'}>
                  {n.link?.startsWith('/') ? (
                    <Link href={n.link} onClick={() => { if (!n.readAt) void markRead([n.id]); }} className="block p-4 text-ink hover:bg-surface hover:no-underline">{inner}</Link>
                  ) : (
                    <div className="flex items-start justify-between gap-3 p-4"><div>{inner}</div>{!n.readAt && <button className="text-xs font-bold text-brand" onClick={() => markRead([n.id])}>Mark read</button>}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
