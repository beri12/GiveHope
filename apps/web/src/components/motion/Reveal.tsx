'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Vertical offset each [data-reveal] child travels in from. */
  y?: number;
  stagger?: number;
  /** Re-run when these change (e.g. a filtered result list). */
  deps?: unknown[];
  /** Animate immediately instead of on scroll. */
  immediate?: boolean;
};

/** Fades and lifts every descendant marked `data-reveal` when the block scrolls into view. */
export function Reveal({ children, className, y = 28, stagger = 0.08, deps = [], immediate = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const targets = ref.current?.querySelectorAll('[data-reveal]');
      if (!targets?.length) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(targets, { autoAlpha: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        targets,
        { autoAlpha: 0, y },
        {
          autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger,
          ...(immediate ? {} : { scrollTrigger: { trigger: ref.current, start: 'top 85%', once: true } }),
        },
      );
    },
    { scope: ref, dependencies: deps, revertOnUpdate: true },
  );

  return <div ref={ref} className={className}>{children}</div>;
}
