import { Body, Controller, Get, Headers, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { PaymentsService } from './payments.service';

class SandboxDto {
  @IsIn(['succeed', 'fail'])
  outcome!: 'succeed' | 'fail';
}

class RefundDto {
  @IsOptional() @IsInt() @Min(1)
  amountCents?: number;

  @IsString() @Length(3, 500)
  reason!: string;
}

@ApiTags('payments')
@Controller()
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  @Get('payments/providers')
  providers() {
    return this.payments.available();
  }

  @Get('payments/:id')
  status(@Param('id') id: string) {
    return this.payments.status(id);
  }

  /** Raw body is required for signature verification. */
  @Post('payments/webhooks/:provider') @HttpCode(200) @SkipThrottle() @ApiExcludeEndpoint()
  webhook(@Param('provider') provider: string, @Req() req: RawBodyRequest<Request>, @Headers() headers: Record<string, string>) {
    return this.payments.handleWebhook(provider, req.rawBody, headers);
  }

  @Post('payments/sandbox/:id/complete') @HttpCode(200)
  sandbox(@Param('id') id: string, @Body() dto: SandboxDto) {
    return this.payments.completeSandbox(id, dto.outcome);
  }

  @Post('donations/:id/refund') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('finance.manage') @ApiBearerAuth()
  refund(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RefundDto) {
    return this.payments.refund(user, id, dto.amountCents, dto.reason);
  }
}
