'use client';

import Link from 'next/link';
import clsx from 'clsx';
import { AlertTriangle, BadgeCheck, Clock, FlaskConical, Inbox, Loader2, ShieldAlert, ShieldQuestion } from 'lucide-react';
import { humanize } from '@/lib/format';

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('h-5 w-5 animate-spin text-muted', className)} aria-label="Loading" />;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-sm font-bold text-muted"><Spinner />{label}</div>;
}

export function ErrorState({ error, onRetry }: { error: Error | string; onRetry?: () => void }) {
  const msg = typeof error === 'string' ? error : error.message;
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-error/30 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-error" />
      <p className="max-w-md text-sm font-bold text-ink">{msg}</p>
      {onRetry && <button onClick={onRetry} className="btn-ghost py-2 text-sm">Try again</button>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-dune bg-white px-6 py-12 text-center">
      <Inbox className="h-6 w-6 text-muted" />
      <p className="font-extrabold">{title}</p>
      {body && <p className="max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function InlineError({ msg }: { msg?: string | null }) {
  return msg ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-error">{msg}</p> : null;
}

/** Labels seeded or example content so nobody mistakes it for real activity. */
export function DemoBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span title="Fictional example data for demonstration" className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-800">
      <FlaskConical className="h-3 w-3" /> Demo
    </span>
  );
}

/** Shows a verification state truthfully: only VERIFIED gets a check mark. */
export function VerificationBadge({ status, compact = false }: { status?: string | null; compact?: boolean }) {
  if (status === 'VERIFIED') return <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-extrabold text-success"><BadgeCheck className="h-3.5 w-3.5" />Verified</span>;
  if (compact) return null;
  if (status === 'PENDING' || status === 'UNDER_REVIEW') return <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-700"><Clock className="h-3.5 w-3.5" />Verification pending</span>;
  if (status === 'SUSPENDED' || status === 'REJECTED') return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-extrabold text-error"><ShieldAlert className="h-3.5 w-3.5" />Not verified</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-xs font-extrabold text-muted"><ShieldQuestion className="h-3.5 w-3.5" />Not verified</span>;
}

const TONES: Record<string, string> = {
  green: 'bg-green-50 text-success', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-error', pink: 'bg-brand-light text-brand-ink', gray: 'bg-surface text-muted', blue: 'bg-sky-50 text-sky-700',
};
const STATUS_TONE: Record<string, keyof typeof TONES> = {
  ACTIVE: 'green', PUBLISHED: 'green', SUCCEEDED: 'green', ACCEPTED: 'green', COMPLETED: 'green', PAID: 'green', APPROVED: 'green', RECEIVED: 'green', VERIFIED: 'green', WON: 'green', FULLY_FUNDED: 'green', OPEN: 'green',
  PENDING_REVIEW: 'amber', PENDING: 'amber', REQUESTED: 'amber', UNDER_REVIEW: 'amber', REQUIRES_ACTION: 'amber', PROCESSING: 'amber', IN_PROGRESS: 'blue', MATCHING: 'blue', DISCUSSION: 'blue', PROPOSAL: 'blue', AGREEMENT_PENDING: 'amber', SHORTLISTED: 'blue', SUBMITTED: 'blue', PLEDGED: 'amber', PARTIALLY_FUNDED: 'blue', SEEKING_FUNDING: 'pink', INTRODUCED: 'blue', DELIVERED: 'blue', REPORTED: 'amber',
  REJECTED: 'red', FAILED: 'red', SUSPENDED: 'red', DECLINED: 'red', CANCELLED: 'red', DISPUTED: 'red', LOST: 'red',
};
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-extrabold', TONES[STATUS_TONE[status] ?? 'gray'])}>{label ?? humanize(status)}</span>;
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full border border-line bg-white px-2.5 py-1 text-xs font-bold text-body">{children}</span>;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx('rounded-lg border border-line bg-white p-5 shadow-soft', className)}>{children}</div>;
}

