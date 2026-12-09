'use client';

import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { ProjectCard } from '@/components/cards';
import { Empty, PageHeader } from '@/components/ui';
import { PARTNER_TYPES, PROJECT_CATEGORIES, PROJECT_STAGES } from '@/lib/categories';

export default function Projects() {
  return (
    <>
      <PageHeader eyebrow="Projects & development" title="Projects directory"
        body="Development projects with open budgets, milestones and funding gaps. Funding status is calculated from recorded funds."
        actions={<Link href="/projects/new" className="btn-primary hover:no-underline">Create a project</Link>} />
      <Directory crumb="Projects" noun="projects" endpoint="/projects" placeholder="Search projects by name or place"
        filters={[
          { key: 'category', label: 'Sector', options: PROJECT_CATEGORIES },
          { key: 'stage', label: 'Stage', options: PROJECT_STAGES },
          { key: 'funding', label: 'Funding', options: ['SEEKING_FUNDING', 'PARTIALLY_FUNDED', 'FULLY_FUNDED'] },
          { key: 'partner', label: 'Partners needed', options: PARTNER_TYPES },
        ]}
        sorts={[['recent', 'Newest'], ['budget', 'Largest budget'], ['ending', 'Ending soonest']]}
        render={(p) => <ProjectCard p={p} />}
        empty={<Empty title="No projects match" action={<Link href="/projects/new" className="btn-primary">Create a project</Link>} />} />
    </>
  );
}
