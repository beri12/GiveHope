'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, tokens } from './api';

export type Me = {
  id: string; email: string; name: string; avatarUrl?: string | null;
  roles: string[]; permissions: string[]; unreadNotifications?: number;
  profile?: { headline?: string | null; bio?: string | null; country?: string | null; location?: string | null; website?: string | null; skills?: string[]; isPublic?: boolean } | null;
  organizations?: { id: string; slug: string; name: string; type: string; verificationStatus: string; memberRole: string }[];
  providerProfile?: { id: string; slug: string; displayName: string; verificationStatus: string } | null;
  accountTypes?: string[];
  stats?: { raisedCents: number; shares: number; supporters: number; activeCampaigns: number };
};

type Ctx = {
  user: Me | null; ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (body: { name: string; email: string; password: string; accountTypes?: string[] }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  can: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!tokens.get()) { setUser(null); setReady(true); return; }
    try { setUser(await api.get<Me>('/users/me')); } catch { setUser(null); } finally { setReady(true); }
  }, []);

  useEffect(() => { void refresh(); return tokens.subscribe(() => { if (!tokens.get()) setUser(null); }); }, [refresh]);

  const value: Ctx = {
    user, ready, refresh,
    login: async (email, password) => { tokens.set(await api.post('/auth/login', { email, password })); await refresh(); },
    register: async (body) => { tokens.set(await api.post('/auth/register', body)); await refresh(); },
    logout: async () => { await api.post('/auth/logout').catch(() => undefined); tokens.clear(); setUser(null); },
    can: (p) => !!user?.permissions.includes(p),
    hasRole: (r) => !!user?.roles.includes(r),
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}

/** Redirects to sign-in when not authenticated. Returns the user once known. */
export function useRequireAuth() {
  const a = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (a.ready && !a.user) router.replace(`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [a.ready, a.user, router]);
  return a;
}
