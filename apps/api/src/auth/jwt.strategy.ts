import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { permissionsFor } from '../common/rbac';
import type { JwtPayload } from './auth.service';
import type { AuthUser } from './decorators';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  /** Roles are read from the database on every request so revocation is immediate. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, status: true, deletedAt: true, roles: { select: { role: true } } },
    });
    if (!user || user.deletedAt || user.status !== 'ACTIVE') throw new UnauthorizedException('Account unavailable');
    const roles = user.roles.map((r) => r.role);
    if (user.role === 'ADMIN' && !roles.includes('SUPER_ADMIN')) roles.push('SUPER_ADMIN');
    return { id: user.id, email: user.email, name: user.name, role: user.role, roles, permissions: [...permissionsFor(roles)], sid: payload.sid };
  }
}
