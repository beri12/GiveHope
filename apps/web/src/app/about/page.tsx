import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import { BRAND, TAGLINE } from '@/lib/config';

export default function About() {
  return (
    <>
      <PageHeader tone="soft" eyebrow={`About ${BRAND}`} title={TAGLINE} body={`${BRAND} is a platform for people who want to turn ideas into impact — and for the people, organizations and funders who want to help them.`} />
      <div className="container grid max-w-5xl gap-10 py-12 md:grid-cols-2">
        <section>
          <h2 className="text-2xl font-black">Why we exist</h2>
          <p className="mt-3 text-body">Good ideas often stall for the same reasons: not enough money, the wrong expertise, or no route to the people who could help. Fundraising sites, idea boards, grant lists and freelancer marketplaces each solve one piece, in isolation.</p>
          <p className="mt-3 text-body">{BRAND} brings those pieces together. A founder can share an idea, find a mentor, turn it into a project with a real budget, discover a grant, hire an engineer and raise the remaining funds — in one place, with one profile.</p>
        </section>
        <section>
          <h2 className="text-2xl font-black">What we believe</h2>
          <ul className="mt-3 space-y-3 text-body">
            <li><b className="text-ink">Honesty over hype.</b> Numbers on {BRAND} come from real records. Demo content is labelled as demo content.</li>
            <li><b className="text-ink">Trust is earned.</b> Badges mean a reviewer checked something specific — nothing more, nothing less.</li>
            <li><b className="text-ink">People first.</b> Donor details and confidential documents stay private.</li>
            <li><b className="text-ink">Partnership is a two-way decision.</b> An introduction is not an agreement; both sides confirm.</li>
          </ul>
        </section>
        <section className="md:col-span-2 rounded-3xl bg-surface p-6">
          <h2 className="text-xl font-black">Where we are today</h2>
          <p className="mt-2 text-body">{BRAND} is under active development. Some services — such as live card payments, email delivery and file uploads — depend on integrations that each operator must configure. Where something is not yet available, the product says so rather than pretending. Questions or ideas? <Link href="/contact" className="font-extrabold">Get in touch</Link>.</p>
        </section>
      </div>
    </>
  );
}
