import { Injectable } from '@nestjs/common';
import { Prisma, SubjectType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActivityService {
  constructor(private prisma: PrismaService) {}

  record(subjectType: SubjectType, subjectId: string, actorId: string | null, action: string, detail?: Prisma.InputJsonValue) {
    return this.prisma.activityEvent.create({ data: { subjectType, subjectId, actorId, action, detail } });
  }

  list(subjectType: SubjectType, subjectId: string) {
    return this.prisma.activityEvent.findMany({ where: { subjectType, subjectId }, orderBy: { createdAt: 'desc' }, take: 200 });
  }
}
