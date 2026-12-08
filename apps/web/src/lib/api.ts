import { API_URL } from './config';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const KEY = 'givora_tokens';
type Tokens = { accessToken: string; refreshToken: string };
const listeners = new Set<() => void>();

export const tokens = {
  get(): Tokens | null {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  },
  set(t: Tokens) { localStorage.setItem(KEY, JSON.stringify({ accessToken: t.accessToken, refreshToken: t.refreshToken })); listeners.forEach((l) => l()); },
  clear() { localStorage.removeItem(KEY); listeners.forEach((l) => l()); },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  const t = tokens.get();
  if (!t?.refreshToken) return false;
  refreshing ??= fetch(`${API_URL}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: t.refreshToken }) })
    .then(async (r) => { if (!r.ok) { tokens.clear(); return false; } tokens.set(await r.json()); return true; })
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** Every request carries the access token when present; a 401 triggers one refresh-and-retry. */
export async function request<T = unknown>(method: Method, path: string, body?: unknown, retry = true): Promise<T> {
  const t = tokens.get();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (t) headers.Authorization = `Bearer ${t.accessToken}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'We could not reach the Givora service. Check your connection and try again.');
  }
  if (res.status === 401 && t && retry && (await refresh())) return request<T>(method, path, body, false);
  if (!res.ok) {
    const b = await res.json().catch(() => ({}));
    const msg = Array.isArray(b.message) ? b.message.join('. ') : b.message ?? res.statusText;
    throw new ApiError(res.status, msg || 'Something went wrong');
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T = any>(p: string) => request<T>('GET', p),
  post: <T = any>(p: string, b: unknown = {}) => request<T>('POST', p, b),
  patch: <T = any>(p: string, b: unknown = {}) => request<T>('PATCH', p, b),
  put: <T = any>(p: string, b: unknown = {}) => request<T>('PUT', p, b),
  del: <T = any>(p: string) => request<T>('DELETE', p),
};

export const qs = (q: Record<string, unknown>) => {
  const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== '' && v !== null).map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : '';
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
