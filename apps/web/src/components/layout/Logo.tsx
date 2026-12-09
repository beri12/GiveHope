import Link from 'next/link';
import { BRAND } from '@/lib/config';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 hover:no-underline" aria-label={`${BRAND} home`}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#FF1493" />
        <path d="M22 11.5a7 7 0 1 0 1.6 7.5H16" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="23" cy="10" r="2.2" fill="white" />
      </svg>
      <span className={`text-[23px] font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>{BRAND}</span>
    </Link>
  );
}
