'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Code2, FileText, Folder, Mail, Search, Users } from 'lucide-react';
import { FAQ_SECTIONS } from '@/lib/content';
import { Faq } from '@/components/home/Faq';
import { Photo } from '@/components/ui/Photo';
import { BrandBand, IconItem } from '@/components/marketing';
import { API_URL, BRAND } from '@/lib/config';

const POPULAR: [string, string][] = [
  ['When does my donation count?', 'getting-started'], ['Where is my receipt?', 'giving'], ['How do I withdraw funds?', 'fundraising'],
  ['How do I get verified?', 'account'], ['Who can see my idea?', 'ideas-projects'], ['I forgot my password. What do I do?', 'account'], ['How do I start a paid plan?', 'membership'],
];

export function HelpCenter() {
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return null;
    return FAQ_SECTIONS.flatMap((s) => s.items.filter(([a, b]) => `${a} ${b}`.toLowerCase().includes(t)));
  }, [q]);
  const apiDocs = API_URL.replace(/\/api\/?$/, '') + '/docs';
  return (
    <>
      <section className="bg-sand">
        <div className="container pt-14 text-center md:pt-20">
          <h1 className="text-[clamp(32px,4.6vw,48px)] font-semibold tracking-tight">How can we help you?</h1>
          <div className="relative mx-auto mt-6 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <label htmlFor="help-q" className="sr-only">Describe your issue</label>
            <input id="help-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe your issue" className="h-12 w-full rounded-md bg-white pl-12 pr-4 shadow-soft" />
          </div>
        </div>
        <div className="container mt-10"><Photo slot="help-hero" alt="" className="mx-auto h-56 max-w-3xl rounded-t-lg md:h-72" /></div>
      </section>

      {hits && (
        <section className="container py-12" aria-live="polite">
          <h2 className="text-xl font-semibold">{hits.length ? `${hits.length} answer${hits.length === 1 ? '' : 's'} for “${q.trim()}”` : `No answers for “${q.trim()}”`}</h2>
          <div className="mt-4">{hits.length ? <Faq items={hits} /> : <p className="text-body">Try other words, or <Link href="/contact?topic=support" className="font-semibold">contact support</Link>.</p>}</div>
        </section>
      )}

      <section className="container py-16">
        <h2 className="text-2xl font-semibold">Popular questions</h2>
        <div className="mt-5 flex flex-wrap gap-2">{POPULAR.map(([t, id]) => <Link key={t} href={`/faq#${id}`} className="rounded-md bg-sand px-3 py-1.5 text-sm text-ink hover:bg-brand-light hover:no-underline">{t}</Link>)}</div>

        <h2 className="mt-16 text-2xl font-semibold">Browse by category</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {FAQ_SECTIONS.map((s) => (
            <div key={s.id} className="rounded-lg bg-white p-6 shadow-soft ring-1 ring-black/[.03]">
              <p className="flex items-center gap-2 font-semibold"><FileText className="h-5 w-5 text-brand" />{s.title}</p>
              <p className="ml-7 text-xs text-muted">{s.items.length} articles in this topic</p>
              <ul className="ml-7 mt-3 space-y-1.5 text-sm">{s.items.slice(0, 3).map(([t]) => <li key={t} className="flex gap-2"><Folder className="mt-0.5 h-4 w-4 shrink-0 text-muted" />{t}</li>)}</ul>
              <Link href={`/faq#${s.id}`} className="ml-7 mt-4 inline-block rounded-md bg-sand px-3 py-1 text-xs font-semibold text-ink hover:no-underline">View details ›</Link>
            </div>
          ))}
        </div>
      </section>

      <BrandBand title="Choose a department">
        <div className="grid gap-5 md:grid-cols-3">
          <IconItem icon={Mail} title="Support desk" body="Account, donation and fundraiser questions." card="white" href="/contact?topic=support#form" cta="Contact support" />
          <IconItem icon={Users} title="Community" body="Stories and updates from fundraisers and projects." card="white" href="/stories" cta="Read stories" />
          <IconItem icon={Code2} title="API reference" body={`Developer documentation for the ${BRAND} API.`} card="white" href={apiDocs} cta="Open API docs" />
        </div>
      </BrandBand>
    </>
  );
}
