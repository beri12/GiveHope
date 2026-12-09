'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { SUPPORT_EMAIL } from '@/lib/config';
import Link from 'next/link';
import { CreditCard, LifeBuoy, Mail, MessageSquareText, Newspaper } from 'lucide-react';
import { Field, InlineError, Loading } from '@/components/ui';
import { HelpPair, IconItem, SplitHero } from '@/components/marketing';
import { BRAND } from '@/lib/config';
import { Select } from '@/components/forms';

const TOPICS: [string, string][] = [
  ['general', 'General question'], ['account', 'My account'], ['donation', 'A donation or receipt'], ['fundraiser', 'My fundraiser'],
  ['verification', 'Verification'], ['partnership', 'Partnerships or services'], ['safety', 'Safety concern or suspected fraud'], ['story', 'Share an impact story'], ['press', 'Press and media'],
  ['support', 'Technical support'], ['membership', 'Plans and membership'], ['careers', 'Careers'],
];

export default function Page() {
  return <Suspense fallback={<Loading />}><Contact /></Suspense>;
}

function Contact() {
  const sp = useSearchParams();
  const { user } = useAuth();
  const initial = TOPICS.some(([k]) => k === sp.get('topic')) ? sp.get('topic')! : 'general';
  const [f, setF] = useState({ topic: initial, name: '', email: '', message: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  // Topic links on this page change ?topic= without remounting; keep the form in step.
  useEffect(() => { setF((x) => ({ ...x, topic: initial })); }, [initial]);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <SplitHero title="Hello — what’s up?" body={`Messages go to the ${BRAND} support team. We read every message; response times depend on the team’s availability.`} slot="contact-hero">
        <ul className="mt-8 space-y-5">
          <li className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white"><MessageSquareText className="h-5 w-5" /></span><span><b className="block font-semibold">Contact form</b><span className="text-sm text-muted">The fastest way to reach us — below.</span></span></li>
          {SUPPORT_EMAIL && <li className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white"><Mail className="h-5 w-5" /></span><span><b className="block font-semibold">Email</b><a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm">{SUPPORT_EMAIL}</a></span></li>}
          <li className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white"><LifeBuoy className="h-5 w-5" /></span><span><b className="block font-semibold">Help Center</b><Link href="/help" className="text-sm">Answers to common questions</Link></span></li>
        </ul>
      </SplitHero>

      <section id="form" className="relative scroll-mt-20 bg-cream pb-16">
        <div className="absolute inset-x-0 top-0 h-[340px] rounded-b-[50%_30%] bg-brand" aria-hidden />
        <div className="container relative pt-14">
          <h2 className="mx-auto max-w-md text-center text-3xl font-semibold text-white">Feel free to contact us. We’d be glad to hear from you.</h2>
          <div className="mx-auto mt-10 max-w-xl rounded-lg bg-white p-6 shadow-card sm:p-8">
        {state === 'sent' ? (
          <div role="status" className="py-6 text-center"><p className="text-xl font-semibold">Thank you — your message was sent.</p><p className="mt-2 text-body">We will reply to {user?.email ?? f.email}.</p></div>
        ) : (
          <form className="space-y-4" onSubmit={async (e) => {
            e.preventDefault(); setState('busy'); setErr(null);
            try { await api.post('/support/contact', { topic: f.topic, name: (f.name || user?.name || '').trim(), message: f.message.trim(), ...(!user ? { email: f.email.trim() } : {}) }); setState('sent'); }
            catch (x) { setErr(errorMessage(x)); setState('idle'); }
          }}>
            <Select label="Topic" value={f.topic} onChange={(v) => setF({ ...f, topic: v })} options={TOPICS} required />
            {!user && <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name"><input className="field" required minLength={2} maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
              <Field label="Email"><input className="field" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            </div>}
            {user && <p className="text-sm text-muted">Sending as {user.name} ({user.email}).</p>}
            {f.topic === 'story' && <p className="rounded-md bg-brand-soft p-3 text-sm">Impact stories are published only with your written consent, and we check details with you before anything appears on the site.</p>}
            {f.topic === 'safety' && <p className="rounded-md bg-amber-50 p-3 text-sm">If someone is in immediate danger, contact your local emergency services first. To flag specific content, you can also use the “Report” link on that page.</p>}
            <Field label="Message"><textarea className="field" rows={7} required minLength={10} maxLength={4000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
            <p className="text-xs text-muted">Never include card numbers or passwords.</p>
            <InlineError msg={err} />
            <button className="btn-primary w-full" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button>
          </form>
        )}
          </div>
        </div>
      </section>

      <section className="container py-16 text-center md:py-24">
        <h2 className="h-section">Got a question?</h2>
        <p className="mt-3 text-body">Choose a topic and we’ll route your message to the right people.</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <IconItem icon={LifeBuoy} title="Support" body="Questions about your account or how something works." card="brand" href="/contact?topic=support#form" cta="Write to support" />
          <IconItem icon={Newspaper} title="Media" body="Press enquiries and information about the platform." card="brand" href="/contact?topic=press#form" cta="Press enquiry" />
          <IconItem icon={CreditCard} title="Payments" body="A donation, a receipt or a refund question." card="brand" href="/contact?topic=donation#form" cta="Ask about a payment" />
        </div>
      </section>
      <div className="bg-sand"><HelpPair /></div>
    </>
  );
}
