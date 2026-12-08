import Link from 'next/link';
import { Logo } from './Logo';
import { BRAND, TAGLINE } from '@/lib/config';

const COLS = [
  { title: 'Discover', links: [['Explore everything', '/explore'], ['Fundraisers', '/fundraisers'], ['Innovation Hub', '/innovations'], ['Projects', '/projects'], ['Funding opportunities', '/opportunities']] },
  { title: 'Collaborate', links: [['Find partners', '/partners'], ['Service providers', '/providers'], ['Organizations', '/organizations'], ['Request a partner', '/partners/request'], ['Pricing', '/pricing']] },
  { title: 'Start', links: [['Start a fundraiser', '/create'], ['Submit an idea', '/innovations/new'], ['Create a project', '/projects/new'], ['Offer your services', '/dashboard/provider']] },
  { title: BRAND, links: [['About', '/about'], ['How it works', '/how-it-works'], ['Help center', '/help'], ['Contact', '/contact'], ['Trust & safety', '/help#trust']] },
];

export function Footer() {
  return (
    <footer className="bg-footer text-neutral-300">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Logo light />
          <p className="mt-3 max-w-xs text-sm">{TAGLINE}. Fundraising, innovation, projects, funding discovery and partnerships in one place.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-sm font-black text-white">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([label, href]) => <li key={href}><Link href={href} className="text-neutral-300 hover:text-white">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-wrap justify-between gap-3 py-5 text-xs text-neutral-400">
          <span>© {new Date().getFullYear()} {BRAND}. Content labelled “Demo” is fictional sample data.</span>
          <span>Investment listings are informational only. {BRAND} does not sell securities.</span>
        </div>
      </div>
    </footer>
  );
}
