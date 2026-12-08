import clsx from 'clsx';
import { ImageIcon } from 'lucide-react';

/** Campaign/hero image. Shows a neutral sand placeholder until a real URL exists. */
export function Cover({ src, alt, className, label }: { src?: string | null; alt: string; className?: string; label?: string }) {
  if (src) return <img src={src} alt={alt} className={clsx('h-full w-full object-cover', className)} loading="lazy" />;
  return (
    <div className={clsx('flex h-full w-full flex-col items-center justify-center gap-2 bg-sand text-[#B8AE9C]', className)} aria-label={alt}>
      <ImageIcon className="h-7 w-7" />
      {label && <span className="text-xs font-bold">{label}</span>}
    </div>
  );
}
