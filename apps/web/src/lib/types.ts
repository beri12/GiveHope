export type CategoryKey =
  | 'MEDICAL' | 'EDUCATION' | 'EMERGENCY' | 'FAMILY' | 'COMMUNITY'
  | 'NONPROFIT' | 'ENVIRONMENT' | 'ANIMALS' | 'BUSINESS' | 'SOCIAL_CAUSES';

export type SortKey = 'trending' | 'recent' | 'funded' | 'close';

export interface Organizer { id: string; name: string; avatarUrl?: string | null }

export interface Campaign {
  id: string;
  slug: string;
  title: string;
  summary: string;
  story: string;
  category: CategoryKey;
  location: string;
  region: string;
  goalCents: number;
  raisedCents: number;
  supporterCount: number;
  shareCount?: number;
  coverUrl?: string | null;
  videoUrl?: string | null;
  gallery: string[];
  verified: boolean;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'SUSPENDED';
  pct: number;
  daysLeft: number | null;
  createdAt: string;
  organizer?: Organizer;
}

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export interface PublicDonation {
  id: string;
  amountCents: number;
  donorName: string;
  message?: string | null;
  createdAt: string;
}

export interface MyDonation {
  id: string;
  amountCents: number;
  createdAt: string;
  campaign: { title: string; slug: string };
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  stats?: { raisedCents: number; supporters: number; shares: number; activeCampaigns: number };
}

export interface AuthResponse { accessToken: string; refreshToken: string; user: User }

export interface CampaignQuery {
  q?: string;
  category?: CategoryKey | '';
  region?: string;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}
