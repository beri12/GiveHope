import clsx from 'clsx';
import { ImageIcon } from 'lucide-react';

/** Files found in public/images when the app was built or started (see next.config.mjs). */
const FILES = (process.env.NEXT_PUBLIC_PHOTOS ?? '').split(',').filter(Boolean);
const BY_SLOT = new Map(FILES.map((f) => [f.replace(/\.[^.]+$/, ''), f]));

/**
 * A named photo slot. Put `<slot>.jpg` (or .png / .webp / .avif) in `apps/web/public/images/`, then rebuild or
 * restart the web app, and it appears here; until then a neutral placeholder keeps the layout.
 * See public/images/README.md for the list of slots.
 */
export function Photo({ slot, alt = '', className, imgClassName, tone = 'sand' }: { slot: string; alt?: string; className?: string; imgClassName?: string; tone?: 'sand' | 'pink' | 'white' }) {
  const file = BY_SLOT.get(slot);
  return (
    <div className={clsx('relative overflow-hidden', className)} data-photo-slot={slot}>
      {file ? (
        <img src={`/images/${file}`} alt={alt} loading="lazy" className={clsx('h-full w-full object-cover', imgClassName)} />
      ) : (
        <div role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}
          className={clsx('flex h-full w-full flex-col items-center justify-center gap-2', tone === 'pink' ? 'bg-brand-soft text-brand/40' : tone === 'white' ? 'bg-white text-dune' : 'bg-dune/60 text-ink/25')}>
          <svg className="absolute -bottom-10 -right-10 h-48 w-48 opacity-50" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="50" fill="currentColor" opacity=".25" /></svg>
          <ImageIcon className="h-8 w-8" />
          {process.env.NODE_ENV !== 'production' && <span className="relative text-xs font-medium text-ink/40">{slot}</span>}
        </div>
      )}
    </div>
  );
}
