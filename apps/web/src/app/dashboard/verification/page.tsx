'use client';

import Link from 'next/link';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { humanize, shortDate } from '@/lib/format';
import { Card, Empty, Loading, PageHeader, VerificationBadge } from '@/components/ui';
import { RequestVerification } from '@/components/dashboard/RequestVerification';

export default function MyVerification() {
  const { user, ready } = useRequireAuth();
  const mine = useApi<any[]>(user ? '/verifications/mine' : null);
  const self = useApi<any>(user ? `/verifications/status/USER/${user.id}` : null);
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Verification" body="Verification means a Givora reviewer has checked documents you provided. Badges are shown only after a reviewer’s decision — never automatically." />
      <div className="container grid gap-8 py-8 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <h2 className="mb-3 font-black">Your identity</h2>
          {self.loading ? <Loading /> : <RequestVerification subjectType="USER" subjectId={user.id} status={self.data?.status} onDone={() => { void self.reload(); void mine.reload(); }} />}
          <p className="mt-4 text-xs text-muted">To verify a fundraiser, project, organization or provider profile, open it from your dashboard and use its Verification section.</p>
        </Card>
        <div>
          <h2 className="mb-3 font-black">Your requests</h2>
          {mine.loading ? <Loading /> : !mine.data?.length ? <Empty title="No verification requests yet" /> : (
            <ul className="divide-y divide-line rounded-2xl border border-line">{mine.data.map((v) => (
              <li key={v.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><span className="text-xs font-extrabold uppercase text-muted">{humanize(v.subjectType)}</span><br />{v.subject ? <Link href={v.subject.href} className="font-bold">{v.subject.name}</Link> : <b>Removed item</b>}</span>
                  <VerificationBadge status={v.status} />
                </div>
                <p className="mt-1 text-xs text-muted">Requested {shortDate(v.createdAt)}{v.decidedAt && ` · decided ${shortDate(v.decidedAt)}`}</p>
                {v.decisionNote && <p className="mt-2 rounded-xl bg-surface p-3 text-sm"><b>Reviewer note:</b> {v.decisionNote}</p>}
              </li>
            ))}</ul>
          )}
        </div>
      </div>
    </>
  );
}
