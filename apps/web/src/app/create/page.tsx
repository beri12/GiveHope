'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError, tokens } from '@/lib/api';
import { CATEGORIES, REGIONS, categoryLabel } from '@/lib/categories';
import { money } from '@/lib/format';
import type { CategoryKey } from '@/lib/types';
import { gsap } from '@/lib/gsap';
import { useToast } from '@/components/ui/Toast';

const DRAFT_KEY = 'gh_draft';
const STEPS = ['Basics', 'Goal', 'Story', 'Review'];
type Draft = { category: CategoryKey; location: string; region: string; goal: number; title: string; story: string };
const EMPTY: Draft = { category: 'COMMUNITY', location: '', region: 'United States', goal: 5000, title: '', story: '' };

export default function CreatePage() {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [d, setD] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [slug, setSlug] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (saved) setD({ ...EMPTY, ...JSON.parse(saved) });
  }, []);
  useEffect(() => { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); }, [d]);
  useEffect(() => {
    if (panel.current) gsap.fromTo(panel.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' });
  }, [step]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const valid = [true, !!d.location.trim(), d.goal >= 100, d.title.trim().length >= 8 && d.story.trim().length >= 20, true][step];

  const publish = async () => {
    if (!tokens.get()) {
      toast('Sign in to publish your fundraiser');
      router.push('/auth?next=/create');
      return;
    }
    setBusy(true); setError('');
    try {
      const c = await api.createCampaign({ title: d.title, story: d.story, category: d.category, location: d.location, region: d.region, goal: d.goal });
      sessionStorage.removeItem(DRAFT_KEY);
      setSlug(c.slug);
      setStep(5);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { router.push('/auth?next=/create'); return; }
      setError(e instanceof ApiError ? e.message : 'Could not publish. Please try again.');
    } finally { setBusy(false); }
  };

  const next = () => (step === 4 ? publish() : setStep(step + 1));

  return (
    <div className="min-h-[80vh] bg-cream pb-24 pt-8">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-start gap-7 px-6">
        <div className="flex flex-[3_1_480px] flex-col gap-6 rounded-3xl bg-white p-[clamp(22px,4vw,40px)]">
          <ol className="flex gap-1.5">
            {STEPS.map((l, i) => (
              <li key={l} className="flex flex-1 flex-col gap-1.5">
                <span className={clsx('h-1 rounded-full', i < step ? 'bg-brand' : 'bg-line')} />
                <span className={clsx('text-xs font-extrabold', i < step ? 'text-ink' : 'text-neutral-400')}>{l}</span>
              </li>
            ))}
          </ol>

          <div ref={panel} className="flex flex-col gap-6">
            {step === 1 && (
              <>
                <header><h1 className="text-[28px] font-black tracking-tight">What are you raising money for?</h1><p className="mt-1.5 text-muted">Pick the cause that fits best. You can change it later.</p></header>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2.5">
                  {CATEGORIES.map(({ key, label, icon: Icon }) => (
                    <button key={key} onClick={() => set('category', key)}
                      className={clsx('flex items-center gap-2.5 rounded-[14px] border-2 p-3.5 text-left text-sm font-extrabold', d.category === key ? 'border-brand bg-brand-soft' : 'border-line')}>
                      <Icon className="h-5 w-5 shrink-0 text-brand" />{label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                  <label className="label">Where will the funds go?<input className="field" value={d.location} onChange={(e) => set('location', e.target.value)} placeholder="City, state or country" /></label>
                  <label className="label">Region
                    <select className="field" value={d.region} onChange={(e) => set('region', e.target.value)}>
                      {REGIONS.filter((r) => r !== 'Anywhere').map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </label>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <header><h1 className="text-[28px] font-black tracking-tight">Set your fundraising goal</h1><p className="mt-1.5 text-muted">Keep it realistic. You can raise it once you&apos;re close.</p></header>
                <label className="flex items-center rounded-[14px] border-2 border-line px-[18px]">
                  <span className="text-[28px] font-black text-muted">$</span>
                  <input type="number" min={100} value={d.goal || ''} onChange={(e) => set('goal', Math.floor(Number(e.target.value) || 0))}
                    aria-label="Goal amount" className="min-w-0 flex-1 px-2 py-3.5 text-4xl font-black focus-visible:ring-0" />
                  <span className="font-extrabold text-muted">USD</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {[2500, 5000, 10000, 25000].map((g) => (
                    <button key={g} onClick={() => set('goal', g)} className={clsx('chip', d.goal === g ? 'border-brand text-brand' : 'border-line hover:border-brand')}>{money(g * 100)}</button>
                  ))}
                </div>
                <div className="flex gap-3 rounded-[14px] bg-brand-soft p-4 text-sm leading-normal text-body">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-brand" />
                  Funds go directly to your verified bank account. Personal fundraisers have no platform fee; a standard processing fee applies.
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <header><h1 className="text-[28px] font-black tracking-tight">Tell your story</h1><p className="mt-1.5 text-muted">Explain who you&apos;re raising for and how the money will help.</p></header>
                <label className="label">Fundraiser title<input className="field font-semibold" maxLength={120} value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Free summer coding camp for kids" /></label>
                <label className="label">Story
                  <textarea rows={8} className="field resize-y leading-relaxed" value={d.story} onChange={(e) => set('story', e.target.value)}
                    placeholder="Who is this for, what happened, and how will the money be used?" />
                  <span className="text-xs font-semibold text-muted">{d.story.length} characters · at least 20</span>
                </label>
                <p className="text-sm text-muted">You can add a cover photo, gallery and video from your dashboard after publishing.</p>
              </>
            )}

            {step === 4 && (
              <>
                <header><h1 className="text-[28px] font-black tracking-tight">Review and publish</h1><p className="mt-1.5 text-muted">This is how supporters will see your fundraiser.</p></header>
                <dl className="rounded-2xl border border-line">
                  {[['Cause', categoryLabel(d.category)], ['Location', `${d.location} · ${d.region}`], ['Goal', money(d.goal * 100)], ['Title', d.title]].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 border-b border-line px-[18px] py-3.5 last:border-0">
                      <dt className="font-bold text-muted">{k}</dt><dd className="text-right font-extrabold">{v}</dd>
                    </div>
                  ))}
                </dl>
                {error && <p className="text-sm font-bold text-error">{error}</p>}
              </>
            )}

            {step === 5 && (
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <span className="grid h-[76px] w-[76px] place-items-center rounded-full bg-green-100"><Check className="h-9 w-9 text-success" strokeWidth={2.6} /></span>
                <h1 className="text-[32px] font-black">Your fundraiser is live</h1>
                <p className="max-w-[420px] text-[17px] text-body">Share it with five friends in the next hour. Early donations build momentum.</p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Link href={`/campaigns/${slug}`} className="btn-primary hover:no-underline">View fundraiser</Link>
                  <Link href="/dashboard" className="btn-outline hover:no-underline">Go to dashboard</Link>
                </div>
              </div>
            )}
          </div>

          {step < 5 && (
            <div className="flex justify-between gap-3 border-t border-line pt-5">
              <button onClick={() => (step > 1 ? setStep(step - 1) : router.push('/'))} className="btn-ghost">Back</button>
              <button disabled={!valid || busy} onClick={next} className="btn-primary px-7 font-black">
                {step === 4 ? (busy ? 'Publishing…' : 'Publish fundraiser') : 'Continue'}
              </button>
            </div>
          )}
        </div>

        <aside className="sticky top-[90px] flex flex-[2_1_300px] flex-col gap-2.5">
          <div className="pl-1 text-[13px] font-extrabold uppercase tracking-[0.08em] text-muted">Live preview</div>
          <article className="overflow-hidden rounded-2xl bg-white">
            <div className="grid h-[180px] place-items-center bg-sand text-sm font-bold text-[#B8AE9C]">Cover photo</div>
            <div className="flex flex-col gap-2.5 p-[18px]">
              <div className="flex justify-between text-[13px] font-bold text-muted"><span>{categoryLabel(d.category)}</span><span>{d.location}</span></div>
              <div className="text-lg font-black leading-tight">{d.title || 'Your fundraiser title'}</div>
              <p className="line-clamp-3 text-sm leading-normal text-muted">{d.story || 'Your story will appear here.'}</p>
              <div className="h-1.5 rounded-full bg-sand" />
              <div className="text-sm"><b>$0</b> <span className="text-muted">of {money(d.goal * 100)}</span></div>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
