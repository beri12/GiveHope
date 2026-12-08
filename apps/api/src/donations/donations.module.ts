import { Body, Controller, Get, HttpCode, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { PaymentsModule } from '../payments/payments.module';
import { DonationsService } from './donations.service';
import { CreateDonationDto, ReviewWithdrawalDto, WithdrawalDto } from './dto/donation.dto';

@ApiTags('donations')
@Controller()
export class DonationsController {
  constructor(private donations: DonationsService) {}

  /** Starts a checkout. Returns { donationId, paymentId, checkoutUrl, testMode }. Not a confirmation of payment. */
  @Post('donations') @UseGuards(OptionalJwtAuthGuard)
  create(@Body() dto: CreateDonationDto, @CurrentUser() user?: AuthUser) {
    return this.donations.create(dto, user);
  }

  @Get('donations/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() user: AuthUser) {
    return this.donations.mine(user.id);
  }

  @Get('receipts/:paymentId')
  receipt(@Param('paymentId') paymentId: string) {
    return this.donations.receipt(paymentId);
  }

  @Get('campaigns/:id/daily')
  daily(@Param('id') id: string) {
    return this.donations.daily(id);
  }

  @Get('campaigns/:id/donations')
  forCampaign(@Param('id') id: string) {
    return this.donations.forCampaign(id);
  }

  @Get('campaigns/:id/supporters') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  supporters(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.donations.supporters(user, id);
  }

  @Get('campaigns/:id/finance') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  finance(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.donations.campaignFinance(user, id);
  }

  @Post('campaigns/:id/withdrawals') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  withdraw(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: WithdrawalDto) {
    return this.donations.requestWithdrawal(user, id, dto);
  }

  @Get('withdrawals') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('finance.manage') @ApiBearerAuth()
  withdrawals(@Query('status') status?: string) {
    return this.donations.listWithdrawals(status);
  }

  @Patch('withdrawals/:id') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('finance.manage') @ApiBearerAuth()
  review(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ReviewWithdrawalDto) {
    return this.donations.reviewWithdrawal(user, id, dto);
  }
}

@Module({
  imports: [PaymentsModule],
  controllers: [DonationsController],
  providers: [DonationsService],
})
export class DonationsModule {}
