import { Body, Controller, Delete, Get, HttpCode, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { FacilitationService } from './facilitation.service';
import * as dto from './facilitation.dto';

@ApiTags('providers')
@Controller('providers')
export class ProvidersController {
  constructor(private svc: FacilitationService) {}

  @Get() list(@Query() q: dto.ProviderQuery) { return this.svc.listProviders(q); }

  @Get('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  me(@CurrentUser() u: AuthUser) { return this.svc.myProvider(u.id); }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() u: AuthUser, @Body() d: dto.ProviderDto) { return this.svc.createProvider(u, d); }

  @Patch('me') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() u: AuthUser, @Body() d: dto.UpdateProviderDto) { return this.svc.updateProvider(u, d); }

  @Post('me/listings') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addListing(@CurrentUser() u: AuthUser, @Body() d: dto.ListingDto) { return this.svc.addListing(u, d); }

  @Patch('me/listings/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  updateListing(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.UpdateListingDto) { return this.svc.updateListing(u, id, d); }

  @Delete('me/listings/:id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeListing(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.removeListing(u, id); }

  @Get(':slug') bySlug(@Param('slug') slug: string) { return this.svc.providerBySlug(slug); }
}

@ApiTags('facilitation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class FacilitationController {
  constructor(private svc: FacilitationService) {}

  /** Open requests — visible to signed-in members so providers can discover them. */
  @Get('facilitation') list(@Query() q: dto.RequestQuery) { return this.svc.listOpen(q); }

  @Get('facilitation/mine') mine(@CurrentUser() u: AuthUser) { return this.svc.mine(u.id); }

  @Get('facilitation/admin/queue') @UseGuards(PermissionsGuard) @RequirePermissions('facilitation.manage')
  queue(@Query('status') status?: string) { return this.svc.adminQueue(status); }

  @Post('facilitation') create(@CurrentUser() u: AuthUser, @Body() d: dto.RequestDto) { return this.svc.createRequest(u, d); }

  @Get('facilitation/:id') get(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.get(u, id); }

  @Patch('facilitation/:id') update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.UpdateRequestDto) { return this.svc.update(u, id, d); }

  @Post('facilitation/:id/publish') @HttpCode(200) publish(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.publish(u, id); }

  @Post('facilitation/:id/assign') @HttpCode(200) @UseGuards(PermissionsGuard) @RequirePermissions('facilitation.manage')
  assign(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.AssignDto) { return this.svc.assign(u, id, d); }

  @Post('facilitation/:id/matches') @UseGuards(PermissionsGuard) @RequirePermissions('facilitation.manage')
  match(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.MatchDto) { return this.svc.addMatch(u, id, d); }

  @Post('facilitation/:id/introductions') @UseGuards(PermissionsGuard) @RequirePermissions('facilitation.manage')
  introduce(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.IntroDto) { return this.svc.introduce(u, id, d); }

  @Post('facilitation/:id/close') @HttpCode(200) close(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.CloseDto) { return this.svc.close(u, id, d); }

  @Post('facilitation/:id/cancel') @HttpCode(200) cancel(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.CloseDto) { return this.svc.close(u, id, d, true); }

  @Get('facilitation/:id/activity') activity(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.activityLog(u, id); }

  @Post('facilitation/:id/proposals') propose(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.ProposalDto) { return this.svc.submitProposal(u, id, d); }

  @Get('proposals/mine') myProposals(@CurrentUser() u: AuthUser) { return this.svc.myProposals(u); }

  @Patch('proposals/:id') proposalStatus(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.ProposalStatusDto) { return this.svc.setProposalStatus(u, id, d); }

  @Get('collaborations/mine') myCollabs(@CurrentUser() u: AuthUser) { return this.svc.myCollaborations(u); }

  @Get('collaborations/:id') collab(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.getCollab(u, id); }

  @Post('collaborations/:id/deliverables') addDel(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.DeliverableDto) { return this.svc.addDeliverable(u, id, d); }

  @Patch('collaborations/:id/deliverables/:did') updDel(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('did') did: string, @Body() d: dto.DeliverableUpdateDto) { return this.svc.updateDeliverable(u, id, did, d); }

  @Post('collaborations/:id/complete') @HttpCode(200) complete(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.CloseDto) { return this.svc.completeCollab(u, id, d); }

  @Post('collaborations/:id/feedback') feedback(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.FeedbackDto) { return this.svc.feedback(u, id, d); }
}

@Module({ controllers: [ProvidersController, FacilitationController], providers: [FacilitationService] })
export class FacilitationModule {}
