import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { OrgMemberRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser, can } from '../auth/decorators';
import type { Permission } from './rbac';

const RANK: Record<OrgMemberRole, number> = { VIEWER: 0, FINANCE: 1, EDITOR: 2, ADMIN: 3, OWNER: 4 };

/** Returns the member's org role or null. */
export async function orgRole(prisma: PrismaService, orgId: string, userId: string) {
  const m = await prisma.organizationMember.findUnique({ where: { organizationId_userId: { organizationId: orgId, userId } } });
  return m?.role ?? null;
}

export async function assertOrgRole(prisma: PrismaService, orgId: string, user: AuthUser, min: OrgMemberRole, bypass?: Permission) {
  if (bypass && can(user, bypass)) return;
  const r = await orgRole(prisma, orgId, user.id);
  if (!r || RANK[r] < RANK[min]) throw new ForbiddenException(`Requires ${min} role in this organization`);
}

/** Owner of a record, an editor of its organization, or a holder of the moderator permission. */
export async function assertCanManage(
  prisma: PrismaService,
  user: AuthUser,
  rec: { ownerId: string; organizationId?: string | null } | null,
  moderatorPerm?: Permission,
) {
  if (!rec) throw new NotFoundException();
  if (rec.ownerId === user.id) return;
  if (moderatorPerm && can(user, moderatorPerm)) return;
  if (rec.organizationId) {
    const r = await orgRole(prisma, rec.organizationId, user.id);
    if (r && RANK[r] >= RANK.EDITOR) return;
  }
  throw new ForbiddenException();
}

export async function canManage(prisma: PrismaService, user: AuthUser | undefined, rec: { ownerId: string; organizationId?: string | null }, perm?: Permission) {
  if (!user) return false;
  try { await assertCanManage(prisma, user, rec, perm); return true; } catch { return false; }
}
