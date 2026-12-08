'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { Logo } from './Logo';

const NAV = [
  { href: '/explore', label: 'Explore' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="container flex items-center gap-5 py-3.5">
        <Logo />
        <span className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px] font-bold text-muted md:flex">
          <Globe className="h-3.5 w-3.5" /> Global
        </span>

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx('whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold hover:bg-brand-soft hover:no-underline',
                path === n.href ? 'bg-brand-soft text-brand' : 'text-ink')}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/auth" className="px-2.5 py-2 text-sm font-extrabold text-ink hover:no-underline">Sign in</Link>
          <Link href="/create" className="btn-primary px-5 py-2.5 text-sm hover:no-underline">Start a fundraiser</Link>
        </nav>

        <div className="ml-auto flex items-center gap-2 md:hidden">
          <Link href="/create" className="btn-primary px-4 py-2 text-[13px] hover:no-underline">Start</Link>
          <button aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="grid h-11 w-11 place-items-center">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col border-t border-line bg-white px-4 pb-4 md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="border-b border-line px-2 py-3.5 text-base font-extrabold text-ink hover:no-underline">{n.label}</Link>
          ))}
          <Link href="/auth" className="px-2 py-3.5 text-base font-extrabold text-brand hover:no-underline">Sign in</Link>
        </div>
      )}
    </header>
  );
}
