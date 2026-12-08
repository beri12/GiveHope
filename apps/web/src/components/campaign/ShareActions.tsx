'use client';

import { useState } from 'react';
import { Copy, Share2, X } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';

/** Share button + modal and inline copy-link field for a campaign. */
export function ShareActions({ campaignId, url, title, variant = 'full' }: { campaignId: string; url: string; title: string; variant?: 'full' | 'copy' }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch { /* clipboard blocked */ }
    setCopied(true);
    toast('Link copied to clipboard');
    api.trackShare(campaignId);
    setTimeout(() => setCopied(false), 2000);
  };

  const enc = encodeURIComponent;
  const targets = [
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ['WhatsApp', `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ['X', `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`],
    ['Email', `mailto:?subject=${enc(title)}&body=${enc(url)}`],
  ];

  const CopyField = ({ dark = false }: { dark?: boolean }) => (
    <div className="flex items-center gap-2 rounded-xl bg-cream py-1.5 pl-3 pr-1.5">
      <div className="min-w-0 flex-1 truncate text-[13px] text-body">{url.replace(/^https?:\/\//, '')}</div>
      <button onClick={copy} className={dark
        ? 'whitespace-nowrap rounded-lg bg-brand px-3.5 py-2 text-[13px] font-extrabold text-white'
        : 'flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-extrabold'}>
        {!dark && <Copy className="h-3.5 w-3.5" />}{copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );

  if (variant === 'copy') return <CopyField />;

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-outline w-full"><Share2 className="h-[17px] w-[17px]" />Share</button>
      <CopyField />
      {open && (
        <div onClick={() => setOpen(false)} className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-5">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal className="flex w-full max-w-[440px] flex-col gap-4 rounded-3xl bg-white p-7">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-black">Share this fundraiser</h2>
              <button aria-label="Close" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-[15px] text-muted">Fundraisers shared on social networks raise more. Share with a few people who care.</p>
            <div className="grid grid-cols-2 gap-2.5">
              {targets.map(([n, href]) => (
                <a key={n} href={href} target="_blank" rel="noreferrer" onClick={() => api.trackShare(campaignId)}
                  className="rounded-xl border border-line p-3 text-center font-extrabold text-ink hover:border-brand hover:text-brand hover:no-underline">{n}</a>
              ))}
            </div>
            <CopyField dark />
          </div>
        </div>
      )}
    </>
  );
}
