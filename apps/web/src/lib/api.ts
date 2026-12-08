import { API_URL } from './config';
import { MOCK_CAMPAIGNS, MOCK_DONATIONS, MOCK_MY_DONATIONS, MOCK_USER, mockList } from './mock';
import type { AuthResponse, Campaign, CampaignQuery, CategoryKey, MyDonation, Paged, PublicDonation, User } from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export class NetworkError extends Error {}

const TOKENS = 'gh_tokens';
type Tokens = { accessToken: string; refreshToken: string };

export const tokens = {
  get(): Tokens | null {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem(TOKENS) ?? 'null'); } catch { return null; }
  },
  set(t: Tokens) { localStorage.setItem(TOKENS, JSON.stringify(t)); },
  clear() { localStorage.removeItem(TOKENS); },
};

async function raw<T>(path: string, init: RequestInit = {}, auth = false, retry = true): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(init.headers as Record<string, string>) };
  const t = tokens.get();
  if (auth && t) headers.Authorization = `Bearer ${t.accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers, cache: 'no-store' });
  } catch {
    throw new NetworkError('API unreachable');
  }

  if (res.status === 401 && auth && retry && t?.refreshToken) {
    try {
      const fresh = await raw<AuthResponse>('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: t.refreshToken }) });
      tokens.set(fresh);
      return raw<T>(path, init, auth, false);
    } catch {
      tokens.clear();
    }
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? res.statusText;
    throw new ApiError(res.status, msg);
  }
  return res.json() as Promise<T>;
}

/** Use live data when the API is up; fall back to mock data only on network failure. */
async function withFallback<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
  try { return await fn(); } catch (e) { if (e instanceof NetworkError) return fallback(); throw e; }
}

const qs = (q: Record<string, unknown>) =>
  '?' + new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== '' && v !== null).map(([k, v]) => [k, String(v)])).toString();

export const api = {
  campaigns: (q: CampaignQuery = {}) =>
    withFallback(() => raw<Paged<Campaign>>('/campaigns' + qs({ ...q })), () => mockList(q)),

  campaign: (slug: string) =>
    withFallback(() => raw<Campaign>(`/campaigns/${encodeURIComponent(slug)}`), () => {
      const c = MOCK_CAMPAIGNS.find((m) => m.slug === slug);
      if (!c) throw new ApiError(404, 'Not found');
      return c;
    }),

  campaignDonations: (id: string) =>
    withFallback(() => raw<PublicDonation[]>(`/campaigns/${id}/donations`), () => MOCK_DONATIONS),

  campaignDaily: (id: string) =>
    withFallback(() => raw<{ date: string; amountCents: number }[]>(`/campaigns/${id}/daily`), () =>
      [3, 5, 2, 8, 6, 4, 9, 12, 7, 5, 10, 14, 9, 11].map((v, i) => ({ date: new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10), amountCents: v * 9000 }))),

  trackShare: (id: string) => raw(`/campaigns/${id}/share`, { method: 'POST' }).catch(() => undefined),

  donate: (body: {
    campaignId: string; amount: number; tipPercent: number; donorName: string; donorEmail: string;
    anonymous: boolean; message?: string; method: string;
  }) => withFallback(() => raw<{ id: string }>('/donations', { method: 'POST', body: JSON.stringify(body) }, true), () => ({ id: 'offline' })),

  createCampaign: (body: { title: string; story: string; category: CategoryKey; location: string; goal: number; region?: string }) =>
    withFallback(() => raw<Campaign>('/campaigns', { method: 'POST', body: JSON.stringify(body) }, true), () => ({ ...MOCK_CAMPAIGNS[1], ...body, slug: MOCK_CAMPAIGNS[1].slug })),

  login: (email: string, password: string) => raw<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) => raw<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  logout: () => raw('/auth/logout', { method: 'POST' }, true).finally(() => tokens.clear()),

  me: () => withFallback(() => raw<User>('/users/me', {}, true), () => MOCK_USER),
  myCampaigns: () => withFallback(() => raw<Campaign[]>('/campaigns/mine', {}, true), () => [MOCK_CAMPAIGNS[1]]),
  myDonations: () => withFallback(() => raw<MyDonation[]>('/donations/mine', {}, true), () => MOCK_MY_DONATIONS),

  subscribe: (email: string) => withFallback(() => raw('/newsletter', { method: 'POST', body: JSON.stringify({ email }) }), () => ({ ok: true })),
};
