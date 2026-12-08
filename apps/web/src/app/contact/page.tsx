'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { SUPPORT_EMAIL } from '@/lib/config';
import { Field, InlineError, Loading, PageHeader } from '@/components/ui';
import { Select } from '@/components/forms';

const TOPICS: [string, string][] = [
  ['general', 'General question'], ['account', 'My account'], ['donation', 'A donation or receipt'], ['fundraiser', 'My fundraiser'],
  ['verification', 'Verification'], ['partnership', 'Partnerships or services'], ['safety', 'Safety concern or suspected fraud'], ['story', 'Share an impact story'], ['press', 'Press and media'],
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
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <PageHeader eyebrow="Contact" title="Get in touch" body="Messages go to the Givora support team. We read every message; response times depend on the team’s availability." />
      <div className="container grid max-w-5xl gap-10 py-10 md:grid-cols-[1.4fr_1fr]">
        {state === 'sent' ? (
          <div role="status" className="rounded-3xl bg-surface p-8"><p className="text-xl font-black">Thank you — your message was sent.</p><p className="mt-2 text-body">We will reply to {user?.email ?? f.email}.</p></div>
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
            {f.topic === 'story' && <p className="rounded-xl bg-brand-soft p-3 text-sm">Impact stories are published only with your written consent, and we check details with you before anything appears on the site.</p>}
            {f.topic === 'safety' && <p className="rounded-xl bg-amber-50 p-3 text-sm">If someone is in immediate danger, contact your local emergency services first. To flag specific content, you can also use the “Report” link on that page.</p>}
            <Field label="Message"><textarea className="field" rows={7} required minLength={10} maxLength={4000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
            <p className="text-xs text-muted">Never include card numbers or passwords.</p>
            <InlineError msg={err} />
            <button className="btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button>
          </form>
        )}
        <aside className="space-y-4 text-sm">
          <div className="rounded-2xl border border-line p-5"><p className="font-black">Before you write</p><p className="mt-1 text-body">Many answers are in the <a href="/help" className="font-bold">Help Center</a>.</p></div>
          {SUPPORT_EMAIL && <div className="rounded-2xl border border-line p-5"><p className="font-black">Email</p><a href={`mailto:${SUPPORT_EMAIL}`} className="font-bold">{SUPPORT_EMAIL}</a></div>}
        </aside>
      </div>
    </>
  );
}
