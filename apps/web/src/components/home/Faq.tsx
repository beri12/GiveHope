'use client';

import { useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number>(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  const toggle = (i: number) => {
    const next = open === i ? -1 : i;
    setOpen(next);
    requestAnimationFrame(() => {
      const el = refs.current[next];
      if (el) gsap.fromTo(el, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.4, ease: 'power2.out' });
    });
  };

  return (
    <div className="flex flex-col">
      {items.map((f, i) => (
        <div key={f.q} data-reveal className="border-b border-line">
          <button
            onClick={() => toggle(i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg font-extrabold"
          >
            {f.q}
            <span className="shrink-0 text-2xl font-semibold text-brand">{open === i ? '−' : '+'}</span>
          </button>
          {open === i && (
            <div ref={(el) => { refs.current[i] = el; }} className="overflow-hidden">
              <p className="pb-5 text-base leading-relaxed text-body">{f.a}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
