'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

/** Counts a number up from 0 when it scrolls into view. */
export function CountUp({ value, prefix = '', suffix = '', decimals = 0, className }: {
  value: number; prefix?: string; suffix?: string; decimals?: number; className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => prefix + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;

  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    const obj = { n: 0 };
    gsap.to(obj, {
      n: value, duration: 1.6, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = fmt(obj.n); },
    });
  }, { dependencies: [value] });

  return <span ref={ref} className={className}>{fmt(value)}</span>;
}
