import { Controller, Get, Module, NotFoundException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { publicUser } from '../auth/auth.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get('me')
  async me(@CurrentUser() auth: AuthUser) {
    const user = await this.prisma.user.findUnique({ where: { id: auth.id } });
    if (!user) throw new NotFoundException();
    const [raised, supporters, active] = await Promise.all([
      this.prisma.campaign.aggregate({ where: { organizerId: user.id }, _sum: { raisedCents: true, shareCount: true } }),
      this.prisma.campaign.aggregate({ where: { organizerId: user.id }, _sum: { supporterCount: true } }),
      this.prisma.campaign.count({ where: { organizerId: user.id, status: 'ACTIVE' } }),
    ]);
    return {
      ...publicUser(user),
      stats: {
        raisedCents: raised._sum.raisedCents ?? 0,
        shares: raised._sum.shareCount ?? 0,
        supporters: supporters._sum.supporterCount ?? 0,
        activeCampaigns: active,
      },
    };
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}
