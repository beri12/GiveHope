import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { CampaignsService } from './campaigns.service';
import { CampaignUpdateDto, CreateCampaignDto, ListCampaignsQuery, ModerateDto, UpdateCampaignDto } from './dto/campaign.dto';

class VerifyDto {
  @IsBoolean()
  verified!: boolean;

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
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

  @Get('moderation/queue') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('campaign.moderate') @ApiBearerAuth()
  queue() {
    return this.campaigns.moderationQueue();
  }

  @Get(':slug') @UseGuards(OptionalJwtAuthGuard)
  bySlug(@Param('slug') slug: string, @CurrentUser() user?: AuthUser) {
    return this.campaigns.bySlug(slug, user);
  }

  @Get(':slug/related')
  related(@Param('slug') slug: string) {
    return this.campaigns.related(slug);
  }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(user, dto);
  }

  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCampaignDto) {
    return this.campaigns.update(user, id, dto);
  }

  @Delete(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.campaigns.remove(user, id);
  }

  @Post(':id/submit') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  submit(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.campaigns.submit(user, id);
  }

  @Post(':id/moderate') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('campaign.moderate') @ApiBearerAuth()
  moderate(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ModerateDto) {
    return this.campaigns.moderate(user, id, dto);
  }

  @Post(':id/close') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  close(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.campaigns.close(user, id);
  }

  @Patch(':id/verify') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('campaign.moderate') @ApiBearerAuth()
  verify(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: VerifyDto) {
    return this.campaigns.setVerified(user, id, dto.verified, dto.note);
  }

  @Post(':id/share') @HttpCode(200)
  share(@Param('id') id: string) {
    return this.campaigns.trackShare(id);
  }

  @Get(':id/updates')
  updates(@Param('id') id: string) {
    return this.campaigns.updates(id);
  }

  @Post(':id/updates') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  postUpdate(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CampaignUpdateDto) {
    return this.campaigns.postUpdate(user, id, dto);
  }
}
