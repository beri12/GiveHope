import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Project } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/decorators';
import { assertCanManage, assertOrgRole, canManage } from '../common/access';
import { paged, skipTake } from '../common/pagination';
import { uniqueSlug } from '../common/util';
import { D, money, sumDec } from '../common/decimal';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { ActivityService } from '../platform/activity.service';
import * as dto from './projects.dto';

type FundingInput = Pick<Project, 'totalBudget' | 'currency'> & {
  fundingSources: { amount: Prisma.Decimal; status: string; verified: boolean }[];
  campaign?: { raisedCents: number; currency: string } | null;
};

/** Funding status is computed — it is never stored, so it cannot drift from the records. */
export function fundingSummary(p: FundingInput) {
  const received = sumDec(p.fundingSources.filter((s) => s.status === 'RECEIVED').map((s) => s.amount));
  const verifiedReceived = sumDec(p.fundingSources.filter((s) => s.status === 'RECEIVED' && s.verified).map((s) => s.amount));
  const pledged = sumDec(p.fundingSources.filter((s) => s.status === 'PLEDGED').map((s) => s.amount));
  const campaign = p.campaign && p.campaign.currency.toLowerCase() === p.currency.toLowerCase() ? D(p.campaign.raisedCents).dividedBy(100) : D(0);
  const totalReceived = received.plus(campaign);
  const budget = D(p.totalBudget);
  const gap = budget.minus(totalReceived);
  const status = budget.lte(0) ? 'BUDGET_NOT_SET' : totalReceived.gte(budget) ? 'FULLY_FUNDED' : totalReceived.gt(0) ? 'PARTIALLY_FUNDED' : 'SEEKING_FUNDING';
  return {
    totalBudget: budget.toFixed(2), received: totalReceived.toFixed(2), receivedFromSources: received.toFixed(2), receivedViaCampaign: campaign.toFixed(2),
    verifiedReceived: verifiedReceived.toFixed(2), pledged: pledged.toFixed(2), gap: (gap.gt(0) ? gap : D(0)).toFixed(2),
    pct: budget.gt(0) ? Math.min(100, Math.floor(totalReceived.dividedBy(budget).times(100).toNumber())) : 0,
    fundingStatus: status,
  };
}

const listInclude = {
  owner: { select: { id: true, name: true, avatarUrl: true } },
  organization: { select: { id: true, slug: true, name: true, verificationStatus: true } },
  fundingSources: { select: { amount: true, status: true, verified: true } },
  campaign: { select: { raisedCents: true, currency: true, slug: true, status: true } },
  milestones: { select: { status: true } },
} satisfies Prisma.ProjectInclude;

