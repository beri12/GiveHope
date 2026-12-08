import {
  Briefcase, Building2, GraduationCap, HeartPulse, Home, Leaf, Megaphone, PawPrint, Siren, Users,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryKey } from './types';

export const CATEGORIES: { key: CategoryKey; label: string; icon: LucideIcon }[] = [
  { key: 'MEDICAL', label: 'Medical', icon: HeartPulse },
  { key: 'EDUCATION', label: 'Education', icon: GraduationCap },
  { key: 'EMERGENCY', label: 'Emergency', icon: Siren },
  { key: 'FAMILY', label: 'Family', icon: Users },
  { key: 'COMMUNITY', label: 'Community', icon: Home },
  { key: 'NONPROFIT', label: 'Nonprofit', icon: Building2 },
  { key: 'ENVIRONMENT', label: 'Environment', icon: Leaf },
  { key: 'ANIMALS', label: 'Animals', icon: PawPrint },
  { key: 'BUSINESS', label: 'Business', icon: Briefcase },
  { key: 'SOCIAL_CAUSES', label: 'Social causes', icon: Megaphone },
];

export const categoryLabel = (k: CategoryKey) => CATEGORIES.find((c) => c.key === k)?.label ?? k;

export const REGIONS = ['Anywhere', 'United States', 'Europe', 'Africa', 'Asia', 'Latin America'];
