import clsx from 'clsx';
import { isSample, SampleBadge } from '@/components/ui/Photo';

const PALETTES: Record<string, [string, string]> = {
  fundraising: ['#F6F0E7', '#FFE4F1'], innovation: ['#F6F0E7', '#E0F2FE'], project: ['#F6F0E7', '#DCFCE7'],
  opportunity: ['#F6F0E7', '#FEF3C7'], partner: ['#F6F0E7', '#EDE9FE'], org: ['#F6F0E7', '#EDE4D6'],
};

/** Shows the uploaded image, or a neutral module-coloured panel (never stock photos presented as real). */
export function Cover({ src, alt, className, kind = 'fundraising', label }: { src?: string | null; alt: string; className?: string; kind?: keyof typeof PALETTES; label?: string }) {
  if (src && isSample(src)) return (
    <div className={clsx('relative h-full w-full', className)}>
      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
      <SampleBadge />
    </div>
  );
  if (src) return <img src={src} alt={alt} className={clsx('h-full w-full object-cover', className)} loading="lazy" />;
  const [a, b] = PALETTES[kind] ?? PALETTES.fundraising;
  return (
    <div role="img" aria-label={alt} className={clsx('relative flex h-full w-full items-end overflow-hidden p-4', className)} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <svg className="absolute -right-6 -top-6 h-40 w-40 opacity-40" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="48" fill="white" /><circle cx="50" cy="50" r="28" fill={b} /></svg>
      {label && <span className="relative line-clamp-2 rounded bg-white/70 px-2 py-0.5 text-xs font-semibold text-ink/70">{label}</span>}
    </div>
  );
}
