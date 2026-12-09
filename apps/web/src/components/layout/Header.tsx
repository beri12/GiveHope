'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Bell, ChevronDown, Handshake, HeartHandshake, Lightbulb, LogOut, Menu, MessageSquare, PenLine, Rocket, Search, Shield, X, FolderKanban, LayoutDashboard } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '@/lib/auth';
import { Avatar } from '@/components/ui';

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/explore', label: 'Explore' },
  { href: '/fundraisers', label: 'Fundraisers' },
  { href: '/innovations', label: 'Innovations' },
  { href: '/projects', label: 'Projects' },
  { href: '/opportunities', label: 'Opportunities' },
  { href: '/partners', label: 'Find Partners' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/about', label: 'About' },
];

export const START = [
  { href: '/create', label: 'Start a fundraiser', body: 'Raise money for a person, cause or community.', icon: HeartHandshake },
  { href: '/innovations/new', label: 'Submit an idea', body: 'Share an innovation and find support.', icon: Lightbulb },
  { href: '/projects/new', label: 'Create a project', body: 'Plan budgets and milestones, seek funding.', icon: FolderKanban },
  { href: '/partners/request', label: 'Request a partner', body: 'Ask facilitators to find the right expert.', icon: Handshake },
];

function useClickAway(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open, close]);
  return ref;
}

export function Header() {
  const path = usePathname();
  const router = useRouter();
  const { user, ready, logout, can } = useAuth();
  const [mobile, setMobile] = useState(false);
  const [start, setStart] = useState(false);
  const [menu, setMenu] = useState(false);
  const startRef = useClickAway(start, () => setStart(false));
  const menuRef = useClickAway(menu, () => setMenu(false));
  useEffect(() => { setMobile(false); setStart(false); setMenu(false); }, [path]);
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-5 py-3 lg:px-8">
        <Logo />
        <nav className="ml-auto hidden items-center min-[1340px]:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={clsx('whitespace-nowrap px-2 py-2 text-[14px] font-medium hover:text-brand hover:no-underline', active(n.href) ? 'text-brand' : 'text-ink')}>{n.label}</Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 min-[1340px]:ml-2">
          <Link href="/search" aria-label="Search" className="grid h-10 w-10 place-items-center rounded-md text-ink hover:bg-sand"><Search className="h-[18px] w-[18px]" /></Link>
          <div ref={startRef} className="relative hidden sm:block">
            <button onClick={() => setStart(!start)} aria-expanded={start} aria-haspopup="menu" className="btn-primary px-4 py-2.5 text-sm"><PenLine className="h-4 w-4" />Start Something <ChevronDown className="h-4 w-4" /></button>
            {start && (
              <div role="menu" className="absolute right-0 mt-2 w-80 rounded-lg border border-line bg-white p-2 shadow-float">
                {START.map((s) => (
                  <Link key={s.href} role="menuitem" href={s.href} className="flex gap-3 rounded-xl p-3 text-ink hover:bg-sand hover:no-underline">
                    <s.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                    <span><span className="block text-sm font-black">{s.label}</span><span className="text-xs text-muted">{s.body}</span></span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {ready && !user && (
            <>
              <span className="hidden overflow-hidden rounded-md md:flex">
                <Link href="/auth" className="whitespace-nowrap bg-brand-light px-4 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand hover:text-white hover:no-underline">Sign In</Link>
                <Link href="/auth?mode=register" className="whitespace-nowrap bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black hover:no-underline">Get Started</Link>
              </span>
            </>
          )}
          {user && (
            <>
              <Link href="/messages" aria-label="Messages" className="hidden h-10 w-10 place-items-center rounded-full hover:bg-sand md:grid"><MessageSquare className="h-[18px] w-[18px]" /></Link>
              <Link href="/notifications" aria-label={`Notifications${user.unreadNotifications ? `, ${user.unreadNotifications} unread` : ''}`} className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-sand">
                <Bell className="h-[18px] w-[18px]" />
                {!!user.unreadNotifications && <span className="absolute right-1.5 top-1.5 min-w-[16px] rounded-full bg-brand px-1 text-center text-[10px] font-black leading-4 text-white">{user.unreadNotifications > 9 ? '9+' : user.unreadNotifications}</span>}
              </Link>
              <div ref={menuRef} className="relative">
                <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu" aria-label="Account menu" className="flex items-center gap-1 rounded-full p-1 hover:bg-sand">
                  <Avatar name={user.name} src={user.avatarUrl} size={32} />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 mt-2 w-60 rounded-2xl border border-line bg-white p-2 shadow-float">
                    <p className="truncate px-3 pb-2 pt-1 text-sm font-black">{user.name}<span className="block truncate text-xs font-semibold text-muted">{user.email}</span></p>
                    <MenuLink href="/dashboard" icon={LayoutDashboard}>Dashboard</MenuLink>
                    <MenuLink href="/messages" icon={MessageSquare}>Messages</MenuLink>
                    <MenuLink href="/dashboard/settings" icon={Rocket}>Profile &amp; settings</MenuLink>
                    {can('admin.access') && <MenuLink href="/admin" icon={Shield}>Admin console</MenuLink>}
                    <button role="menuitem" onClick={async () => { await logout(); router.push('/'); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-sand"><LogOut className="h-4 w-4" />Sign out</button>
                  </div>
                )}
              </div>
            </>
          )}
          <button aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile(!mobile)} className="grid h-10 w-10 place-items-center min-[1340px]:hidden">{mobile ? <X /> : <Menu />}</button>
        </div>
      </div>

      {mobile && (
        <div className="max-h-[80vh] overflow-y-auto border-t border-line bg-white px-4 pb-5 min-[1340px]:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV.map((n) => <Link key={n.href} href={n.href} className={clsx('border-b border-line px-2 py-3 text-base font-extrabold hover:no-underline', active(n.href) ? 'text-brand' : 'text-ink')}>{n.label}</Link>)}
          </nav>
          <p className="mt-4 px-2 text-xs font-black uppercase tracking-wide text-muted">Start Something</p>
          {START.map((s) => <Link key={s.href} href={s.href} className="flex items-center gap-2 px-2 py-2.5 font-bold text-ink hover:no-underline"><s.icon className="h-4 w-4 text-brand" />{s.label}</Link>)}
          {ready && !user && (
            <div className="mt-4 flex gap-2">
              <Link href="/auth" className="btn-ghost flex-1 py-2.5 text-sm hover:no-underline">Sign In</Link>
              <Link href="/auth?mode=register" className="btn-primary flex-1 py-2.5 text-sm hover:no-underline">Get Started</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon: Icon, children }: { href: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return <Link role="menuitem" href={href} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-ink hover:bg-sand hover:no-underline"><Icon className="h-4 w-4" />{children}</Link>;
}
