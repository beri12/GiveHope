import Link from 'next/link';
import { ArrowRight, PenLine } from 'lucide-react';
import { CenterHero, CtaCard } from '@/components/marketing';
import { Photo } from '@/components/ui/Photo';
import { BRAND } from '@/lib/config';

const MODULES = [
  { title: 'Start a fundraiser', href: '/fundraisers', steps: ['Tell your story, set a goal and add photos.', 'A moderator reviews it before it is published.', 'Donations count once the payment provider confirms them.', 'Request verification, then withdraw — finance staff review every withdrawal.'] },
  { title: 'Share an idea', href: '/innovations', steps: ['Submit an idea in a guided form; drafts save as you go.', 'Choose who sees it: private, summary only, or public.', 'Mentors and experts offer support or feedback.', 'When ready, turn the idea into a project.'] },
  { title: 'Plan a project', href: '/projects', steps: ['Define objectives, beneficiaries, budget lines and milestones.', 'Record funding — status is calculated from what was received.', 'Post updates, evidence and expenses as work progresses.', 'Partners and funders can register interest.'] },
  { title: 'Find funding', href: '/opportunities', steps: ['Browse grants, accelerators and programmes with sources and deadlines.', 'Filter by type, country, sector and deadline.', 'Save opportunities and track applications with notes.', 'Get reminders before deadlines; apply on the funder’s site.'] },
  { title: 'Find partners', href: '/partners', steps: ['Describe the expertise you need and your budget range.', 'A facilitator reviews it and suggests providers.', 'Providers send proposals; you shortlist, accept or decline.', 'Accepted proposals become collaborations with deliverables.'] },
  { title: 'Report your impact', href: '/organizations', steps: ['Create an organization and invite your team with roles.', 'Request verification with registration evidence.', 'Propose partnerships; the recipient confirms them.', 'Publish updates and impact reports for supporters.'] },
];

export default function HowItWorks() {
  return (
    <>
      <CenterHero title={`How to use ${BRAND}`} body="A guide to every part of the platform." slot="guide-hero" />

      <section className="container py-16 md:py-24">
        <h2 className="max-w-4xl text-3xl font-semibold leading-snug md:text-4xl">People everywhere can start something, gather supporters, and work with partners and funders to deliver results.</h2>
      </section>
      <Photo slot="guide-wide" alt="" className="h-64 w-full md:h-[420px]" />
      <section className="container grid gap-10 py-14 md:grid-cols-2">
        {[
          ['Learn the best ways to get support for your cause and make change.', '/help'],
          ['We’ll take you step by step from the first idea to measurable impact.', '#steps'],
        ].map(([t, h]) => (
          <div key={t}>
            <p className="max-w-md text-xl font-medium">{t}</p>
            <Link href={h} aria-label="Read more" className="mt-5 grid h-10 w-10 place-items-center rounded-full bg-brand text-white hover:bg-brand-hover"><ArrowRight className="h-5 w-5" /></Link>
          </div>
        ))}
      </section>

      <section id="steps" className="scroll-mt-20 bg-sand py-16 md:py-24">
        <div className="container">
          <h2 className="h-section">How it works</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m, i) => (
              <div key={m.title} className="flex flex-col rounded-lg bg-white p-6 shadow-soft">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-sm font-semibold text-white">0{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{m.title}</h3>
                <ol className="mt-3 flex-1 list-decimal space-y-1.5 pl-4 text-sm text-body">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <Link href={m.href} className="mt-4 text-sm font-semibold text-brand">Explore ›</Link>
              </div>
            ))}
          </div>
          <div className="mt-10 rounded-lg bg-white p-6 shadow-soft md:p-8">
            <h3 className="text-xl font-semibold">Trust and safety, built in</h3>
            <ul className="mt-3 grid gap-2 text-sm text-body md:grid-cols-2">
              <li>Verified badges appear only after a reviewer has checked evidence.</li>
              <li>Card details are handled by the payment provider and never stored by {BRAND}.</li>
              <li>Investment listings are information only — {BRAND} does not take or arrange investments.</li>
              <li>Anyone can report content; moderators review every report.</li>
            </ul>
            <Link href="/help#trust" className="mt-4 inline-block text-sm font-semibold text-brand">Read about trust & safety ›</Link>
          </div>
        </div>
      </section>

      <CtaCard title="Start one today!" body="Fundraisers, ideas, projects and partner requests all start from the same place." href="/start" label="Start Something" slot="guide-cta" icon={PenLine} />
    </>
  );
}
