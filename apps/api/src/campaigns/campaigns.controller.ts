import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto, ListCampaignsQuery, UpdateCampaignDto } from './dto/campaign.dto';

class VerifyDto {
  @IsBoolean()
  verified!: boolean;
}

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(private campaigns: CampaignsService) {}

  @Get()
  list(@Query() query: ListCampaignsQuery) {
    return this.campaigns.list(query);
  }

  @Get('stats')
  stats() {
    return this.campaigns.stats();
  }

  @Get('mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() user: AuthUser) {
    return this.campaigns.mine(user.id);
  }

  @Get(':slug')
  bySlug(@Param('slug') slug: string) {
    return this.campaigns.bySlug(slug);
  }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(user, dto);
  }

  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCampaignDto) {
    return this.campaigns.update(user, id, dto);
  }

  @Patch(':id/verify') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN') @ApiBearerAuth()
  verify(@Param('id') id: string, @Body() dto: VerifyDto) {
    return this.campaigns.setVerified(id, dto.verified);
  }

  @Post(':id/share') @HttpCode(200)
  share(@Param('id') id: string) {
    return this.campaigns.trackShare(id);
  }
}
