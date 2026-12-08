'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-extrabold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {q}<ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
          </button>
          {open === i && <p className="px-5 pb-5 text-body">{a}</p>}
        </div>
      ))}
    </div>
  );
}
