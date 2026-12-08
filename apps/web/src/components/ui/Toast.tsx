'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';

const Ctx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback((m: string) => {
    clearTimeout(timer.current);
    setMsg(m);
    timer.current = setTimeout(() => setMsg(''), 2400);
  }, []);

  useEffect(() => {
    if (msg && ref.current) gsap.fromTo(ref.current, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: 'back.out(2)' });
  }, [msg]);

  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <div ref={ref} role="status" className="fixed bottom-7 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-5 py-3 font-extrabold text-white shadow-float">
          {msg}
        </div>
      )}
    </Ctx.Provider>
  );
}
