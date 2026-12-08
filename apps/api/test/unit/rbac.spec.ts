import { ADMIN_ROLES, PERMISSIONS, SELF_ASSIGNABLE, permissionsFor } from '../../src/common/rbac';

describe('RBAC', () => {
  it('gives user roles no admin permissions', () => {
    expect(permissionsFor(SELF_ASSIGNABLE).size).toBe(0);
  });
  it('never lets a user self-assign an admin role', () => {
    for (const r of ADMIN_ROLES) expect(SELF_ASSIGNABLE).not.toContain(r);
  });
  it('gives SUPER_ADMIN every permission', () => {
    expect(permissionsFor(['SUPER_ADMIN']).size).toBe(PERMISSIONS.length);
  });
  it('scopes moderators to their module', () => {
    const p = permissionsFor(['CAMPAIGN_MODERATOR']);
    expect(p.has('campaign.moderate')).toBe(true);
    expect(p.has('finance.manage')).toBe(false);
    expect(p.has('innovation.moderate')).toBe(false);
    expect(p.has('roles.manage')).toBe(false);
  });
  it('combines permissions from multiple roles', () => {
    const p = permissionsFor(['FINANCE_MANAGER', 'FACILITATOR', 'FOUNDER']);
    expect(p.has('finance.manage') && p.has('facilitation.manage')).toBe(true);
  });
  it('keeps finance separate from verification', () => {
    expect(permissionsFor(['FINANCE_MANAGER']).has('organization.verify')).toBe(false);
    expect(permissionsFor(['ORGANIZATION_VERIFIER']).has('finance.manage')).toBe(false);
  });
});
