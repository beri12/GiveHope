'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { Empty, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { OpportunityForm } from '@/components/OpportunityForm';

export default function EditOpportunity() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  const mine = useApi<any[]>(user ? '/opportunities/mine' : null);
  if (!ready || !user || mine.loading) return <Loading />;
  const o = mine.data?.find((x) => x.id === id);
  if (!o) return <div className="container py-16"><Empty title="Opportunity not found" action={<Link href="/dashboard/opportunities?tab=published" className="btn-ghost hover:no-underline">Back</Link>} /></div>;
  return (
    <>
      <PageHeader eyebrow="Edit opportunity" title={o.title} body={<span className="flex items-center gap-2"><StatusBadge status={o.status} />{o.status === 'PUBLISHED' && <Link href={`/opportunities/${o.slug}`} className="font-bold">View public page</Link>}</span>} />
      <div className="container max-w-3xl py-8">
        {o.moderationNote && o.status === 'REJECTED' && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm"><b>Moderator note:</b> {o.moderationNote}</p>}
        <OpportunityForm existing={o} />
      </div>
    </>
  );
}
