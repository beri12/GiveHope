'use client';

import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Field } from '@/components/ui';
import { humanize } from '@/lib/format';

export function Steps({ steps, current, onJump }: { steps: string[]; current: number; onJump?: (i: number) => void }) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s}>
          <button type="button" disabled={!onJump || i > current} onClick={() => onJump?.(i)} aria-current={i === current ? 'step' : undefined}
            className={clsx('flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold', i === current ? 'bg-ink text-white' : i < current ? 'bg-brand-light text-brand-ink' : 'bg-surface text-muted')}>
            {i < current ? <Check className="h-3.5 w-3.5" /> : <span>{i + 1}</span>}{s}
          </button>
        </li>
      ))}
    </ol>
  );
}

export function Select({ label, value, onChange, options, hint, required, empty = 'Choose…' }: { label: string; value: string; onChange: (v: string) => void; options: (string | [string, string])[]; hint?: string; required?: boolean; empty?: string }) {
  return (
    <Field label={label} hint={hint}>
      <select className="field" value={value} required={required} onChange={(e) => onChange(e.target.value)}>
        <option value="">{empty}</option>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, humanize(o)]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </Field>
  );
}

export function MultiPick({ label, value, onChange, options, max }: { label: string; value: string[]; onChange: (v: string[]) => void; options: string[]; max?: number }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-extrabold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return <button type="button" key={o} aria-pressed={on} disabled={!on && !!max && value.length >= max} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={clsx('chip', on ? 'border-ink bg-ink text-white' : 'border-line bg-white')}>{humanize(o)}</button>;
        })}
      </div>
    </fieldset>
  );
}

/** Lets a user publish on behalf of an organization they edit. */
export function OrgPicker({ value, onChange, label = 'Publish on behalf of' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const { user } = useAuth();
  const orgs = (user?.organizations ?? []).filter((m) => ['OWNER', 'ADMIN', 'EDITOR'].includes(m.role));
  if (!orgs.length) return null;
  return <Select label={label} value={value} onChange={onChange} empty="Myself" options={orgs.map((m) => [m.organization.id, m.organization.name])} />;
}

export const URL_HINT = 'Paste a link (https://…). File uploads are not available on this server yet.';
export const lines = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
