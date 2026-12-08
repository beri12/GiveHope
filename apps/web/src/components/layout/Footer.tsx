import Link from 'next/link';
import { BRAND } from '@/lib/config';
import { Logo } from './Logo';

const COLS = [
  { h: 'Fundraise', links: [['Start a fundraiser', '/create'], ['How it works', '/#how-it-works'], ['Fundraising tips', '#'], ['Pricing & fees', '#']] },
  { h: 'Discover', links: [['Explore fundraisers', '/explore'], ['Categories', '/#categories'], ['Nonprofits', '/#nonprofits'], ['Success stories', '/#stories']] },
  { h: 'Company', links: [['About', '#'], ['Careers', '#'], ['Help center', '#'], ['Contact', '#']] },
];

export function Footer() {
  return (
    <footer className="bg-footer px-0 pb-8 pt-16 text-[#D6CFC7]">
      <div className="container flex flex-col gap-12">
        <div className="flex flex-wrap gap-10">
          <div className="flex flex-[2_1_280px] flex-col gap-3.5">
            <Logo light />
            <p className="max-w-[340px] text-[15px] leading-relaxed">
              A fundraising platform for people, communities and nonprofits. Start for free, share anywhere, and track every donation.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.h} className="flex flex-[1_1_140px] flex-col gap-3">
              <div className="text-[15px] font-black text-white">{c.h}</div>
              {c.links.map(([label, href]) => (
                <Link key={label} href={href} className="text-[15px] text-[#D6CFC7] hover:text-white hover:no-underline">{label}</Link>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-6 text-sm">
          <span>© {new Date().getFullYear()} {BRAND}. All rights reserved.</span>
          <div className="flex gap-5"><span>Terms</span><span>Privacy</span><span>Cookies</span></div>
        </div>
      </div>
    </footer>
  );
}
