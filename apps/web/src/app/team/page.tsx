import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CtaCard, SplitHero } from '@/components/marketing';
import { ValuesGrid } from '@/components/values';
import { Photo } from '@/components/ui/Photo';
import { Empty } from '@/components/ui';
import { TEAM } from '@/lib/site-content';
import { BRAND } from '@/lib/config';

export default function Team() {
  return (
    <>
      <SplitHero eyebrow="Team" title="Our team" body={`The people who build and run ${BRAND}.`} slot="team-hero" actions={<Link href="/careers" className="btn-primary px-4 py-2.5 text-sm hover:no-underline">Join us <ArrowRight className="h-4 w-4" /></Link>} />

      <section className="container py-16 md:py-24">
        <h2 className="h-section">Our values</h2>
        <p className="mb-10 mt-3 max-w-xl text-body">The principles we return to when we make decisions.</p>
        <ValuesGrid />
      </section>

      <section className="bg-sand py-16 md:py-24">
        <div className="container">
          <h2 className="h-section text-center">Members</h2>
          {TEAM.length ? (
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {TEAM.map((m) => (
                <figure key={m.name} className="overflow-hidden rounded-lg bg-white shadow-soft">
                  <Photo slot={m.photo ?? `team-${m.name.toLowerCase().replace(/[^a-z]+/g, '-')}`} alt={m.name} className="aspect-[4/5]" />
                  <figcaption className="p-4 text-center"><p className="font-semibold">{m.name}</p><p className="text-xs text-muted">{m.role}</p></figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-10 max-w-xl"><Empty title="Team profiles are on their way" body="We’ll introduce the people behind the platform here soon." action={<Link href="/contact" className="btn-ghost">Contact the team</Link>} /></div>
          )}
        </div>
      </section>

      <section className="container py-16 md:py-24">
        <h2 className="h-section">Built for people everywhere</h2>
        <p className="mt-3 max-w-xl text-body">Fundraisers, founders, NGOs, businesses and experts from any country can use {BRAND}.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-[1fr_2fr]">
          <Photo slot="team-office-1" alt="" className="h-56 rounded-lg" />
          <Photo slot="team-office-2" alt="" className="h-56 rounded-lg" />
          <Photo slot="team-office-3" alt="" className="h-56 rounded-lg" />
          <Photo slot="team-office-4" alt="" className="h-56 rounded-lg" />
        </div>
      </section>

      <CtaCard title="Come work with us" body="Meaningful work with kind, focused colleagues." href="/careers" label="See open positions" slot="team-cta" />
    </>
  );
}
