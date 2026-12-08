import { RoleKey } from '@prisma/client';

/**
 * Permission catalogue. Roles live in the database (UserRole); the role → permission
 * map lives here so that every change to who-can-do-what goes through code review.
 */
export const PERMISSIONS = [
  'admin.access',
  'campaign.moderate',
  'innovation.moderate',
  'project.moderate',
  'opportunity.moderate',
  'organization.verify',
  'provider.verify',
  'user.verify',
  'finance.manage',
  'facilitation.manage',
  'reports.manage',
  'users.read',
  'users.manage',
  'roles.manage',
  'settings.manage',
  'content.feature',
  'audit.read',
  'analytics.read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Roles a user may pick for themselves at sign-up / in settings. */
export const SELF_ASSIGNABLE: RoleKey[] = ['INDIVIDUAL', 'FOUNDER', 'NGO', 'BUSINESS', 'MENTOR', 'SERVICE_PROVIDER', 'INVESTOR'];
export const ADMIN_ROLES: RoleKey[] = [
  'SUPER_ADMIN', 'PLATFORM_ADMIN', 'CAMPAIGN_MODERATOR', 'INNOVATION_MODERATOR', 'PROJECT_MODERATOR',
  'ORGANIZATION_VERIFIER', 'FINANCE_MANAGER', 'FACILITATOR', 'SUPPORT_AGENT',
];

const ALL = [...PERMISSIONS];

export const ROLE_PERMISSIONS: Record<RoleKey, readonly Permission[]> = {
  INDIVIDUAL: [],
  FOUNDER: [],
  NGO: [],
  BUSINESS: [],
  MENTOR: [],
  SERVICE_PROVIDER: [],
  INVESTOR: [],
  SUPER_ADMIN: ALL,
  PLATFORM_ADMIN: ALL, // cannot grant SUPER_ADMIN — enforced in RolesService
  CAMPAIGN_MODERATOR: ['admin.access', 'campaign.moderate', 'reports.manage', 'users.read'],
  INNOVATION_MODERATOR: ['admin.access', 'innovation.moderate', 'reports.manage', 'users.read'],
  PROJECT_MODERATOR: ['admin.access', 'project.moderate', 'opportunity.moderate', 'reports.manage', 'users.read'],
  ORGANIZATION_VERIFIER: ['admin.access', 'organization.verify', 'provider.verify', 'user.verify', 'users.read'],
  FINANCE_MANAGER: ['admin.access', 'finance.manage', 'analytics.read', 'users.read'],
  FACILITATOR: ['admin.access', 'facilitation.manage', 'users.read'],
  SUPPORT_AGENT: ['admin.access', 'reports.manage', 'users.read'],
};

export function permissionsFor(roles: RoleKey[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r] ?? []) out.add(p);
  return out;
}

/** Which permission decides a verification for each subject type. */
export const VERIFY_PERMISSION: Record<string, Permission> = {
  USER: 'user.verify',
  ORGANIZATION: 'organization.verify',
  SERVICE_PROVIDER: 'provider.verify',
  CAMPAIGN: 'campaign.moderate',
  PROJECT: 'project.moderate',
  INNOVATION: 'innovation.moderate',
  OPPORTUNITY: 'opportunity.moderate',
};
