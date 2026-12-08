import Link from 'next/link';
import { Building2, Briefcase, FolderKanban, Handshake, HeartHandshake, Lightbulb, Search } from 'lucide-react';
import { PageHeader } from '@/components/ui';

const PATHS = [
  { href: '/create', icon: HeartHandshake, title: 'Start a fundraiser', body: 'Raise money for a person, a cause or a community. Reviewed before it goes live; withdrawals released once verified.' },
  { href: '/innovations/new', icon: Lightbulb, title: 'Submit an idea', body: 'Describe a problem and your solution. Keep it private, share a summary, or publish it to find mentors and partners.' },
  { href: '/projects/new', icon: FolderKanban, title: 'Create a project', body: 'Plan a budget and milestones, record funding sources, report progress and invite partners.' },
  { href: '/partners/request', icon: Handshake, title: 'Request a partner', body: 'Tell facilitators what expertise you need — engineers, consultants, suppliers, mentors — and receive proposals.' },
  { href: '/dashboard/provider', icon: Briefcase, title: 'Offer your services', body: 'Create a provider profile and respond to partner requests from founders, NGOs and businesses.' },
  { href: '/organizations/new', icon: Building2, title: 'Add your organization', body: 'Run fundraisers and projects as a team. Once verified, publish funding opportunities.' },
];

export default function StartPage() {
  return (
    <>
      <PageHeader tone="soft" eyebrow="Start Something" title="What would you like to do?" body="Pick a starting point. You can save drafts and come back at any time." />
      <div className="container py-12">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PATHS.map((p) => (
            <Link key={p.href} href={p.href} className="group rounded-3xl border border-line bg-white p-6 text-ink transition hover:-translate-y-0.5 hover:border-brand hover:no-underline">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-light text-brand"><p.icon className="h-6 w-6" /></span>
              <p className="mt-4 text-xl font-black">{p.title}</p>
              <p className="mt-2 text-body">{p.body}</p>
              <p className="mt-4 text-sm font-extrabold text-brand group-hover:underline">Get started →</p>
            </Link>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6">
          <div><p className="text-lg font-black">Looking for funding instead?</p><p className="text-body">Browse grants, competitions, accelerators and programmes from verified organizations.</p></div>
          <Link href="/opportunities" className="btn-dark hover:no-underline"><Search className="h-4 w-4" />Find opportunities</Link>
        </div>
      </div>
    </>
  );
}
