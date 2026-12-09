import clsx from 'clsx';
import { ImageIcon } from 'lucide-react';

/** Files found in public/images when the app was built or started (see next.config.mjs). */
const FILES = (process.env.NEXT_PUBLIC_PHOTOS ?? '').split(',').filter(Boolean);
/** slot → file. A real upload (`home-hero.jpg`) wins over an AI sample (`home-hero.sample.jpg`). */
const BY_SLOT = new Map<string, string>();
for (const f of [...FILES].sort((a, b) => Number(/\.sample\./.test(b)) - Number(/\.sample\./.test(a)))) BY_SLOT.set(f.replace(/(\.sample)?\.[^.]+$/, ''), f);

/** Small corner label on AI-generated sample images so nobody mistakes them for real people or results. */
export function SampleBadge({ at = 'bottom' }: { at?: 'bottom' | 'top' }) {
  return (
    <span className={clsx('pointer-events-none absolute rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white', at === 'top' ? 'left-1/2 top-3 -translate-x-1/2' : 'bottom-2 left-2')}>
      AI sample image
    </span>
  );
}
export const isSample = (src?: string | null) => !!src && /\.sample\./.test(src);

/**
 * A named photo slot. Put `<slot>.jpg` (or .png / .webp / .avif) in `apps/web/public/images/`, then rebuild or
 * restart the web app, and it appears here; until then a neutral placeholder keeps the layout.
 * See public/images/README.md for the list of slots.
 */
export function Photo({ slot, alt = '', className, imgClassName, tone = 'sand', badge = 'bottom' }: { slot: string; alt?: string; className?: string; imgClassName?: string; tone?: 'sand' | 'pink' | 'white'; badge?: 'bottom' | 'top' }) {
  const file = BY_SLOT.get(slot);
  return (
    <div className={clsx('relative overflow-hidden', className)} data-photo-slot={slot}>
      {file ? (
        <>
          <img src={`/images/${file}`} alt={alt} loading="lazy" className={clsx('h-full w-full object-cover', imgClassName)} />
          {isSample(file) && <SampleBadge at={badge} />}
        </>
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
