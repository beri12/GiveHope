import { Body, Controller, Get, HttpCode, Module, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsOptional, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';

class ReadDto {
  @IsOptional() @IsArray() @ArrayMaxSize(200) @IsString({ each: true }) ids?: string[];
}

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query('unread') unread?: string) {
    return this.prisma.notification.findMany({ where: { userId: u.id, ...(unread === 'true' ? { readAt: null } : {}) }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Get('count')
  async count(@CurrentUser() u: AuthUser) {
    return { unread: await this.prisma.notification.count({ where: { userId: u.id, readAt: null } }) };
  }

  @Post('read') @HttpCode(200)
  async read(@CurrentUser() u: AuthUser, @Body() d: ReadDto) {
    const r = await this.prisma.notification.updateMany({ where: { userId: u.id, readAt: null, ...(d.ids?.length ? { id: { in: d.ids } } : {}) }, data: { readAt: new Date() } });
    return { updated: r.count };
  }
}

@Module({ controllers: [NotificationsController] })
export class NotificationsModule {}
