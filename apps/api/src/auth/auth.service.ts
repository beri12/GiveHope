import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RoleKey, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { SELF_ASSIGNABLE, permissionsFor } from '../common/rbac';
import { AuditService } from '../platform/audit.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export type JwtPayload = { sub: string; email: string; role: string; sid?: string };
type Ctx = { ip?: string; userAgent?: string };

export const publicUser = (u: User & { roles?: { role: RoleKey }[] }) => {
  const roles = (u.roles ?? []).map((r) => r.role);
  if (u.role === 'ADMIN' && !roles.includes('SUPER_ADMIN')) roles.push('SUPER_ADMIN');
  return {
    id: u.id, email: u.email, name: u.name, avatarUrl: u.avatarUrl, role: u.role, roles,
    permissions: [...permissionsFor(roles)], createdAt: u.createdAt,
  };
};

/** Real bcrypt hash used to equalise timing when the email is unknown. */
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 12);

const ttlMs = (ttl: string) => {
  const m = /^(\d+)([smhd])$/.exec(ttl);
  if (!m) return 7 * 864e5;
  return Number(m[1]) * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as 's' | 'm' | 'h' | 'd'];
};

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const sameDigest = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService, private config: ConfigService, private audit: AuditService) {}

  async register(dto: RegisterDto, ctx: Ctx = {}) {
    const email = dto.email.toLowerCase().trim();
    if (await this.prisma.user.findUnique({ where: { email } })) throw new ConflictException('Email already registered');
    const types = new Set<RoleKey>(['INDIVIDUAL', ...(dto.accountTypes ?? []).filter((r) => SELF_ASSIGNABLE.includes(r))]);
    const user = await this.prisma.user.create({
      data: {
        email, name: dto.name.trim(), passwordHash: await bcrypt.hash(dto.password, 12),
        roles: { create: [...types].map((role) => ({ role })) },
        profile: { create: {} },
      },
      include: { roles: true },
    });
    await this.audit.log(user.id, 'auth.register', 'User', user.id, undefined, ctx.ip);
    return this.issue(user, ctx);
  }

  async login(dto: LoginDto, ctx: Ctx = {}) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase().trim() }, include: { roles: true } });
    // Compare against a dummy hash when the user is missing so timing does not reveal registered emails.
    const ok = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      await this.audit.log(user?.id ?? null, 'auth.login_failed', 'User', user?.id, { email: dto.email.toLowerCase() }, ctx.ip);
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.deletedAt || user.status !== 'ACTIVE') throw new UnauthorizedException('This account is suspended');
    return this.issue(user, ctx);
  }

  async refresh(refreshToken: string, ctx: Ctx = {}) {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, { secret: this.config.getOrThrow('JWT_REFRESH_SECRET') });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (!payload.sid) throw new UnauthorizedException('Refresh token revoked');
    const session = await this.prisma.userSession.findUnique({ where: { id: payload.sid } });
    if (!session || session.revokedAt || session.expiresAt < new Date() || session.userId !== payload.sub) {
      throw new UnauthorizedException('Refresh token revoked');
    }
    // Refresh tokens are high-entropy JWTs, so a SHA-256 digest is the right check. (bcrypt only reads the
    // first 72 bytes, which are identical for every token of the same session — it cannot tell them apart.)
    if (!sameDigest(digest(refreshToken), session.refreshTokenHash)) {
      // Reuse of an already-rotated token: revoke the session (possible theft).
      await this.prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      await this.audit.log(session.userId, 'auth.refresh_reuse', 'UserSession', session.id, undefined, ctx.ip);
      throw new UnauthorizedException('Refresh token revoked');
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, include: { roles: true } });
    if (!user || user.deletedAt || user.status !== 'ACTIVE') throw new UnauthorizedException('Account unavailable');
    return this.issue(user, ctx, session.id, session.refreshTokenHash);
  }

  async logout(userId: string, sid?: string) {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null, ...(sid ? { id: sid } : {}) },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  /** Issues an access + refresh pair. Rotates the refresh token when an existing session id is given. */
  private async issue(user: User & { roles: { role: RoleKey }[] }, ctx: Ctx, sessionId?: string, previousHash?: string) {
    const refreshTtl = this.config.get<string>('JWT_REFRESH_TTL', '7d');
    const session = sessionId
      ? await this.prisma.userSession.findUniqueOrThrow({ where: { id: sessionId } })
      : await this.prisma.userSession.create({
          data: { userId: user.id, refreshTokenHash: '-', userAgent: ctx.userAgent?.slice(0, 250), ip: ctx.ip, expiresAt: new Date(Date.now() + ttlMs(refreshTtl)) },
        });
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role, sid: session.id };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, { secret: this.config.getOrThrow('JWT_ACCESS_SECRET'), expiresIn: this.config.get('JWT_ACCESS_TTL', '15m') }),
      this.jwt.signAsync({ ...payload, jti: randomBytes(16).toString('hex') }, { secret: this.config.getOrThrow('JWT_REFRESH_SECRET'), expiresIn: refreshTtl }),
    ]);
    // Conditional on the previous hash: of two concurrent refreshes with the same token, only one rotates.
    const rotated = await this.prisma.userSession.updateMany({
      where: { id: session.id, revokedAt: null, ...(previousHash ? { refreshTokenHash: previousHash } : {}) },
      data: { refreshTokenHash: digest(refreshToken), lastUsedAt: new Date() },
    });
    if (rotated.count !== 1) throw new UnauthorizedException('Refresh token revoked');
    return { accessToken, refreshToken, user: publicUser(user) };
  }
}
