import Link from 'next/link';
import { Heart } from 'lucide-react';
import { BRAND } from '@/lib/config';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 hover:no-underline">
      <span className="grid h-[30px] w-[30px] place-items-center rounded-[9px] bg-brand">
        <Heart className="h-[17px] w-[17px] fill-white text-white" />
      </span>
      <span className={`text-[22px] font-black tracking-tight ${light ? 'text-white' : 'text-ink'}`}>{BRAND}</span>
    </Link>
  );
}
