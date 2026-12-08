import clsx from 'clsx';

const PALETTES: Record<string, [string, string]> = {
  fundraising: ['#FFE4F1', '#FFC2DF'], innovation: ['#E0F2FE', '#C7D2FE'], project: ['#DCFCE7', '#BBF7D0'],
  opportunity: ['#FEF3C7', '#FDE68A'], partner: ['#EDE9FE', '#DDD6FE'], org: ['#F5F5F4', '#E7E5E4'],
};

/** Shows the uploaded image, or a neutral module-coloured panel (never stock photos presented as real). */
export function Cover({ src, alt, className, kind = 'fundraising', label }: { src?: string | null; alt: string; className?: string; kind?: keyof typeof PALETTES; label?: string }) {
  if (src) return <img src={src} alt={alt} className={clsx('h-full w-full object-cover', className)} loading="lazy" />;
  const [a, b] = PALETTES[kind] ?? PALETTES.fundraising;
  return (
    <div role="img" aria-label={alt} className={clsx('relative flex h-full w-full items-end overflow-hidden p-4', className)} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <svg className="absolute -right-6 -top-6 h-40 w-40 opacity-40" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="48" fill="white" /><circle cx="50" cy="50" r="28" fill={b} /></svg>
      {label && <span className="relative line-clamp-2 text-sm font-black text-ink/70">{label}</span>}
    </div>
  );
}
