'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell, BellOff, Copy, Flag, Linkedin, Mail, MessageCircle, Share2 } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/ui/Toast';
import { Avatar, InlineError, Spinner } from '@/components/ui';
import { timeAgo } from '@/lib/format';

export function ShareButtons({ title, onShared }: { title: string; onShared?: () => void }) {
  const toast = useToast();
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const enc = encodeURIComponent;
  const links = [
    { label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${enc(`${title} ${url}`)}` },
    { label: 'LinkedIn', icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
    { label: 'Email', icon: Mail, href: `mailto:?subject=${enc(title)}&body=${enc(url)}` },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn-ghost px-4 py-2 text-sm" onClick={async () => { await navigator.clipboard.writeText(url); toast('Link copied'); onShared?.(); }}><Copy className="h-4 w-4" />Copy link</button>
      {typeof navigator !== 'undefined' && 'share' in navigator && (
        <button className="btn-ghost px-4 py-2 text-sm" onClick={() => navigator.share({ title, url }).then(onShared).catch(() => undefined)}><Share2 className="h-4 w-4" />Share</button>
      )}
      {links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" onClick={onShared} className="btn-ghost px-4 py-2 text-sm hover:no-underline"><l.icon className="h-4 w-4" />{l.label}</a>)}
    </div>
  );
}

export function FollowButton({ subjectType, subjectId }: { subjectType: string; subjectId: string }) {
  const { user } = useAuth();
  const s = useApi<{ followers: number; following: boolean }>(`/follows/status?subjectType=${subjectType}&subjectId=${subjectId}`);
  const [busy, setBusy] = useState(false);
  if (!user) return <Link href="/auth" className="btn-ghost px-4 py-2 text-sm hover:no-underline"><Bell className="h-4 w-4" />Sign in to follow</Link>;
  return (
    <button className="btn-ghost px-4 py-2 text-sm" disabled={busy || s.loading} onClick={async () => {
      setBusy(true);
      try { await api.post('/follows', { subjectType, subjectId }); await s.reload(); } finally { setBusy(false); }
    }}>
      {s.data?.following ? <><BellOff className="h-4 w-4" />Following</> : <><Bell className="h-4 w-4" />Follow</>}
      {s.data && <span className="text-muted">· {s.data.followers}</span>}
    </button>
  );
}

const REASONS = [['fraud', 'Fraud or scam'], ['misleading', 'Misleading information'], ['spam', 'Spam'], ['abuse', 'Harassment or abuse'], ['privacy', 'Exposes private information'], ['ip_violation', 'Intellectual property'], ['prohibited', 'Prohibited content'], ['other', 'Something else']];

export function ReportButton({ subjectType, subjectId }: { subjectType: string; subjectId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('misleading');
  const [details, setDetails] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [err, setErr] = useState<string | null>(null);
  if (!open) return <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-error"><Flag className="h-4 w-4" />Report</button>;
  if (state === 'sent') return <p role="status" className="text-sm font-bold text-success">Thanks — our trust & safety team will review this report.</p>;
  return (
    <form className="flex w-full flex-col gap-2 rounded-2xl border border-line p-4" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr(null);
      try { await api.post('/reports', { subjectType, subjectId, reason, details: details || undefined }); setState('sent'); } catch (x) { setErr(errorMessage(x)); setState('idle'); }
    }}>
      <p className="font-extrabold">Report this page</p>
      <select className="field" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason">{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <textarea className="field" rows={3} maxLength={2000} placeholder="What should our team look at? (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
      <InlineError msg={err} />
      <div className="flex gap-2"><button className="btn-dark py-2 text-sm" disabled={state === 'busy'}>Send report</button><button type="button" className="btn-ghost py-2 text-sm" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}

export function Comments({ subjectType, subjectId }: { subjectType: string; subjectId: string }) {
  const { user } = useAuth();
  const list = useApi<any[]>(`/comments?subjectType=${subjectType}&subjectId=${subjectId}`);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      {user ? (
        <form className="flex flex-col gap-2" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr(null);
          try { await api.post('/comments', { subjectType, subjectId, body }); setBody(''); await list.reload(); } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
        }}>
          <label htmlFor={`c-${subjectId}`} className="sr-only">Write a comment</label>
          <textarea id={`c-${subjectId}`} className="field" rows={3} minLength={2} maxLength={2000} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ask a question or leave encouragement" />
          <InlineError msg={err} />
          <button className="btn-dark self-start py-2 text-sm" disabled={busy}>Post comment</button>
        </form>
      ) : <p className="text-sm text-muted"><Link href="/auth" className="font-extrabold text-brand">Sign in</Link> to join the conversation.</p>}
      <ul className="mt-6 space-y-4">
        {list.loading && <Spinner />}
        {list.data?.length === 0 && <li className="text-sm text-muted">No comments yet.</li>}
        {list.data?.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar name={c.author.name} src={c.author.avatarUrl} size={32} />
            <div><p className="text-sm"><b>{c.author.name}</b> <span className="text-muted">· {timeAgo(c.createdAt)}</span></p><p className="whitespace-pre-line text-body">{c.body}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Opens a conversation with a member: the first message is required, so this asks for it inline. */
export function MessageButton({ recipientId, subject, label = 'Send a message' }: { recipientId: string; subject?: string; label?: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return <Link href="/auth" className="btn-ghost w-full py-2.5 text-sm hover:no-underline">Sign in to message</Link>;
  if (user.id === recipientId) return null;
  if (!open) return <button className="btn-ghost w-full py-2.5 text-sm" onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr(null);
      try { const c = await api.post<{ id: string }>('/conversations', { recipientId, subject, body }); window.location.assign(`/messages/${c.id}`); } catch (x) { setErr(errorMessage(x)); setBusy(false); }
    }}>
      <textarea className="field" rows={3} required maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" placeholder="Introduce yourself and what you’d like to discuss" />
      <InlineError msg={err} />
      <button className="btn-primary w-full py-2.5 text-sm" disabled={busy}>Send</button>
    </form>
  );
}
