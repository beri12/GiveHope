import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  private logger = new Logger('Audit');
  constructor(private prisma: PrismaService) {}

  /** Records a security/administrative event. Never throws into the caller. */
  async log(actorId: string | null, action: string, entityType: string, entityId?: string | null, meta?: Prisma.InputJsonValue, ip?: string) {
    try {
      await this.prisma.auditLog.create({ data: { actorId, action, entityType, entityId: entityId ?? null, meta, ip } });
    } catch (e) {
      this.logger.error(`Failed to write audit log ${action}: ${(e as Error).message}`);
    }
  }
}
