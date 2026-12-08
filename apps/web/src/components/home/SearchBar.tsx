'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search } from 'lucide-react';
import clsx from 'clsx';

/** Search box that routes to /explore?q=… */
export function SearchBar({ variant = 'pill', placeholder = 'Search fundraisers by name, cause or city', className }: {
  variant?: 'pill' | 'large' | 'compact'; placeholder?: string; className?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/explore${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      className={clsx(
        'flex w-full items-center gap-2',
        variant === 'pill' && 'rounded-full border border-line bg-white py-1.5 pl-5 pr-1.5 shadow-[0_10px_30px_rgba(23,23,23,.06)]',
        variant === 'large' && 'rounded-[20px] bg-cream py-2.5 pl-6 pr-2.5',
        variant === 'compact' && 'rounded-2xl border border-line bg-white py-1.5 pl-4 pr-1.5',
        className,
      )}
    >
      <Search className={clsx('shrink-0', variant === 'large' ? 'h-[22px] w-[22px] text-ink' : 'h-[18px] w-[18px] text-muted')} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Search fundraisers"
        className={clsx('min-w-0 flex-1 bg-transparent px-1 focus-visible:ring-0',
          variant === 'large' ? 'py-3.5 text-[clamp(16px,2vw,22px)] font-bold' : 'py-2.5 text-base')}
      />
      <button type="submit" className={clsx('whitespace-nowrap font-extrabold text-white',
        variant === 'large' ? 'rounded-2xl bg-brand px-6 py-4 hover:bg-brand-hover' :
        variant === 'compact' ? 'rounded-xl bg-ink px-4 py-2.5 text-sm' : 'rounded-full bg-ink px-5 py-3 text-sm')}>
        Search
      </button>
    </form>
  );
}
