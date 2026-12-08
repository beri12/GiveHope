import {
  Briefcase, Building2, Cpu, FlaskConical, GraduationCap, HeartPulse, Home, Leaf, Megaphone, PawPrint, Siren, Users, type LucideIcon,
} from 'lucide-react';

export const CATEGORIES: { key: string; label: string; icon: LucideIcon }[] = [
  { key: 'MEDICAL', label: 'Medical & healthcare', icon: HeartPulse },
  { key: 'EDUCATION', label: 'Education & scholarships', icon: GraduationCap },
  { key: 'EMERGENCY', label: 'Emergency assistance', icon: Siren },
  { key: 'FAMILY', label: 'Family & individual', icon: Users },
  { key: 'COMMUNITY', label: 'Community development', icon: Home },
  { key: 'NONPROFIT', label: 'Nonprofit & humanitarian', icon: Building2 },
  { key: 'ENVIRONMENT', label: 'Environment', icon: Leaf },
  { key: 'ANIMALS', label: 'Animal welfare', icon: PawPrint },
  { key: 'BUSINESS', label: 'Startup & business', icon: Briefcase },
  { key: 'TECHNOLOGY', label: 'Technology & innovation', icon: Cpu },
  { key: 'RESEARCH', label: 'Research', icon: FlaskConical },
  { key: 'SOCIAL_CAUSES', label: 'Social causes', icon: Megaphone },
];
export const categoryLabel = (k: string) => CATEGORIES.find((c) => c.key === k)?.label ?? k;

export const INNOVATION_CATEGORIES = ['AI', 'AGRITECH', 'EDTECH', 'HEALTHTECH', 'CLIMATE', 'FINTECH', 'MANUFACTURING', 'MOBILITY', 'SOFTWARE', 'CREATIVE', 'SOCIAL', 'RESEARCH', 'YOUTH', 'WOMEN_LED', 'COMMUNITY'];
export const INNOVATION_STAGES = ['CONCEPT', 'RESEARCH', 'VALIDATION', 'PROTOTYPE', 'MVP', 'EARLY_TESTING', 'PILOT', 'MARKET_READY', 'SCALING'];
export const SUPPORT_TYPES = ['MENTORSHIP', 'TECHNICAL', 'BUSINESS_DEVELOPMENT', 'MARKET_ACCESS', 'RESEARCH', 'FUNDING_INTRODUCTION', 'PROTOTYPE_DEVELOPMENT', 'PRODUCT_TESTING', 'MARKETING', 'DISTRIBUTION', 'COLLABORATOR', 'PARTNERSHIP'];
export const PROJECT_CATEGORIES = ['EDUCATION', 'HEALTHCARE', 'AGRICULTURE', 'INFRASTRUCTURE', 'COMMUNITY', 'WATER_SANITATION', 'RENEWABLE_ENERGY', 'ENVIRONMENT', 'TECHNOLOGY', 'MANUFACTURING', 'RESEARCH', 'ENTREPRENEURSHIP', 'YOUTH', 'HUMANITARIAN'];
export const PROJECT_STAGES = ['PROPOSED', 'PLANNING', 'IMPLEMENTATION', 'MONITORING', 'COMPLETED', 'SUSPENDED', 'CANCELLED'];
export const BUDGET_CATEGORIES = ['PERSONNEL', 'EQUIPMENT', 'MATERIALS', 'TECHNOLOGY', 'TRANSPORTATION', 'CONSTRUCTION', 'TRAINING', 'OPERATIONS', 'MARKETING', 'ADMINISTRATION', 'MONITORING_EVALUATION', 'OTHER'];
export const PARTNER_TYPES = ['TECHNICAL', 'FUNDING', 'SERVICE_PROVIDER', 'IMPLEMENTATION', 'MENTOR', 'RESEARCH', 'SUPPLIER', 'VOLUNTEER', 'DISTRIBUTION'];
export const OPPORTUNITY_TYPES = ['GRANT', 'COMPETITION', 'ACCELERATOR', 'INCUBATOR', 'FELLOWSHIP', 'SCHOLARSHIP', 'RESEARCH_FUNDING', 'GOVERNMENT_PROGRAMME', 'CORPORATE_CHALLENGE', 'INNOVATION_PROGRAMME', 'INVESTMENT', 'MENTORSHIP_PROGRAMME', 'TENDER', 'PARTNERSHIP'];
export const SERVICE_CATEGORIES = ['SOFTWARE_DEVELOPMENT', 'ENGINEERING', 'ARCHITECTURE', 'CONSTRUCTION', 'BUSINESS_CONSULTING', 'FINANCIAL_CONSULTING', 'ACCOUNTING', 'LEGAL', 'MARKETING', 'GRAPHIC_DESIGN', 'RESEARCH', 'PROJECT_MANAGEMENT', 'MONITORING_EVALUATION', 'GRANT_WRITING', 'FUNDRAISING', 'TRAINING', 'MANUFACTURING', 'EQUIPMENT_SUPPLY', 'LOGISTICS', 'IMPLEMENTING_ORGANIZATION', 'ACADEMIC_INSTITUTION', 'MENTORSHIP'];
export const ORG_TYPES = ['NGO', 'NONPROFIT', 'COMPANY', 'STARTUP', 'SCHOOL', 'UNIVERSITY', 'RESEARCH_INSTITUTION', 'GOVERNMENT', 'COMMUNITY', 'FOUNDATION', 'COOPERATIVE'];
export const FUNDING_TYPES = ['DONATION', 'REWARD', 'SPONSORSHIP', 'GRANT', 'SERVICE_CONTRACT', 'CONTRIBUTION', 'OWN_FUNDS', 'OTHER'];
export const INTEREST_TYPES = ['FUND', 'PARTNER', 'OFFER_SERVICES', 'VOLUNTEER', 'PARTICIPATE', 'INFORMATION'];
export const APPLICATION_STATUSES = ['SAVED', 'PREPARING', 'SUBMITTED', 'UNDER_REVIEW', 'INTERVIEW', 'SHORTLISTED', 'AWARDED', 'REJECTED', 'WITHDRAWN'];
export const MILESTONE_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'DELAYED', 'CANCELLED'];
export const CURRENCIES = ['usd', 'eur', 'gbp', 'kes', 'ngn', 'ghs', 'zar', 'inr', 'cad', 'aud'];
/** Opportunity types that only describe investment — never transacted on Givora. */
export const INFO_ONLY_TYPES = ['INVESTMENT'];

/** Account types a member can choose for themselves (admin roles are granted by staff only). */
export const ACCOUNT_TYPES: [string, string, string][] = [
  ['FOUNDER', 'Founder or innovator', 'Publish ideas and build projects'],
  ['NGO', 'NGO or nonprofit', 'Run campaigns and programmes'],
  ['BUSINESS', 'Business', 'Sponsor, partner and run CSR'],
  ['MENTOR', 'Mentor', 'Support founders with your experience'],
  ['SERVICE_PROVIDER', 'Service provider', 'Offer professional services'],
  ['INVESTOR', 'Investor', 'Discover ventures (information only)'],
];
