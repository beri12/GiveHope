import Link from 'next/link';
import { Logo } from './Logo';
import { BRAND, TAGLINE } from '@/lib/config';

const COLS = [
  { title: 'Explore', links: [['Fundraisers', '/fundraisers'], ['Innovation Hub', '/innovations'], ['Projects', '/projects'], ['Opportunities', '/opportunities'], ['Find partners', '/partners'], ['Organizations', '/organizations']] },
  { title: 'Company', links: [['About', '/about'], ['Contact', '/contact'], ['Careers', '/careers'], ['Impact', '/impact'], ['Testimonials', '/testimonials'], ['Team members', '/team']] },
  { title: 'Resources', links: [['Guide', '/how-it-works'], ['FAQs', '/faq'], ['Brand kit', '/brand'], ['Trust & safety', '/help#trust'], ['Pricing', '/pricing']] },
  { title: 'Community', links: [['Stories', '/stories'], ['Membership', '/membership'], ['Help center', '/help'], ['Support desk', '/contact?topic=support'], ['Start something', '/start']] },
];

export function Footer() {
  return (
    <footer className="bg-footer text-white/70">
      <div className="container grid gap-10 py-16 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 text-sm font-semibold text-white">What is {BRAND}?</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed">{BRAND} — {TAGLINE.toLowerCase()} — is one place to raise funds, develop ideas and projects, discover funding and find the partners who help make them happen.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="mb-4 text-sm font-semibold text-white">{c.title}</p>
            <ul className="space-y-2.5 text-sm">
              {c.links.map(([label, href]) => <li key={href}><Link href={href} className="text-white/70 hover:text-white hover:no-underline">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-wrap justify-between gap-3 py-6 text-xs text-white/50">
          <span>© {new Date().getFullYear()} {BRAND}. Content labelled “Demo” is fictional sample data.</span>
          <span>Investment listings are informational only. {BRAND} does not sell securities.</span>
        </div>
      </div>
    </footer>
  );
}
