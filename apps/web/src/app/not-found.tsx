import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-sm font-black uppercase tracking-wide text-brand">404</p>
      <h1 className="text-4xl font-black">We couldn’t find that page</h1>
      <p className="max-w-md text-muted">It may have been moved, unpublished, or the link may be incorrect.</p>
      <div className="flex flex-wrap justify-center gap-3"><Link href="/explore" className="btn-primary hover:no-underline">Explore Givora</Link><Link href="/help" className="btn-ghost hover:no-underline">Help Center</Link></div>
    </div>
  );
}
