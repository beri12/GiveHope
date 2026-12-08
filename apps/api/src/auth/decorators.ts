import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

export type AuthUser = { id: string; email: string; role: 'USER' | 'ADMIN' };

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Array<'USER' | 'ADMIN'>) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => ctx.switchToHttp().getRequest().user,
);
