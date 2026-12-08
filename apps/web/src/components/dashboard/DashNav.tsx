'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { useAuth } from '@/lib/auth';

type Item = { href: string; label: string; show?: boolean };

/** Horizontal dashboard navigation. Items appear according to the member's account types and data. */
export function DashNav() {
  const { user, can } = useAuth();
  const path = usePathname();
  if (!user) return null;
  const r = new Set(user.roles);
  const items: Item[] = [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/giving', label: 'My giving' },
    { href: '/dashboard/fundraising', label: 'Fundraisers' },
    { href: '/dashboard/innovations', label: 'Ideas' },
    { href: '/dashboard/projects', label: 'Projects' },
    { href: '/dashboard/opportunities', label: 'Opportunities' },
    { href: '/dashboard/partnerships', label: 'Partnerships' },
    { href: '/dashboard/provider', label: 'Service provider', show: r.has('SERVICE_PROVIDER') || r.has('MENTOR') || !!user.providerProfile },
    { href: '/dashboard/organizations', label: 'Organizations' },
    { href: '/dashboard/verification', label: 'Verification' },
    { href: '/dashboard/settings', label: 'Settings' },
    { href: '/admin', label: 'Admin console', show: can('admin.access') },
  ];
  return (
    <nav aria-label="Dashboard" className="border-b border-line bg-white">
      <div className="container flex gap-1 overflow-x-auto py-2">
        {items.filter((i) => i.show !== false).map((i) => {
          const active = i.href === '/dashboard' ? path === '/dashboard' : path.startsWith(i.href);
          return <Link key={i.href} href={i.href} aria-current={active ? 'page' : undefined} className={clsx('whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-extrabold hover:no-underline', active ? 'bg-ink text-white' : 'text-body hover:bg-surface')}>{i.label}</Link>;
        })}
      </div>
    </nav>
  );
}
