import { Compass, Eye, HeartHandshake, MessageCircle, ShieldCheck, Sprout } from 'lucide-react';

export const VALUES = [
  { icon: Eye, title: 'Choose transparency', body: 'Show real numbers, say what isn’t ready yet, and keep a record of decisions.' },
  { icon: MessageCircle, title: 'Communicate clearly', body: 'Plain words, short sentences, and no promises we can’t keep.' },
  { icon: HeartHandshake, title: 'Practise kindness', body: 'Behind every fundraiser and idea is a person who is trying.' },
  { icon: ShieldCheck, title: 'Protect people', body: 'Donor details, confidential ideas and evidence stay private by default.' },
  { icon: Sprout, title: 'Keep growing', body: 'Learn from members, measure what works and improve every week.' },
  { icon: Compass, title: 'Remember the mission', body: 'Ideas into impact: every feature should move someone closer to it.' },
];

export function ValuesGrid() {
  return (
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      {VALUES.map((v) => (
        <div key={v.title} className="flex gap-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white"><v.icon className="h-5 w-5" /></span>
          <div><h3 className="font-semibold">{v.title}</h3><p className="mt-1 text-sm text-body">{v.body}</p></div>
        </div>
      ))}
    </div>
  );
}
