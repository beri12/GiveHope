import Link from 'next/link';
import { Mail } from 'lucide-react';
import { HelpCenter } from '@/components/HelpCenter';
import { CtaCard } from '@/components/marketing';
import { BRAND } from '@/lib/config';

export default function Help() {
  return (
    <>
      <HelpCenter />
      <section id="trust" className="container scroll-mt-24 py-16 md:py-24">
        <div className="rounded-lg bg-sand p-6 md:p-10">
          <h2 className="text-2xl font-semibold">Trust & safety</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-body">
            <li><b className="text-ink">Verification</b> means a {BRAND} reviewer checked specific evidence (for example, registration documents) at the time of review. It is not an endorsement or a guarantee.</li>
            <li><b className="text-ink">Moderation:</b> fundraisers, ideas, projects and opportunities are reviewed before they are published, and can be suspended if concerns arise.</li>
            <li><b className="text-ink">Payments</b> are processed by a payment provider. {BRAND} never stores card numbers. A donation is counted only after the provider confirms it.</li>
            <li><b className="text-ink">Investments:</b> investment-related listings are information only. {BRAND} does not offer, arrange or hold investments.</li>
            <li><b className="text-ink">Privacy:</b> donor contact details are visible only to the fundraiser team, and never for anonymous donations. Verification evidence is visible only to reviewers.</li>
            <li><b className="text-ink">Report a concern</b> with the “Report” link on any fundraiser, idea, project, profile or message, or <Link href="/contact?topic=safety#form" className="font-semibold">contact the safety team</Link>.</li>
          </ul>
          <p className="mt-4 text-xs text-muted">These pages describe how the platform works. They are not legal advice, and {BRAND} has not been certified as compliant with any particular regulation.</p>
        </div>
      </section>
      <CtaCard title="Still no luck?" body="Contact us and we’ll get back to you as soon as we can." href="/contact?topic=support#form" label="Contact us" slot="help-cta" icon={Mail} />
    </>
  );
}
