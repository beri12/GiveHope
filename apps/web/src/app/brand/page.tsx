import Link from 'next/link';
import { Camera, Download, Image as ImageIcon, LayoutGrid, Mic, Palette, PenTool, Shapes, Type } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { BRAND, TAGLINE } from '@/lib/config';

const COLORS: [string, string, string][] = [
  ['Primary', '#FF1493', 'Main buttons, links, active states'], ['Primary hover', '#E60083', 'Hover and pressed states'], ['Primary light', '#FFE4F1', 'Soft buttons, highlights'],
  ['Secondary', '#FFF0F7', 'Tinted backgrounds'], ['Text', '#171717', 'Headings and body'], ['Muted', '#737373', 'Secondary text'],
  ['Border', '#EEEEEE', 'Dividers and outlines'], ['Surface', '#F8F8F8', 'App backgrounds'], ['Sand', '#F6F0E7', 'Warm section bands'],
  ['Success', '#16A34A', 'Confirmed, verified'], ['Warning', '#F59E0B', 'Pending, demo'], ['Error', '#DC2626', 'Failures, rejections'],
];

const IDENTITY = [
  { icon: PenTool, title: 'Logo', body: 'A rounded pink square holding a “G” that ends in a dot — an idea moving forward.' },
  { icon: LayoutGrid, title: 'Tagline', body: `“${TAGLINE}.” Use it once per page at most.` },
  { icon: Type, title: 'Typeface', body: 'Outfit — medium weight for headings, regular for body text.' },
  { icon: Shapes, title: 'Key visual', body: 'Warm sand bands, white cards with soft shadows, one pink action per view.' },
  { icon: ImageIcon, title: 'Iconography', body: 'Simple line icons inside round pink badges.' },
  { icon: Palette, title: 'Colour', body: 'Pink is for action and emphasis. Most surfaces stay white or sand.' },
  { icon: Mic, title: 'Tone of voice', body: 'Plain, warm and exact. Never promise what the platform can’t verify.' },
  { icon: Camera, title: 'Photography', body: 'Real people at work in their own places. Never stock photos presented as members.' },
  { icon: ImageIcon, title: 'Illustration', body: 'Flat, friendly figures in brand colours for explainers — never for evidence.' },
];

export default function Brand() {
  return (
    <>
      <section className="bg-sand">
        <div className="container py-16 text-center md:py-24">
          <h1 className="text-[clamp(34px,5vw,56px)] font-semibold tracking-tight">Welcome to our brand</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-body">How {BRAND} looks, sounds and presents itself.</p>
          <a href="#assets" className="btn-primary mt-8 px-4 py-2.5 text-sm hover:no-underline">Get the logo ›</a>
        </div>
      </section>
      <section className="bg-brand py-14 text-white">
        <div className="container grid gap-6 md:grid-cols-2 md:items-center">
          <h2 className="text-3xl font-semibold">{TAGLINE}</h2>
          <p className="text-white/85">{BRAND} helps people turn ideas into impact — with money, expertise and partners in one place. Everything about the brand should feel welcoming, trustworthy and honest.</p>
        </div>
      </section>

      <section className="container py-16 text-center md:py-24">
        <h2 className="h-section">Brand identity</h2>
        <p className="mx-auto mt-3 max-w-xl text-body">Nine elements that keep {BRAND} consistent wherever it appears.</p>
        <div className="mt-12 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-3">
          {IDENTITY.map((x) => (
            <div key={x.title} className="overflow-hidden rounded-lg bg-white shadow-soft ring-1 ring-black/[.03]">
              <div className="grid h-36 place-items-center bg-sand"><x.icon className="h-12 w-12 text-brand" /></div>
              <div className="p-5"><h3 className="font-semibold">{x.title}</h3><p className="mt-1 text-sm text-muted">{x.body}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-cream py-16 md:py-24">
        <div className="container">
          <h2 className="h-section">Colour</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COLORS.map(([n, hex, use]) => (
              <div key={hex} className="overflow-hidden rounded-lg bg-white shadow-soft ring-1 ring-black/[.03]">
                <div className="h-20" style={{ background: hex }} />
                <div className="p-4"><p className="font-semibold">{n}</p><p className="font-mono text-sm">{hex}</p><p className="mt-1 text-xs text-muted">{use}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="assets" className="container scroll-mt-20 py-16 md:py-24">
        <h2 className="h-section">Brand assets</h2>
        <p className="mt-2 text-body">Download the official logo mark.</p>
        <div className="mt-8 grid overflow-hidden rounded-lg shadow-soft ring-1 ring-black/[.03] md:grid-cols-2">
          <div className="grid min-h-[220px] place-items-center bg-brand"><div className="rounded-lg bg-white px-6 py-4"><Logo /></div></div>
          <div className="bg-white p-8">
            <h3 className="text-xl font-semibold">The {BRAND} logo</h3>
            <p className="mt-2 text-sm text-body">Use the pink mark on light backgrounds and the white mark on pink or dark backgrounds. Don’t recolour, stretch or add effects.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="/brand/logo-mark.svg" download className="btn-soft px-4 py-2 text-sm hover:no-underline"><Download className="h-4 w-4" />Pink mark (SVG)</a>
              <a href="/brand/logo-mark-white.svg" download className="btn-soft px-4 py-2 text-sm hover:no-underline"><Download className="h-4 w-4" />White mark (SVG)</a>
            </div>
          </div>
        </div>
        <p className="mt-8 text-sm text-muted">Press or partnership questions? <Link href="/contact?topic=press#form" className="font-semibold">Contact the media team</Link>.</p>
      </section>
    </>
  );
}
