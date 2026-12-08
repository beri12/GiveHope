import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import { Faq } from '@/components/home/Faq';
import { FAQ } from '@/lib/content';
import { BRAND } from '@/lib/config';

const SECTIONS: { title: string; items: [string, string][] }[] = [
  { title: 'Giving', items: [
    ['How do I donate?', 'Open a fundraiser, choose “Donate”, enter an amount and continue to the payment page. Your card details are entered with the payment provider, not on our site.'],
    ['Where is my receipt?', 'After the payment provider confirms your donation you are shown a receipt. Signed-in donors also find every receipt under Dashboard → My giving.'],
    ['Can I get a refund?', 'Contact support with your receipt number. Refunds are reviewed by finance staff and processed through the payment provider. A refund appears as complete only after the provider confirms it.'],
    ['Is my donation tax-deductible?', 'That depends on the recipient and on the law where you pay tax. Receipts confirm the payment; they are not tax certificates.'],
  ] },
  { title: 'Fundraising', items: [
    ['How long does review take?', 'A moderator reviews each fundraiser before it goes live. If changes are needed, you receive a note explaining what to fix.'],
    ['How do I withdraw funds?', 'From Dashboard → Fundraisers → Finance, request a withdrawal to a payout destination. Funds are released only for verified fundraisers, and every request is reviewed by finance staff.'],
    ['What fees apply?', 'Any platform fee is shown before a donor pays. Payment providers may also charge processing fees.'],
  ] },
  { title: 'Ideas, projects and partners', items: [
    ['Who can see my idea?', 'You choose: private (only you and your team), summary only, or public. Documents marked private are never shown to visitors.'],
    ['How is project funding status calculated?', 'From funding sources recorded as received (and money raised through a linked fundraiser), compared with the total budget. Pledges are shown separately.'],
    ['What does a facilitator do?', 'Facilitators review partner requests, suggest suitable providers and make introductions. An introduction is not an agreement — you decide whether to work together.'],
  ] },
];

export default function Help() {
  return (
    <>
      <PageHeader eyebrow="Help Center" title="How can we help?" body={<>Answers to common questions. Can’t find what you need? <Link href="/contact" className="font-extrabold">Contact us</Link>.</>} />
      <div className="container max-w-4xl space-y-10 py-10">
        <section><h2 className="mb-3 text-xl font-black">Getting started</h2><Faq items={FAQ} /></section>
        {SECTIONS.map((s) => <section key={s.title}><h2 className="mb-3 text-xl font-black">{s.title}</h2><Faq items={s.items} /></section>)}
        <section id="trust" className="scroll-mt-24 rounded-3xl bg-surface p-6">
          <h2 className="text-xl font-black">Trust & safety</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-body">
            <li><b>Verification</b> means a {BRAND} reviewer checked specific evidence (for example, registration documents) at the time of review. It is not an endorsement or a guarantee.</li>
            <li><b>Moderation:</b> fundraisers, ideas, projects and opportunities are reviewed before they are published, and can be suspended if concerns arise.</li>
            <li><b>Payments</b> are processed by a payment provider. {BRAND} never stores card numbers. A donation is counted only after the provider confirms it.</li>
            <li><b>Investments:</b> investment-related listings are information only. {BRAND} does not offer, arrange or hold investments.</li>
            <li><b>Privacy:</b> donor contact details are visible only to the fundraiser team, and never for anonymous donations. Verification evidence is visible only to reviewers.</li>
            <li><b>Report a concern</b> with the “Report” link on any fundraiser, idea, project, profile or message, or <Link href="/contact?topic=safety" className="font-bold">contact the safety team</Link>.</li>
          </ul>
          <p className="mt-4 text-xs text-muted">These pages describe how the platform works. They are not legal advice, and {BRAND} has not been certified as compliant with any particular regulation.</p>
        </section>
      </div>
    </>
  );
}
