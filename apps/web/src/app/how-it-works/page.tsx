import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import { BRAND } from '@/lib/config';

const MODULES = [
  { title: 'Crowdfunding', href: '/fundraisers', steps: ['Create a fundraiser with your story, goal and photos.', 'A moderator reviews it before it is published.', 'Supporters donate through a secure payment provider. A donation counts only once the provider confirms it.', 'Request verification, then withdraw confirmed funds. Finance staff review every withdrawal.'] },
  { title: 'Innovation Hub', href: '/innovations', steps: ['Submit an idea in a guided form; drafts save automatically.', 'Choose who can see it: private, summary only, or public.', 'Mentors, partners and experts offer support or feedback.', 'When ready, turn the idea into a project.'] },
  { title: 'Projects & Development', href: '/projects', steps: ['Define objectives, beneficiaries, budget lines and milestones.', 'Record funding sources; funding status is calculated from what has actually been received.', 'Post updates, evidence and expenses as work progresses.', 'Partners and funders can register interest.'] },
  { title: 'Funding Opportunities', href: '/opportunities', steps: ['Verified organizations publish their own programmes; moderators list third-party programmes with a source link.', 'Filter by type, country, sector, stage and deadline.', 'Save opportunities and track your applications with notes and documents.', 'Get reminders before deadlines. Applications are made on the funder’s own site.'] },
  { title: 'Find Partners', href: '/partners', steps: ['Describe the expertise you need and your budget range.', 'A facilitator reviews your request and suggests suitable providers.', 'Providers submit proposals; you shortlist, accept or decline.', 'Accepted proposals become collaborations with deliverables and feedback.'] },
  { title: 'Organizations & Partnerships', href: '/organizations', steps: ['Create an organization profile and invite your team with roles.', 'Request verification by submitting registration evidence.', 'Propose partnerships to people and organizations.', 'A partnership becomes active only when the recipient confirms it.'] },
];

export default function HowItWorks() {
  return (
    <>
      <PageHeader tone="soft" eyebrow="How it works" title={`One place to fund, build and partner`} body={`${BRAND} connects six parts of the journey from an idea to measurable impact. Use one, or all of them.`} />
      <div className="container space-y-10 py-12">
        {MODULES.map((m, i) => (
          <section key={m.title} className="grid gap-6 border-b border-line pb-10 last:border-0 md:grid-cols-[280px_1fr]">
            <div><p className="text-sm font-black text-brand">0{i + 1}</p><h2 className="text-2xl font-black">{m.title}</h2><Link href={m.href} className="mt-2 inline-block text-sm font-extrabold">Explore →</Link></div>
            <ol className="grid gap-3 sm:grid-cols-2">{m.steps.map((s, j) => <li key={j} className="rounded-2xl bg-surface p-4 text-body"><b className="mr-2 text-ink">{j + 1}.</b>{s}</li>)}</ol>
          </section>
        ))}
        <section className="rounded-3xl bg-ink p-8 text-white">
          <h2 className="text-2xl font-black">Trust and safety, built in</h2>
          <ul className="mt-4 grid gap-3 text-white/85 md:grid-cols-2">
            <li>Verified badges appear only after a reviewer has checked evidence.</li>
            <li>Card details are handled by the payment provider and never stored by {BRAND}.</li>
            <li>Investment listings are information only — {BRAND} does not take or arrange investments.</li>
            <li>Anyone can report content; moderators review every report.</li>
          </ul>
          <Link href="/help#trust" className="btn mt-6 bg-white text-ink hover:no-underline">Read about trust & safety</Link>
        </section>
      </div>
    </>
  );
}
