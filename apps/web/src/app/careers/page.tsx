import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { CenterHero, CtaCard } from '@/components/marketing';
import { ValuesGrid } from '@/components/values';
import { Photo } from '@/components/ui/Photo';
import { Empty } from '@/components/ui';
import { POSITIONS } from '@/lib/site-content';
import { BRAND } from '@/lib/config';

const THEMES = ['Making it easy to start, and honest about what happens next', 'Helping good work find money, expertise and partners', 'Building trust with evidence rather than claims'];

export default function Careers() {
  return (
    <>
      <CenterHero title="We do things differently" body={`Learn more about working on ${BRAND} and the roles we’re hiring for.`} slot="careers-hero" />

      <section className="grid lg:grid-cols-2">
        <div className="bg-sand p-8 sm:p-12"><Photo slot="careers-themes" alt="" className="mx-auto aspect-[4/3] max-w-md rounded-lg" /></div>
        <div className="flex flex-col justify-center px-6 py-14 sm:px-12">
          <h2 className="h-section">Recurring themes in the work we do</h2>
          <ul className="mt-6 space-y-3">{THEMES.map((t) => <li key={t} className="flex gap-3 text-body"><Check className="mt-0.5 h-5 w-5 shrink-0 text-brand" />{t}</li>)}</ul>
        </div>
      </section>

      <section className="container py-16 md:py-24">
        <h2 className="h-section">Our values</h2>
        <p className="mb-10 mt-3 max-w-xl text-body">The principles we return to when we make decisions.</p>
        <ValuesGrid />
      </section>

      <section className="bg-sand py-16 text-center md:py-24">
        <div className="container">
          <h2 className="h-section">We’re looking for talented people</h2>
          <p className="mx-auto mt-3 max-w-xl text-body">People who care about the details and about the people on the other side of the screen.</p>
          <Photo slot="careers-wide" alt="" className="mx-auto mt-10 h-64 max-w-5xl rounded-lg md:h-96" />
        </div>
      </section>

      <section className="container py-16 md:py-24">
        <h2 className="h-section">Open positions</h2>
        <p className="mt-2 text-body">Come join the team.</p>
        <div className="mt-8 space-y-5">
          {POSITIONS.length ? POSITIONS.map((p) => (
            <article key={p.title} className="flex flex-col gap-4 rounded-lg bg-white p-6 shadow-soft ring-1 ring-black/[.03] md:flex-row md:items-start md:justify-between">
              <div className="max-w-3xl">
                <h3 className="text-xl font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm text-body">{p.summary}</p>
                <p className="mt-3 flex flex-wrap gap-4 text-xs text-muted"><span>{p.team}</span><span>{p.type}</span><span>{p.location}</span></p>
              </div>
              <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0 px-4 py-2 text-sm hover:no-underline">Apply now</a>
            </article>
          )) : (
            <Empty title="No open positions right now" body="We still like hearing from people who want to help. Tell us what you do and what you’d like to work on." action={<Link href="/contact?topic=careers" className="btn-primary">Introduce yourself <ArrowRight className="h-4 w-4" /></Link>} />
          )}
        </div>
      </section>

      <CtaCard title="Get to know the team" body="Who we are and how we work." href="/team" label="Meet the team" slot="careers-cta" />
    </>
  );
}