type ListRow = Prisma.ProjectGetPayload<{ include: typeof listInclude }>;
const presentList = (p: ListRow) => {
  const { fundingSources: _f, milestones, moderationNote: _m, deletedAt: _d, ...rest } = p;
  const done = milestones.filter((m) => m.status === 'COMPLETED').length;
  return { ...rest, totalBudget: money(p.totalBudget), funding: fundingSummary(p), milestoneProgress: { done, total: milestones.filter((m) => m.status !== 'CANCELLED').length } };
};

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService, private activity: ActivityService) {}

  async list(q: dto.ProjectQuery) {
    const where: Prisma.ProjectWhereInput = {
      status: 'PUBLISHED', deletedAt: null,
      ...(q.category ? { category: q.category } : {}),
      ...(q.stage ? { stage: q.stage } : {}),
      ...(q.partner ? { requiredPartners: { has: q.partner } } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.q ? { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { summary: { contains: q.q, mode: 'insensitive' } }, { location: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const orderBy: Prisma.ProjectOrderByWithRelationInput =
      q.sort === 'budget' ? { totalBudget: 'desc' } : q.sort === 'ending' ? { endDate: { sort: 'asc', nulls: 'last' } } : { publishedAt: 'desc' };
    if (q.funding) {
      // Funding status is derived; filter a bounded window in memory.
      const rows = (await this.prisma.project.findMany({ where, orderBy, include: listInclude, take: 500 })).map(presentList).filter((p) => p.funding.fundingStatus === q.funding);
      const { skip, take } = skipTake(q);
      return paged(rows.slice(skip, skip + take), rows.length, q);
    }
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({ where, orderBy, skip, take, include: listInclude }),
      this.prisma.project.count({ where }),
    ]);
    return paged(items.map(presentList), total, q);
  }

  async mine(userId: string) {
    const rows = await this.prisma.project.findMany({
      where: { deletedAt: null, OR: [{ ownerId: userId }, { organization: { members: { some: { userId, role: { in: ['OWNER', 'ADMIN', 'EDITOR'] } } } } }] },
      orderBy: { updatedAt: 'desc' }, include: { ...listInclude, _count: { select: { interests: { where: { status: 'PENDING' } } } } },
    });
    return rows.map((p) => ({ ...presentList(p), status: p.status, moderationNote: p.moderationNote, pendingInterests: p._count.interests }));
  }

  async bySlug(slug: string, user?: AuthUser) {
    const p = await this.prisma.project.findUnique({
      where: { slug },
      include: {
        ...listInclude,
        budgetItems: { orderBy: { createdAt: 'asc' } },
        milestones: { orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }] },
        documents: true,
        updates: { orderBy: { createdAt: 'desc' } },
        fundingSources: { orderBy: { createdAt: 'asc' } },
        expenses: { orderBy: { spentAt: 'desc' } },
        innovation: { select: { slug: true, title: true } },
      },
    });
    if (!p || p.deletedAt) throw new NotFoundException('Project not found');
    const manager = await canManage(this.prisma, user, p, 'project.moderate');
    if (p.status !== 'PUBLISHED' && !manager) throw new NotFoundException('Project not found');
    const fx = (v: Prisma.Decimal | null) => money(v);
    const byCategory = new Map<string, Prisma.Decimal>();
    for (const b of p.budgetItems) byCategory.set(b.category, (byCategory.get(b.category) ?? D(0)).plus(b.amount));
    const exp = (s: string) => sumDec(p.expenses.filter((e) => e.status === s).map((e) => e.amount)).toFixed(2);
    const { moderationNote, documents, ...rest } = p;
    return {
      ...rest,
      totalBudget: fx(p.totalBudget),
      budgetItems: p.budgetItems.map((b) => ({ ...b, amount: fx(b.amount) })),
      budgetByCategory: [...byCategory].map(([category, amount]) => ({ category, amount: amount.toFixed(2) })),
      milestones: p.milestones.map((m) => ({ ...m, budget: fx(m.budget) })),
      fundingSources: p.fundingSources.map((s) => ({ ...s, amount: fx(s.amount) })),
      expenses: p.expenses.map((e) => ({ ...e, amount: fx(e.amount) })),
      expenseTotals: { reported: exp('REPORTED'), verified: exp('VERIFIED'), disputed: exp('DISPUTED') },
      documents: manager ? documents : documents.filter((d) => d.isPublic),
      funding: fundingSummary(p),
      ...(manager ? { moderationNote } : {}),
      canManage: manager,
    };
  }

  private async resolveLinks(user: AuthUser, d: { organizationId?: string; campaignId?: string }) {
    if (d.organizationId) await assertOrgRole(this.prisma, d.organizationId, user, 'EDITOR');
    if (d.campaignId) {
      const c = await this.prisma.campaign.findUnique({ where: { id: d.campaignId } });
      if (!c) throw new NotFoundException('Campaign not found');
      await assertCanManage(this.prisma, user, { ownerId: c.organizerId, organizationId: c.organizationId });
    }
  }

  async create(user: AuthUser, d: dto.ProjectDto) {
    await this.resolveLinks(user, d);
    const slug = await uniqueSlug(d.title, (s) => this.prisma.project.findUnique({ where: { slug: s } }));
    const p = await this.prisma.project.create({
      data: {
        ...d, slug, ownerId: user.id, totalBudget: d.totalBudget ?? '0',
        startDate: d.startDate ? new Date(d.startDate) : null, endDate: d.endDate ? new Date(d.endDate) : null,
      },
    });
    await this.activity.record('PROJECT', p.id, user.id, 'project.created');
    return p;
  }

  private async load(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id } });
    if (!p || p.deletedAt) throw new NotFoundException('Project not found');
    return p;
  }

  private async managed(user: AuthUser, id: string, perm?: 'project.moderate') {
    const p = await this.load(id);
    await assertCanManage(this.prisma, user, p, perm);
    return p;
  }

  async update(user: AuthUser, id: string, d: dto.UpdateProjectDto) {
    await this.managed(user, id);
    await this.resolveLinks(user, d);
    const { startDate, endDate, ...rest } = d;
    if (d.endDate && d.startDate && new Date(d.endDate) < new Date(d.startDate)) throw new BadRequestException('End date is before start date');
    return this.prisma.project.update({
      where: { id },
      data: { ...rest, ...(startDate !== undefined ? { startDate: new Date(startDate) } : {}), ...(endDate !== undefined ? { endDate: new Date(endDate) } : {}) },
    });
  }

  async submit(user: AuthUser, id: string) {
    const p = await this.managed(user, id);
    if (!['DRAFT', 'REJECTED'].includes(p.status)) throw new BadRequestException(`Cannot submit a project that is ${p.status}`);
    const missing = (['summary', 'problem', 'objectives', 'country'] as const).filter((k) => !p[k]);
    if (missing.length) throw new BadRequestException(`Complete these fields before submitting: ${missing.join(', ')}`);
    await this.activity.record('PROJECT', id, user.id, 'project.submitted');
    return this.prisma.project.update({ where: { id }, data: { status: 'PENDING_REVIEW' } });
  }

  queue() {
    return this.prisma.project.findMany({ where: { status: 'PENDING_REVIEW', deletedAt: null }, orderBy: { updatedAt: 'asc' }, include: listInclude }).then((r) => r.map(presentList));
  }

  async moderate(user: AuthUser, id: string, d: dto.ModerateDto) {
    const p = await this.load(id);
    if (d.decision !== 'ARCHIVE' && p.status !== 'PENDING_REVIEW') throw new BadRequestException('Not awaiting review');
    if (d.decision !== 'APPROVE' && !d.note?.trim()) throw new BadRequestException('A note explaining the decision is required');
    const status = ({ APPROVE: 'PUBLISHED', REJECT: 'REJECTED', ARCHIVE: 'ARCHIVED' } as const)[d.decision];
    const updated = await this.prisma.project.update({
      where: { id },
      data: { status, moderationNote: d.note ?? null, ...(status === 'PUBLISHED' && !p.publishedAt ? { publishedAt: new Date(), stage: p.stage === 'PROPOSED' ? 'PLANNING' : p.stage } : {}) },
    });
    await this.audit.log(user.id, `project.${d.decision.toLowerCase()}`, 'Project', id, { note: d.note ?? null });
    await this.activity.record('PROJECT', id, user.id, `project.${status.toLowerCase()}`);
    await this.notify.notify(p.ownerId, 'moderation.decision', `"${p.title}" was ${status.toLowerCase()}`, d.note, `/projects/${p.slug}`, { email: true });
    return updated;
  }

  async setStage(user: AuthUser, id: string, d: dto.StageDto) {
    const p = await this.managed(user, id, 'project.moderate');
    if (p.status !== 'PUBLISHED') throw new BadRequestException('Stage can be changed once the project is published');
    const updated = await this.prisma.project.update({ where: { id }, data: { stage: d.stage } });
    await this.activity.record('PROJECT', id, user.id, 'project.stage', { from: p.stage, to: d.stage, note: d.note ?? null });
    await this.notifyFollowers(p, 'project.status', `${p.title} is now ${d.stage.toLowerCase().replace('_', ' ')}`, d.note);
    return updated;
  }

  private async notifyFollowers(p: Project, type: 'project.status' | 'project.milestone' | 'campaign.update', title: string, body?: string) {
    const followers = await this.prisma.follow.findMany({ where: { subjectType: 'PROJECT', subjectId: p.id }, select: { userId: true } });
    await this.notify.notifyMany(followers.map((f) => f.userId).filter((u) => u !== p.ownerId), type, title, body, `/projects/${p.slug}`);
  }

  async remove(user: AuthUser, id: string) {
    await this.managed(user, id, 'project.moderate');
    await this.prisma.project.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }

  // ── Budget ──
  private async recalcBudget(projectId: string) {
    const items = await this.prisma.projectBudgetItem.findMany({ where: { projectId }, select: { amount: true } });
    if (items.length) await this.prisma.project.update({ where: { id: projectId }, data: { totalBudget: sumDec(items.map((i) => i.amount)) } });
  }
  async addBudgetItem(user: AuthUser, id: string, d: dto.BudgetItemDto) {
    await this.managed(user, id);
    const item = await this.prisma.projectBudgetItem.create({ data: { ...d, projectId: id } });
    await this.recalcBudget(id);
    return { ...item, amount: money(item.amount) };
  }
  async removeBudgetItem(user: AuthUser, id: string, itemId: string) {
    await this.managed(user, id);
    await this.prisma.projectBudgetItem.deleteMany({ where: { id: itemId, projectId: id } });
    await this.recalcBudget(id);
    return { ok: true };
  }

  // ── Milestones ──
  async addMilestone(user: AuthUser, id: string, d: dto.MilestoneDto) {
    await this.managed(user, id);
    return this.prisma.projectMilestone.create({
      data: { ...d, projectId: id, startDate: d.startDate ? new Date(d.startDate) : null, dueDate: d.dueDate ? new Date(d.dueDate) : null },
    });
  }
  async updateMilestone(user: AuthUser, id: string, mid: string, d: dto.MilestoneUpdateDto) {
    const p = await this.managed(user, id);
    const m = await this.prisma.projectMilestone.findFirst({ where: { id: mid, projectId: id } });
    if (!m) throw new NotFoundException('Milestone not found');
    const { startDate, dueDate, completedAt, ...rest } = d;
    const completing = d.status === 'COMPLETED' && m.status !== 'COMPLETED';
    const updated = await this.prisma.projectMilestone.update({
      where: { id: mid },
      data: {
        ...rest,
        ...(startDate !== undefined ? { startDate: new Date(startDate) } : {}),
        ...(dueDate !== undefined ? { dueDate: new Date(dueDate) } : {}),
        ...(completedAt ? { completedAt: new Date(completedAt) } : completing ? { completedAt: new Date() } : {}),
      },
    });
    if (d.status && d.status !== m.status) {
      await this.activity.record('PROJECT', id, user.id, 'milestone.status', { milestone: m.title, from: m.status, to: d.status });
      if (completing) await this.notifyFollowers(p, 'project.milestone', `Milestone reached: ${m.title}`, p.title);
    }
    return updated;
  }
  async removeMilestone(user: AuthUser, id: string, mid: string) {
    await this.managed(user, id);
    await this.prisma.projectMilestone.deleteMany({ where: { id: mid, projectId: id } });
    return { ok: true };
  }

  // ── Documents & updates ──
  async addDoc(user: AuthUser, id: string, d: dto.DocDto) {
    await this.managed(user, id);
    return this.prisma.projectDocument.create({ data: { ...d, projectId: id } });
  }
  async removeDoc(user: AuthUser, id: string, docId: string) {
    await this.managed(user, id);
    await this.prisma.projectDocument.deleteMany({ where: { id: docId, projectId: id } });
    return { ok: true };
  }
  async postUpdate(user: AuthUser, id: string, d: dto.ProjectUpdateDto) {
    const p = await this.managed(user, id);
    if (p.status !== 'PUBLISHED') throw new BadRequestException('Publish the project before posting updates');
    const u = await this.prisma.projectUpdate.create({ data: { ...d, projectId: id, authorId: user.id } });
    await this.notifyFollowers(p, 'campaign.update', `${d.kind === 'IMPACT_REPORT' ? 'Impact report' : 'Update'}: ${p.title}`, d.title);
    return u;
  }

  // ── Funding sources & expenses ──
  async addFunding(user: AuthUser, id: string, d: dto.FundingSourceDto) {
    await this.managed(user, id);
    if (d.type === 'INVESTMENT_INFO') throw new BadRequestException('Investments cannot be recorded as project funding on Givora');
    const s = await this.prisma.projectFundingSource.create({ data: { ...d, projectId: id, receivedAt: d.receivedAt ? new Date(d.receivedAt) : null } });
    await this.activity.record('PROJECT', id, user.id, 'funding.added', { name: d.name, amount: d.amount, status: d.status ?? 'PLEDGED' });
    return { ...s, amount: money(s.amount) };
  }
  async updateFunding(user: AuthUser, id: string, fid: string, d: Partial<dto.FundingSourceDto>) {
    await this.managed(user, id);
    const s = await this.prisma.projectFundingSource.findFirst({ where: { id: fid, projectId: id } });
    if (!s) throw new NotFoundException();
    const changedMoney = (d.amount && d.amount !== s.amount.toFixed(2)) || (d.status && d.status !== s.status);
    return this.prisma.projectFundingSource.update({
      where: { id: fid },
      // Editing an amount/status voids an earlier moderator verification.
      data: { ...d, ...(d.receivedAt ? { receivedAt: new Date(d.receivedAt) } : {}), ...(changedMoney ? { verified: false } : {}) },
    });
  }
  async removeFunding(user: AuthUser, id: string, fid: string) {
    await this.managed(user, id);
    await this.prisma.projectFundingSource.deleteMany({ where: { id: fid, projectId: id } });
    return { ok: true };
  }
  async verifyFunding(user: AuthUser, fid: string, verified: boolean) {
    const s = await this.prisma.projectFundingSource.findUnique({ where: { id: fid } });
    if (!s) throw new NotFoundException();
    await this.audit.log(user.id, verified ? 'funding.verify' : 'funding.unverify', 'ProjectFundingSource', fid);
    return this.prisma.projectFundingSource.update({ where: { id: fid }, data: { verified } });
  }
  async addExpense(user: AuthUser, id: string, d: dto.ExpenseDto) {
    await this.managed(user, id);
    const e = await this.prisma.projectExpenseRecord.create({ data: { ...d, projectId: id, spentAt: new Date(d.spentAt), status: 'REPORTED' } });
    await this.activity.record('PROJECT', id, user.id, 'expense.reported', { description: d.description, amount: d.amount });
    return { ...e, amount: money(e.amount) };
  }
  async reviewExpense(user: AuthUser, eid: string, status: dto.ReviewDto['status']) {
    const e = await this.prisma.projectExpenseRecord.findUnique({ where: { id: eid } });
    if (!e) throw new NotFoundException();
    await this.audit.log(user.id, `expense.${status.toLowerCase()}`, 'ProjectExpenseRecord', eid);
    return this.prisma.projectExpenseRecord.update({ where: { id: eid }, data: { status, reviewedBy: user.id } });
  }

  // ── Participation / interest ──
  async expressInterest(user: AuthUser, id: string, d: dto.InterestDto) {
    const p = await this.load(id);
    if (p.status !== 'PUBLISHED') throw new NotFoundException('Project not found');
    if (p.ownerId === user.id) throw new BadRequestException('This is your own project');
    const r = await this.prisma.projectInterest.create({ data: { ...d, projectId: id, userId: user.id } });
    await this.notify.notify(p.ownerId, 'project.interest', `${user.name}: ${d.type.toLowerCase().replace('_', ' ')} — ${p.title}`, d.message.slice(0, 140), '/dashboard/projects', { email: true });
    return r;
  }
  async interests(user: AuthUser, id: string) {
    await this.managed(user, id);
    const rows = await this.prisma.projectInterest.findMany({ where: { projectId: id }, orderBy: { createdAt: 'desc' } });
    const users = await this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.userId) } }, select: { id: true, name: true, avatarUrl: true } });
    return rows.map((r) => ({ ...r, user: users.find((u) => u.id === r.userId) }));
  }
  async myInterests(userId: string) {
    return this.prisma.projectInterest.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, include: { project: { select: { slug: true, title: true } } } });
  }
  async setInterest(user: AuthUser, iid: string, status: dto.InterestStatusDto['status']) {
    const r = await this.prisma.projectInterest.findUnique({ where: { id: iid }, include: { project: true } });
    if (!r) throw new NotFoundException();
    if (status === 'WITHDRAWN') { if (r.userId !== user.id) throw new ForbiddenException(); }
    else await assertCanManage(this.prisma, user, r.project);
    const updated = await this.prisma.projectInterest.update({ where: { id: iid }, data: { status } });
    if (status !== 'WITHDRAWN') await this.notify.notify(r.userId, 'project.interest', `Your request to ${r.project.title} was ${status.toLowerCase()}`, undefined, `/projects/${r.project.slug}`);
    return updated;
  }

  activityLog(user: AuthUser | undefined, id: string) {
    return this.load(id).then(async (p) => {
      if (p.status !== 'PUBLISHED' && !(await canManage(this.prisma, user, p, 'project.moderate'))) throw new NotFoundException();
      return this.activity.list('PROJECT', id);
    });
  }
}
