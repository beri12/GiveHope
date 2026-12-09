import Link from 'next/link';
import { Mail } from 'lucide-react';
import { FAQ_SECTIONS } from '@/lib/content';
import { Faq } from '@/components/home/Faq';
import { Photo } from '@/components/ui/Photo';
import { CtaCard, HelpPair } from '@/components/marketing';

export default function FaqPage() {
  return (
    <>
      <section className="grid lg:grid-cols-2">
        <div className="flex flex-col justify-center bg-brand px-6 py-14 text-white sm:px-10 lg:py-20 lg:pl-[max(2rem,calc((100vw-1240px)/2+1.5rem))]">
          <h1 className="text-[clamp(34px,4.6vw,54px)] font-semibold leading-[1.08] tracking-tight">The answers to your questions</h1>
          <p className="mt-3 text-white/85">A collection of frequently asked questions from members.</p>
          <Link href="/contact?topic=general#form" className="btn-white mt-8 self-start px-4 py-2.5 text-sm hover:no-underline">Ask a question ›</Link>
        </div>
        <div className="bg-sand p-8 sm:p-12"><Photo slot="faq-hero" alt="" className="mx-auto aspect-[4/3] max-w-md rounded-lg" /></div>
      </section>

      {FAQ_SECTIONS.map((s, i) => (
        <section key={s.id} id={s.id} className={`scroll-mt-20 py-16 md:py-20 ${i % 2 ? 'bg-sand' : ''}`}>
          {i === 0 ? (
            <div className="container max-w-3xl"><h2 className="h-section mb-8 text-center">{s.title}</h2><Faq items={s.items} /></div>
          ) : (
            <div className={`container grid items-center gap-10 lg:grid-cols-2 ${i % 2 ? '' : 'lg:[&>*:first-child]:order-2'}`}>
              <Photo slot={`faq-${s.id}`} alt="" className="mx-auto aspect-[4/3] w-full max-w-md rounded-lg" />
              <div><h2 className="h-section mb-8">{s.title}</h2><Faq items={s.items} /></div>
            </div>
          )}
        </section>
      ))}

      <HelpPair />
      <CtaCard title="Didn’t find your question?" body="Can’t find the answer you need? Contact us with your question." href="/contact?topic=general#form" label="Contact us" slot="faq-cta" icon={Mail} />
    </>
  );
}
