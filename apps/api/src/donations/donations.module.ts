import { Body, Controller, Get, Module, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/guards';
import { AuthUser, CurrentUser } from '../auth/decorators';
import { DonationsService } from './donations.service';
import { PaymentsService } from './payments.service';
import { CreateDonationDto } from './dto/donation.dto';

@ApiTags('donations')
@Controller()
export class DonationsController {
  constructor(private donations: DonationsService) {}

  @Post('donations') @UseGuards(OptionalJwtAuthGuard)
  create(@Body() dto: CreateDonationDto, @CurrentUser() user?: AuthUser) {
    return this.donations.create(dto, user);
  }

  @Get('donations/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() user: AuthUser) {
    return this.donations.mine(user.id);
  }

  @Get('campaigns/:id/daily')
  daily(@Param('id') id: string) {
    return this.donations.daily(id);
  }

  @Get('campaigns/:id/donations')
  forCampaign(@Param('id') id: string) {
    return this.donations.forCampaign(id);
  }
}

@Module({
  controllers: [DonationsController],
  providers: [DonationsService, PaymentsService],
})
export class DonationsModule {}
