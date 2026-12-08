'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Paperclip, X } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { useRequireAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { ErrorState, InlineError, Loading } from '@/components/ui';
import { ReportButton } from '@/components/social';

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const { user, ready } = useRequireAuth();
  const c = useApi<any>(user ? `/conversations/${id}` : null);
  const blocks = useApi<{ id: string }[]>(user ? '/blocks' : null);
  const [body, setBody] = useState('');
  const [att, setAtt] = useState<{ name: string; url: string }[]>([]);
  const [attOpen, setAttOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const count = c.data?.messages?.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [count]);

  // Light polling while the page is open; there is no realtime channel yet.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') void c.reload(); }, 20_000);
    return () => clearInterval(t);
  }, [c.reload]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !user || (c.loading && !c.data)) return <Loading />;
  if (c.error && !c.data) return <div className="container py-16"><ErrorState error={c.error} /></div>;
  const k = c.data;
  const others = k.participants.filter((p: any) => p.id !== user.id);
  const other = others[0];
  const blocked = !!other && !!blocks.data?.some((b) => b.id === other.id);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true); setErr(null);
    try {
      await api.post(`/conversations/${id}/messages`, { body: body.trim(), ...(att.length ? { attachments: att } : {}) });
      setBody(''); setAtt([]); setAttOpen(false);
      await c.reload();
    } catch (x) { setErr(errorMessage(x)); } finally { setBusy(false); }
  };
  const toggleBlock = async () => {
    if (!other) return;
    if (!blocked && !confirm(`Block ${other.name}? Neither of you will be able to send messages in conversations you share.`)) return;
    try { blocked ? await api.del(`/blocks/${other.id}`) : await api.post(`/blocks/${other.id}`); await blocks.reload(); } catch (x) { setErr(errorMessage(x)); }
  };

  return (
    <div className="container max-w-3xl py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/messages" aria-label="Back to messages" className="rounded-full p-2 hover:bg-surface"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-xl font-black">{others.map((o: any) => <Link key={o.id} href={`/users/${o.id}`} className="text-ink">{o.name}</Link>)}</h1>
            {k.subject && <p className="text-sm text-muted">{k.subject}</p>}
          </div>
        </div>
        {other && <div className="flex items-center gap-2"><button className="btn-ghost py-1.5 text-sm" onClick={toggleBlock}>{blocked ? 'Unblock' : 'Block'}</button><ReportButton subjectType="USER" subjectId={other.id} /></div>}
      </div>

      <div className="h-[55vh] space-y-3 overflow-y-auto rounded-2xl border border-line bg-surface p-4" aria-live="polite">
        {k.messages.length === 0 && <p className="text-center text-sm text-muted">No messages yet.</p>}
        {k.messages.map((m: any) => {
          const mine = m.senderId === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? 'bg-ink text-white' : 'bg-white'}`}>
                {m.deletedAt ? <p className="text-sm italic opacity-70">Message deleted</p> : <p className="whitespace-pre-line text-sm">{m.body}</p>}
                {m.attachments?.map((a: any) => <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer nofollow" className={`mt-1 flex items-center gap-1 text-xs font-bold ${mine ? 'text-white' : 'text-brand'}`}><Paperclip className="h-3 w-3" />{a.name}</a>)}
                <p className={`mt-1 flex gap-2 text-[11px] ${mine ? 'text-white/70' : 'text-muted'}`}>
                  {timeAgo(m.createdAt)}{mine && m.readByAll && ' · Read'}
                  {mine && !m.deletedAt && <button className="underline" onClick={async () => { if (confirm('Delete this message?')) { try { await api.del(`/messages/${m.id}`); await c.reload(); } catch (x) { setErr(errorMessage(x)); } } }}>Delete</button>}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form onSubmit={send} className="mt-4 space-y-2">
        <InlineError msg={err} />
        {blocked ? <p className="rounded-xl bg-surface p-3 text-sm">You have blocked this member. Unblock to send messages.</p> : (
          <>
            <textarea className="field min-h-[80px]" aria-label="Message" required maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message"
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send(e as unknown as React.FormEvent); }} />
            {att.map((a, i) => <p key={i} className="flex items-center gap-2 text-sm"><Paperclip className="h-4 w-4" />{a.name}<button type="button" aria-label="Remove link" onClick={() => setAtt(att.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button></p>)}
            {attOpen && att.length < 5 && <AttachForm onAdd={(a) => { setAtt([...att, a]); setAttOpen(false); }} />}
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="btn-ghost py-2 text-sm" onClick={() => setAttOpen(!attOpen)}><Paperclip className="h-4 w-4" /> Link a file</button>
              <button className="btn-primary" disabled={busy || !body.trim()}>{busy ? 'Sending…' : 'Send'}</button>
            </div>
          </>
        )}
        <p className="text-xs text-muted">Never share passwords or card details in messages. Givora staff will never ask for them.</p>
      </form>
    </div>
  );
}

function AttachForm({ onAdd }: { onAdd: (a: { name: string; url: string }) => void }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const ok = name.trim() && /^https:\/\//.test(url.trim());
  return (
    <div className="flex flex-wrap gap-2 rounded-xl border border-line p-3">
      <input className="field flex-1 py-2 text-sm" placeholder="Label" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      <input className="field flex-[2] py-2 text-sm" placeholder="https:// link to a shared file" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button type="button" className="btn-ghost py-2 text-sm" disabled={!ok} onClick={() => onAdd({ name: name.trim(), url: url.trim() })}>Add link</button>
    </div>
  );
}
