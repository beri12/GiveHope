import { Body, Controller, Delete, Get, HttpCode, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, OptionalJwtAuthGuard, PermissionsGuard } from '../auth/guards';
import { AuthUser, CurrentUser, RequirePermissions } from '../auth/decorators';
import { ProjectsService } from './projects.service';
import * as dto from './projects.dto';

@ApiTags('projects')
@Controller('projects')
export class ProjectsController {
  constructor(private svc: ProjectsService) {}

  @Get() list(@Query() q: dto.ProjectQuery) { return this.svc.list(q); }

  @Get('mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  mine(@CurrentUser() u: AuthUser) { return this.svc.mine(u.id); }

  @Get('interests/mine') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  myInterests(@CurrentUser() u: AuthUser) { return this.svc.myInterests(u.id); }

  @Patch('interests/:iid') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  setInterest(@CurrentUser() u: AuthUser, @Param('iid') iid: string, @Body() d: dto.InterestStatusDto) { return this.svc.setInterest(u, iid, d.status); }

  @Get('moderation/queue') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('project.moderate') @ApiBearerAuth()
  queue() { return this.svc.queue(); }

  @Patch('funding/:fid/verify') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('project.moderate') @ApiBearerAuth()
  verifyFunding(@CurrentUser() u: AuthUser, @Param('fid') fid: string, @Body() d: dto.VerifyFundingDto) { return this.svc.verifyFunding(u, fid, d.verified); }

  @Patch('expenses/:eid/review') @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('project.moderate') @ApiBearerAuth()
  reviewExpense(@CurrentUser() u: AuthUser, @Param('eid') eid: string, @Body() d: dto.ReviewDto) { return this.svc.reviewExpense(u, eid, d.status); }

  @Get(':slug') @UseGuards(OptionalJwtAuthGuard)
  bySlug(@Param('slug') slug: string, @CurrentUser() u?: AuthUser) { return this.svc.bySlug(slug, u); }

  @Get(':id/activity') @UseGuards(OptionalJwtAuthGuard)
  activity(@Param('id') id: string, @CurrentUser() u?: AuthUser) { return this.svc.activityLog(u, id); }

  @Post() @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  create(@CurrentUser() u: AuthUser, @Body() d: dto.ProjectDto) { return this.svc.create(u, d); }

  @Patch(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.UpdateProjectDto) { return this.svc.update(u, id, d); }

  @Delete(':id') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.remove(u, id); }

  @Post(':id/submit') @HttpCode(200) @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  submit(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.submit(u, id); }

  @Post(':id/moderate') @HttpCode(200) @UseGuards(JwtAuthGuard, PermissionsGuard) @RequirePermissions('project.moderate') @ApiBearerAuth()
  moderate(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.ModerateDto) { return this.svc.moderate(u, id, d); }

  @Patch(':id/stage') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  stage(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.StageDto) { return this.svc.setStage(u, id, d); }

  @Post(':id/budget') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addBudget(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.BudgetItemDto) { return this.svc.addBudgetItem(u, id, d); }

  @Delete(':id/budget/:itemId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeBudget(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('itemId') i: string) { return this.svc.removeBudgetItem(u, id, i); }

  @Post(':id/milestones') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addMilestone(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.MilestoneDto) { return this.svc.addMilestone(u, id, d); }

  @Patch(':id/milestones/:mid') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  updateMilestone(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('mid') m: string, @Body() d: dto.MilestoneUpdateDto) { return this.svc.updateMilestone(u, id, m, d); }

  @Delete(':id/milestones/:mid') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeMilestone(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('mid') m: string) { return this.svc.removeMilestone(u, id, m); }

  @Post(':id/documents') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addDoc(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.DocDto) { return this.svc.addDoc(u, id, d); }

  @Delete(':id/documents/:docId') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeDoc(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('docId') d: string) { return this.svc.removeDoc(u, id, d); }

  @Post(':id/updates') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  postUpdate(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.ProjectUpdateDto) { return this.svc.postUpdate(u, id, d); }

  @Post(':id/funding') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addFunding(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.FundingSourceDto) { return this.svc.addFunding(u, id, d); }

  @Patch(':id/funding/:fid') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  updateFunding(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('fid') f: string, @Body() d: dto.FundingSourceDto) { return this.svc.updateFunding(u, id, f, d); }

  @Delete(':id/funding/:fid') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  removeFunding(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('fid') f: string) { return this.svc.removeFunding(u, id, f); }

  @Post(':id/expenses') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  addExpense(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.ExpenseDto) { return this.svc.addExpense(u, id, d); }

  @Post(':id/interest') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  interest(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: dto.InterestDto) { return this.svc.expressInterest(u, id, d); }

  @Get(':id/interests') @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  interests(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.svc.interests(u, id); }
}

@Module({ controllers: [ProjectsController], providers: [ProjectsService] })
export class ProjectsModule {}
