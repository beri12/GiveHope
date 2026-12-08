import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-4xl font-black">Fundraiser not found</h1>
      <p className="text-muted">It may have ended or the link is incorrect.</p>
      <Link href="/explore" className="btn-primary hover:no-underline">Explore fundraisers</Link>
    </div>
  );
}
