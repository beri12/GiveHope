'use client';

import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/auth';
import { Loading, PageHeader } from '@/components/ui';
import { ProjectForm } from '@/components/ProjectForm';

export default function NewProject() {
  const { user, ready } = useRequireAuth();
  const router = useRouter();
  if (!ready || !user) return <Loading />;
  return (
    <>
      <PageHeader eyebrow="Projects" title="Create a project" body="Start with the description. After saving you’ll add budget items, milestones and funding sources, then submit for review." />
      <div className="container max-w-3xl py-10"><ProjectForm onSaved={(p) => router.push(`/dashboard/projects/${p.id}`)} /></div>
    </>
  );
}