/** Page title band. "plain" is white (directories), "soft" is the warm sand band from the reference, "dark" is ink. */
export function PageHeader({ eyebrow, title, body, actions, tone = 'plain', center = false }: { eyebrow?: string; title: string; body?: React.ReactNode; actions?: React.ReactNode; tone?: 'plain' | 'soft' | 'dark'; center?: boolean }) {
  return (
    <section className={clsx(tone === 'soft' && 'bg-sand', tone === 'dark' && 'bg-ink text-white', tone === 'plain' && 'bg-white')}>
      <div className={clsx('container flex flex-wrap gap-6 py-12 md:py-14', center ? 'flex-col items-center text-center' : 'items-end justify-between')}>
        <div className={clsx('max-w-2xl', center && 'mx-auto')}>
          {eyebrow && <p className={clsx('mb-2 text-sm font-semibold', tone === 'dark' ? 'text-brand-light' : 'text-brand')}>{eyebrow}</p>}
          <h1 className="text-[clamp(30px,4.2vw,46px)] font-semibold leading-[1.1] tracking-tight">{title}</h1>
          {body && <div className={clsx('mt-3 text-lg', tone === 'dark' ? 'text-neutral-300' : 'text-body')}>{body}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((i) => (
        <button key={i.value} role="tab" aria-selected={value === i.value} onClick={() => onChange(i.value)}
          className={clsx('-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold', value === i.value ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink')}>
          {i.label}{i.count != null && <span className="ml-1.5 rounded-full bg-surface px-1.5 text-xs">{i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Progress({ pct, className }: { pct: number; className?: string }) {
  const w = Math.min(100, Math.max(0, pct));
  return (
    <div className={clsx('h-1.5 overflow-hidden rounded-full bg-dune/70', className)} role="progressbar" aria-valuenow={w} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${w}%` }} />
    </div>
  );
}

/** Numbered pagination as in the reference: round page buttons with a window around the current page. */
export function Pager({ page, pages, onPage, total, pageSize, noun }: { page: number; pages: number; onPage: (p: number) => void; total?: number; pageSize?: number; noun?: string }) {
  if (pages <= 1 && total == null) return null;
  const nums: (number | '…')[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  const from = total != null && pageSize ? (page - 1) * pageSize + 1 : 0;
  const to = total != null && pageSize ? Math.min(total, page * pageSize) : 0;
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-between gap-4" aria-label="Pagination">
      <div className="flex items-center gap-2">
        {pages > 1 && nums.map((n, i) => n === '…' ? <span key={`e${i}`} className="px-1 text-muted">…</span> : (
          <button key={n} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`}
            className={clsx('grid h-8 w-8 place-items-center rounded-full text-sm font-semibold', n === page ? 'bg-brand text-white' : 'bg-dune/70 text-ink hover:bg-brand-light')}>{n}</button>
        ))}
      </div>
      {total != null && total > 0 && <p className="text-sm font-semibold text-ink">{from} – {to} of {total} {noun ?? 'results'}</p>}
    </nav>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={clsx('label', className)}>
      <span>{label}</span>
      {children}
      {hint && <span className="text-xs font-semibold text-muted">{hint}</span>}
    </label>
  );
}

export function SectionTitle({ eyebrow, title, body, href, linkLabel }: { eyebrow?: string; title: string; body?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-sm font-semibold text-brand">{eyebrow}</p>}
        <h2 className="h-section">{title}</h2>
        {body && <p className="mt-2 text-lg text-body">{body}</p>}
      </div>
      {href && <Link href={href} className="inline-flex items-center gap-1 rounded-md bg-dune/60 px-3.5 py-2 text-sm font-semibold text-ink hover:bg-brand-light hover:no-underline">{linkLabel ?? 'See all'} ›</Link>}
    </div>
  );
}

export function Avatar({ name, src, size = 36 }: { name?: string | null; src?: string | null; size?: number }) {
  const initials = (name ?? '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  if (src) return <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  return <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-brand-light font-semibold text-brand-ink" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>;
}
