'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line rounded-lg bg-white shadow-soft ring-1 ring-black/[.03]">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            <span className="flex items-start gap-3"><ChevronDown className={`mt-0.5 h-5 w-5 shrink-0 text-brand transition-transform ${open === i ? 'rotate-180' : '-rotate-90'}`} />{q}</span>
          </button>
          {open === i && <p className="px-5 pb-5 pl-[52px] text-body">{a}</p>}
        </div>
      ))}
    </div>
  );
}
