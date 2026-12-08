import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { RoleKey } from '@prisma/client';
import type { Permission } from '../common/rbac';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  /** Legacy column. */
  role: 'USER' | 'ADMIN';
  roles: RoleKey[];
  permissions: Permission[];
  sid?: string;
};

export const can = (user: AuthUser | undefined, p: Permission) => !!user?.permissions.includes(p);

export const ROLES_KEY = 'roles';
/** Legacy decorator — 'ADMIN' now means "holds an administrative role". */
export const Roles = (...roles: Array<'USER' | 'ADMIN'>) => SetMetadata(ROLES_KEY, roles);

export const PERMS_KEY = 'permissions';
/** Requires ALL listed permissions. Use with JwtAuthGuard + PermissionsGuard. */
export const RequirePermissions = (...perms: Permission[]) => SetMetadata(PERMS_KEY, perms);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => ctx.switchToHttp().getRequest().user,
);
