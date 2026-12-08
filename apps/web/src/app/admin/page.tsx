'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/auth';
import { humanize } from '@/lib/format';
import { Loading, PageHeader, Tabs } from '@/components/ui';
import { Overview } from '@/components/admin/Overview';
import { Moderation } from '@/components/admin/Moderation';
import { VerificationQueue } from '@/components/admin/Verification';
import { Users } from '@/components/admin/Users';
import { Finance } from '@/components/admin/Finance';
import { Audit, Facilitation, Reports, Settings } from '@/components/admin/Misc';

const TABS: { value: string; label: string; perm: string[] }[] = [
  { value: 'overview', label: 'Overview', perm: ['admin.access'] },
  { value: 'moderation', label: 'Moderation', perm: ['campaign.moderate', 'innovation.moderate', 'project.moderate', 'opportunity.moderate'] },
  { value: 'verification', label: 'Verification', perm: ['organization.verify', 'provider.verify', 'user.verify', 'campaign.moderate', 'project.moderate', 'innovation.moderate', 'opportunity.moderate'] },
  { value: 'users', label: 'Users & roles', perm: ['users.read'] },
  { value: 'finance', label: 'Finance', perm: ['finance.manage'] },
  { value: 'facilitation', label: 'Facilitation', perm: ['facilitation.manage'] },
  { value: 'reports', label: 'Reports', perm: ['reports.manage'] },
  { value: 'settings', label: 'Settings & plans', perm: ['settings.manage', 'admin.access'] },
  { value: 'audit', label: 'Audit log', perm: ['audit.read'] },
];

export default function AdminConsole() {
  const { user, ready, can } = useRequireAuth();
  const [tab, setTab] = useState('overview');
  useEffect(() => { const h = window.location.hash.slice(1); if (h) setTab(h); }, []);
  const go = (t: string) => { setTab(t); history.replaceState(null, '', `#${t}`); };
  if (!ready || !user) return <Loading />;
  if (!can('admin.access')) {
    return <div className="container py-20 text-center"><h1 className="text-2xl font-black">Staff only</h1><p className="mt-2 text-muted">The admin console is available to Givora staff roles.</p><Link href="/dashboard" className="btn-ghost mt-6 inline-flex hover:no-underline">Go to your dashboard</Link></div>;
  }
  const tabs = TABS.filter((t) => t.perm.some(can));
  const current = tabs.some((t) => t.value === tab) ? tab : 'overview';
  return (
    <>
      <PageHeader tone="dark" eyebrow="Admin console" title="Platform operations" body={`Signed in as ${user.name} · ${user.roles.filter((r) => !['INDIVIDUAL', 'FOUNDER', 'NGO', 'BUSINESS', 'MENTOR', 'SERVICE_PROVIDER', 'INVESTOR'].includes(r)).map(humanize).join(', ')}. Every decision here is written to the audit log.`} />
      <div className="container space-y-6 py-8">
        <Tabs value={current} onChange={go} items={tabs.map(({ value, label }) => ({ value, label }))} />
        {current === 'overview' && <Overview go={go} />}
        {current === 'moderation' && <Moderation />}
        {current === 'verification' && <VerificationQueue />}
        {current === 'users' && <Users />}
        {current === 'finance' && <Finance />}
        {current === 'facilitation' && <Facilitation />}
        {current === 'reports' && <Reports />}
        {current === 'settings' && <Settings />}
        {current === 'audit' && <Audit />}
      </div>
    </>
  );
}
