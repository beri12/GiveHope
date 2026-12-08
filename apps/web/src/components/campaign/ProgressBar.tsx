'use client';

import { useRef } from 'react';
import clsx from 'clsx';
import { gsap, useGSAP } from '@/lib/gsap';

/** Pink progress bar that fills from 0 when it enters the viewport. */
export function ProgressBar({ pct, className, thick = false }: { pct: number; className?: string; thick?: boolean }) {
  const fill = useRef<HTMLDivElement>(null);
  const width = Math.min(100, Math.max(0, pct));

  useGSAP(() => {
    if (!fill.current) return;
    gsap.fromTo(fill.current, { width: '0%' }, {
      width: `${width}%`, duration: 1.2, ease: 'power3.out',
      scrollTrigger: { trigger: fill.current, start: 'top 95%', once: true },
    });
  }, { dependencies: [width] });

  return (
    <div
      className={clsx('overflow-hidden rounded-full bg-sand', thick ? 'h-2.5' : 'h-1.5', className)}
      role="progressbar" aria-valuenow={width} aria-valuemin={0} aria-valuemax={100}
    >
      <div ref={fill} className="h-full rounded-full bg-brand" style={{ width: `${width}%` }} />
    </div>
  );
}
