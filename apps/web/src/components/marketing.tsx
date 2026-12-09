import Link from 'next/link';
import clsx from 'clsx';
import { ArrowRight, BookOpen, LifeBuoy } from 'lucide-react';
import { Photo } from '@/components/ui/Photo';

type Icon = React.ComponentType<{ className?: string }>;

/** Centred title on the warm band with a wide photo underneath (reference About / Guide / Careers). */
export function CenterHero({ title, body, slot, children, arch = false }: { title: string; body?: React.ReactNode; slot?: string; children?: React.ReactNode; arch?: boolean }) {
  return (
    <section className="bg-sand">
      <div className="container pt-14 text-center md:pt-20">
        <h1 className="mx-auto max-w-3xl text-[clamp(34px,5vw,56px)] font-semibold leading-[1.08] tracking-tight">{title}</h1>
        {body && <div className="mx-auto mt-4 max-w-2xl text-lg text-body">{body}</div>}
        {children}
      </div>
      {slot ? <div className="container mt-10"><Photo slot={slot} alt="" className={clsx('mx-auto h-[240px] max-w-4xl md:h-[340px]', arch ? 'rounded-t-[999px]' : 'rounded-t-lg')} /></div> : <div className="h-14 md:h-20" />}
    </section>
  );
}

/** Text on the left, photo on a warm half-panel (reference Team / Contact / Impact). `brand` paints the text side pink. */
export function SplitHero({ eyebrow, title, body, actions, slot, brand = false, children }: { eyebrow?: string; title: string; body?: React.ReactNode; actions?: React.ReactNode; slot: string; brand?: boolean; children?: React.ReactNode }) {
  return (
    <section className={clsx('grid lg:grid-cols-2', brand ? 'bg-brand text-white' : 'bg-white')}>
      <div className="flex flex-col justify-center px-6 py-14 sm:px-10 lg:py-20 lg:pl-[max(2rem,calc((100vw-1240px)/2+1.5rem))] lg:pr-12">
        {eyebrow && <p className={clsx('text-sm font-semibold', brand ? 'text-white/80' : 'text-brand')}>{eyebrow}</p>}
        <h1 className="mt-2 text-[clamp(34px,4.6vw,54px)] font-semibold leading-[1.08] tracking-tight">{title}</h1>
        {body && <div className={clsx('mt-4 max-w-lg text-lg', brand ? 'text-white/85' : 'text-body')}>{body}</div>}
        {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
        {children}
      </div>
      <div className="bg-sand p-6 sm:p-10 lg:p-14"><Photo slot={slot} alt="" className="mx-auto aspect-[4/3] h-full max-h-[440px] w-full rounded-lg" /></div>
    </section>
  );
}

export function SectionHead({ title, body, center = true, className }: { title: string; body?: React.ReactNode; center?: boolean; className?: string }) {
  return (
    <div className={clsx('mb-12', center && 'text-center', className)}>
      <h2 className="h-section">{title}</h2>
      {body && <div className={clsx('mt-3 max-w-2xl text-body', center && 'mx-auto')}>{body}</div>}
    </div>
  );
}

/** Round pink icon, title, text. `card` puts it on a white or sand card. */
export function IconItem({ icon: I, title, body, card, href, cta, align = 'center' }: { icon: Icon; title: string; body: React.ReactNode; card?: 'white' | 'sand' | 'brand'; href?: string; cta?: string; align?: 'center' | 'left' }) {
  const inner = (
    <>
      <span className={clsx('grid h-14 w-14 place-items-center rounded-full', align === 'center' && 'mx-auto', card === 'brand' ? 'bg-white text-brand' : 'bg-brand text-white')}><I className="h-6 w-6" /></span>
      <h3 className="mt-5 text-xl font-semibold">{title}</h3>
      <div className={clsx('mt-2 text-sm', card === 'brand' ? 'text-white/85' : 'text-body')}>{body}</div>
      {href && cta && <span className={clsx('mt-4 inline-flex items-center gap-1 text-sm font-semibold', card === 'brand' ? 'text-white' : 'text-brand')}>{cta} <ArrowRight className="h-4 w-4" /></span>}
    </>
  );
  const cls = clsx('block', align === 'center' && 'text-center', card && 'rounded-lg p-8', card === 'white' && 'bg-white shadow-soft', card === 'sand' && 'bg-sand', card === 'brand' && 'bg-brand text-white', href && 'text-ink transition-shadow hover:no-underline hover:shadow-card', card === 'brand' && href && 'text-white');
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

/** Full-width pink band holding white cards (reference Help Center "Choose a department"). */
export function BrandBand({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return (
    <section className="bg-brand py-16 md:py-24">
      <div className="container">
        <h2 className="h-section text-center text-white">{title}</h2>
        {body && <p className="mx-auto mt-3 max-w-2xl text-center text-white/85">{body}</p>}
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

/** Warm card with copy, one button and a photo (reference "Start one today!" / "Still no luck?"). */
export function CtaCard({ title, body, href, label, slot, icon: I }: { title: string; body: string; href: string; label: string; slot: string; icon?: Icon }) {
  return (
    <section className="container py-16 md:py-24">
      <div className="grid items-center overflow-hidden rounded-lg bg-sand md:grid-cols-[1.1fr_1fr]">
        <div className="p-8 md:p-12">
          <h2 className="text-3xl font-semibold">{title}</h2>
          <p className="mt-3 max-w-md text-body">{body}</p>
          <Link href={href} className="btn-primary mt-6 px-4 py-2.5 text-sm hover:no-underline">{I && <I className="h-4 w-4" />}{label}</Link>
        </div>
        <Photo slot={slot} alt="" className="h-60 md:h-full md:min-h-[280px]" />
      </div>
    </section>
  );
}

/** "Documentation / Support desk" pair used at the foot of the help pages. */
export function HelpPair() {
  return (
    <section className="container grid gap-10 py-16 md:grid-cols-2 md:py-20">
      {[
        { icon: BookOpen, title: 'Guides', body: 'Step-by-step guides for every part of the platform.', href: '/how-it-works', label: 'Read the guide' },
        { icon: LifeBuoy, title: 'Support desk', body: 'Write to the support team about your account, a donation or a fundraiser.', href: '/contact?topic=support', label: 'Contact support' },
      ].map((x) => (
        <div key={x.title}>
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-light text-brand"><x.icon className="h-6 w-6" /></span>
          <h2 className="mt-5 text-2xl font-semibold">{x.title}</h2>
          <p className="mt-2 text-body">{x.body}</p>
          <Link href={x.href} className="btn-primary mt-5 px-4 py-2.5 text-sm hover:no-underline">{x.label} ›</Link>
        </div>
      ))}
    </section>
  );
}

/** Live numbers on the pink band. Values must come from platform records. */
export function StatBand({ items, note }: { items: { label: string; value: React.ReactNode }[]; note?: string }) {
  return (
    <section className="bg-brand py-14 text-white">
      <div className="container">
        <dl className="grid gap-8 text-center sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
          {items.map((i) => <div key={i.label}><dd className="text-4xl font-semibold md:text-5xl">{i.value}</dd><dt className="mt-2 text-sm text-white/85">{i.label}</dt></div>)}
        </dl>
        {note && <p className="mt-8 text-center text-xs text-white/75">{note}</p>}
      </div>
    </section>
  );
}
