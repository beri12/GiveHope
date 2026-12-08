import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FacilitationRequest, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser, can } from '../auth/decorators';
import { assertCanManage, assertOrgRole } from '../common/access';
import { paged, skipTake } from '../common/pagination';
import { uniqueSlug } from '../common/util';
import { D, money } from '../common/decimal';
import { AuditService } from '../platform/audit.service';
import { NotificationsService } from '../platform/notifications.service';
import { ActivityService } from '../platform/activity.service';
import * as dto from './facilitation.dto';

const providerCard = { id: true, slug: true, displayName: true, headline: true, categories: true, country: true, location: true, availability: true, verificationStatus: true, isMentor: true, isDemo: true, experienceYears: true, userId: true } satisfies Prisma.ServiceProviderProfileSelect;
const OPEN: FacilitationRequest['status'][] = ['OPEN', 'IN_REVIEW', 'MATCHING'];

@Injectable()
export class FacilitationService {
  constructor(private prisma: PrismaService, private audit: AuditService, private notify: NotificationsService, private activity: ActivityService) {}

  // ───── Providers ─────
  async listProviders(q: dto.ProviderQuery) {
    const where: Prisma.ServiceProviderProfileWhereInput = {
      deletedAt: null,
      ...(q.category ? { categories: { has: q.category } } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.availability ? { availability: q.availability } : {}),
      ...(q.mentor ? { isMentor: true } : {}),
      ...(q.verified ? { verificationStatus: 'VERIFIED' } : {}),
      ...(q.q ? { OR: [{ displayName: { contains: q.q, mode: 'insensitive' } }, { headline: { contains: q.q, mode: 'insensitive' } }, { skills: { has: q.q } }, { description: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.serviceProviderProfile.findMany({ where, skip, take, orderBy: [{ verificationStatus: 'asc' }, { updatedAt: 'desc' }], select: { ...providerCard, skills: true } }),
      this.prisma.serviceProviderProfile.count({ where }),
    ]);
    return paged(items, total, q);
  }

  private async reviewsFor(providerId: string) {
    const reviews = await this.prisma.review.findMany({ where: { subjectType: 'SERVICE_PROVIDER', subjectId: providerId }, orderBy: { createdAt: 'desc' }, take: 50 });
    const authors = await this.prisma.user.findMany({ where: { id: { in: reviews.map((r) => r.reviewerId) } }, select: { id: true, name: true } });
    const avg = reviews.length ? Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10 : null;
    return { avg, count: reviews.length, items: reviews.map((r) => ({ ...r, reviewer: authors.find((a) => a.id === r.reviewerId)?.name ?? 'Givora member' })) };
  }

  async providerBySlug(slug: string) {
    const p = await this.prisma.serviceProviderProfile.findUnique({
      where: { slug },
      include: { listings: { where: { active: true } }, organization: { select: { slug: true, name: true, verificationStatus: true } }, user: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!p || p.deletedAt) throw new NotFoundException('Provider not found');
    const completed = await this.prisma.collaboration.count({ where: { providerId: p.id, status: 'COMPLETED' } });
    const { deletedAt: _d, ...rest } = p;
    return { ...rest, listings: p.listings.map((l) => ({ ...l, priceFrom: money(l.priceFrom) })), completedCollaborations: completed, reviews: await this.reviewsFor(p.id) };
  }

  async myProvider(userId: string) {
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { userId }, include: { listings: true } });
    return p && !p.deletedAt ? { ...p, listings: p.listings.map((l) => ({ ...l, priceFrom: money(l.priceFrom) })) } : null;
  }

  async createProvider(user: AuthUser, d: dto.ProviderDto) {
    if (await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } })) throw new BadRequestException('You already have a provider profile');
    if (d.organizationId) await assertOrgRole(this.prisma, d.organizationId, user, 'ADMIN');
    const slug = await uniqueSlug(d.displayName, (s) => this.prisma.serviceProviderProfile.findUnique({ where: { slug: s } }));
    const p = await this.prisma.serviceProviderProfile.create({ data: { ...d, slug, userId: user.id } });
    await this.prisma.userRole.createMany({
      data: [{ userId: user.id, role: 'SERVICE_PROVIDER' as const }, ...(d.isMentor ? [{ userId: user.id, role: 'MENTOR' as const }] : [])], skipDuplicates: true,
    });
    return p;
  }

  async updateProvider(user: AuthUser, d: dto.UpdateProviderDto) {
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } });
    if (!p) throw new NotFoundException('Create a provider profile first');
    if (d.organizationId) await assertOrgRole(this.prisma, d.organizationId, user, 'ADMIN');
    // Self-reported credentials changing invalidates an earlier verification.
    const reset = d.certifications && p.verificationStatus === 'VERIFIED' && JSON.stringify(d.certifications) !== JSON.stringify(p.certifications);
    if (d.isMentor) await this.prisma.userRole.createMany({ data: [{ userId: user.id, role: 'MENTOR' }], skipDuplicates: true });
    return this.prisma.serviceProviderProfile.update({ where: { id: p.id }, data: { ...d, ...(reset ? { verificationStatus: 'NOT_SUBMITTED' } : {}) } });
  }

  private async ownProvider(user: AuthUser) {
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } });
    if (!p || p.deletedAt) throw new ForbiddenException('You need a service provider profile');
    return p;
  }

  async addListing(user: AuthUser, d: dto.ListingDto) {
    const p = await this.ownProvider(user);
    return this.prisma.serviceListing.create({ data: { ...d, providerId: p.id } });
  }
  async updateListing(user: AuthUser, id: string, d: Partial<dto.ListingDto>) {
    const p = await this.ownProvider(user);
    const l = await this.prisma.serviceListing.findFirst({ where: { id, providerId: p.id } });
    if (!l) throw new NotFoundException();
    return this.prisma.serviceListing.update({ where: { id }, data: d });
  }
  async removeListing(user: AuthUser, id: string) {
    const p = await this.ownProvider(user);
    await this.prisma.serviceListing.deleteMany({ where: { id, providerId: p.id } });
    return { ok: true };
  }

  // ───── Requests ─────
  private presentRequest(r: FacilitationRequest) {
    return { ...r, budgetMin: money(r.budgetMin), budgetMax: money(r.budgetMax) };
  }

  async createRequest(user: AuthUser, d: dto.RequestDto) {
    if (d.organizationId) await assertOrgRole(this.prisma, d.organizationId, user, 'EDITOR');
    if (d.projectId) await assertCanManage(this.prisma, user, await this.prisma.project.findUnique({ where: { id: d.projectId } }));
    if (d.innovationId) await assertCanManage(this.prisma, user, await this.prisma.innovation.findUnique({ where: { id: d.innovationId } }));
    if (d.budgetMin && d.budgetMax && D(d.budgetMin).gt(D(d.budgetMax))) throw new BadRequestException('Minimum budget exceeds maximum');
    const { submit, details, ...rest } = d;
    const r = await this.prisma.facilitationRequest.create({
      data: { ...rest, details: details as Prisma.InputJsonValue, ownerId: user.id, status: submit ? 'OPEN' : 'DRAFT' },
    });
    await this.activity.record('FACILITATION_REQUEST', r.id, user.id, submit ? 'request.published' : 'request.drafted');
    if (submit) await this.alertFacilitators(r);
    return this.presentRequest(r);
  }

  private async alertFacilitators(r: FacilitationRequest) {
    const facilitators = await this.prisma.userRole.findMany({ where: { role: { in: ['FACILITATOR', 'SUPER_ADMIN', 'PLATFORM_ADMIN'] } }, select: { userId: true } });
    await this.notify.notifyMany(facilitators.map((f) => f.userId).filter((u) => u !== r.ownerId), 'facilitation.request', `New facilitation request: ${r.title}`, r.partnerType, `/admin/facilitation/${r.id}`);
  }

  async listOpen(q: dto.RequestQuery) {
    const where: Prisma.FacilitationRequestWhereInput = {
      status: { in: OPEN },
      ...(q.partnerType ? { partnerType: q.partnerType } : {}),
      ...(q.category ? { serviceCategories: { has: q.category } } : {}),
      ...(q.country ? { country: { equals: q.country, mode: 'insensitive' } } : {}),
      ...(q.q ? { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const { skip, take } = skipTake(q);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.facilitationRequest.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: { _count: { select: { proposals: true } } } }),
      this.prisma.facilitationRequest.count({ where }),
    ]);
    return paged(items.map(({ _count, ...r }) => ({ ...this.presentRequest(r), proposalCount: _count.proposals })), total, q);
  }

  mine(userId: string) {
    return this.prisma.facilitationRequest.findMany({
      where: { ownerId: userId }, orderBy: { updatedAt: 'desc' }, include: { _count: { select: { proposals: true, matches: true } } },
    }).then((r) => r.map(({ _count, ...x }) => ({ ...this.presentRequest(x), proposalCount: _count.proposals, matchCount: _count.matches })));
  }

  adminQueue(status?: string) {
    return this.prisma.facilitationRequest.findMany({
      where: status ? { status: status as never } : { status: { notIn: ['DRAFT', 'CLOSED', 'CANCELLED', 'COMPLETED'] } },
      orderBy: { createdAt: 'asc' },
      include: { owner: { select: { id: true, name: true } }, assignedFacilitator: { select: { id: true, name: true } }, _count: { select: { proposals: true, matches: true } } },
    }).then((r) => r.map(({ _count, ...x }) => ({ ...this.presentRequest(x), proposalCount: _count.proposals, matchCount: _count.matches })));
  }

  private async loadRequest(id: string) {
    const r = await this.prisma.facilitationRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');
    return r;
  }

  private role(user: AuthUser, r: FacilitationRequest): 'owner' | 'facilitator' | 'viewer' {
    if (r.ownerId === user.id) return 'owner';
    if (can(user, 'facilitation.manage')) return 'facilitator';
    return 'viewer';
  }

  async get(user: AuthUser, id: string) {
    const r = await this.prisma.facilitationRequest.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, avatarUrl: true } },
        assignedFacilitator: { select: { id: true, name: true } },
        matches: { include: { provider: { select: providerCard } }, orderBy: { createdAt: 'asc' } },
        proposals: { include: { provider: { select: providerCard } }, orderBy: { createdAt: 'asc' } },
        introductions: { orderBy: { createdAt: 'desc' } },
        collaborations: { select: { id: true, title: true, status: true } },
      },
    });
    if (!r) throw new NotFoundException('Request not found');
    const role = this.role(user, r);
    const myProvider = await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } });
    const proposals = r.proposals.map((p) => ({ ...p, estimatedCost: money(p.estimatedCost) }));
    if (role === 'viewer') {
      const matched = !!myProvider && r.matches.some((m) => m.providerId === myProvider.id);
      if (!OPEN.includes(r.status) && !matched && !proposals.some((p) => p.providerId === myProvider?.id)) throw new NotFoundException('Request not found');
      return {
        ...this.presentRequest(r), owner: r.owner, role, matches: [], introductions: [], collaborations: [],
        proposals: proposals.filter((p) => p.providerId === myProvider?.id), proposalCount: r.proposals.length, myProviderId: myProvider?.id ?? null,
      };
    }
    return { ...this.presentRequest(r), role, owner: r.owner, assignedFacilitator: r.assignedFacilitator, matches: r.matches, proposals, introductions: r.introductions, collaborations: r.collaborations, myProviderId: myProvider?.id ?? null };
  }

  async update(user: AuthUser, id: string, d: dto.UpdateRequestDto) {
    const r = await this.loadRequest(id);
    if (r.ownerId !== user.id) throw new ForbiddenException();
    if (!['DRAFT', ...OPEN].includes(r.status)) throw new BadRequestException('This request can no longer be edited');
    const { submit: _s, details, ...rest } = d;
    return this.presentRequest(await this.prisma.facilitationRequest.update({ where: { id }, data: { ...rest, ...(details ? { details: details as Prisma.InputJsonValue } : {}) } }));
  }

  async publish(user: AuthUser, id: string) {
    const r = await this.loadRequest(id);
    if (r.ownerId !== user.id) throw new ForbiddenException();
    if (r.status !== 'DRAFT') throw new BadRequestException('Only drafts can be published');
    const updated = await this.prisma.facilitationRequest.update({ where: { id }, data: { status: 'OPEN' } });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, 'request.published');
    await this.alertFacilitators(updated);
    return this.presentRequest(updated);
  }

  async assign(user: AuthUser, id: string, d: dto.AssignDto) {
    const r = await this.loadRequest(id);
    const facilitatorId = d.facilitatorId ?? user.id;
    if (facilitatorId !== user.id) {
      const ok = await this.prisma.userRole.findFirst({ where: { userId: facilitatorId, role: { in: ['FACILITATOR', 'SUPER_ADMIN', 'PLATFORM_ADMIN'] } } });
      if (!ok) throw new BadRequestException('That user is not a facilitator');
    }
    const updated = await this.prisma.facilitationRequest.update({ where: { id }, data: { assignedFacilitatorId: facilitatorId, status: r.status === 'OPEN' ? 'IN_REVIEW' : r.status } });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, 'request.assigned', { facilitatorId });
    return this.presentRequest(updated);
  }

  /** A suggestion only — Givora does not warrant that a provider is suitable. */
  async addMatch(user: AuthUser, id: string, d: dto.MatchDto) {
    const r = await this.loadRequest(id);
    if (!OPEN.includes(r.status)) throw new BadRequestException('Matching is closed for this request');
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { id: d.providerId } });
    if (!p || p.deletedAt) throw new NotFoundException('Provider not found');
    if (p.userId === r.ownerId) throw new BadRequestException('Cannot match the requester with themselves');
    const m = await this.prisma.partnerMatch.create({ data: { requestId: id, providerId: p.id, suggestedById: user.id, note: d.note } });
    await this.prisma.facilitationRequest.update({ where: { id }, data: { status: 'MATCHING' } });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, 'match.suggested', { provider: p.displayName });
    await this.notify.notify(p.userId, 'facilitation.request', `A request that may fit your services: ${r.title}`, 'A Givora facilitator suggested you review this request. Submitting a proposal is optional.', `/partners/requests/${id}`, { email: true });
    return m;
  }

  async introduce(user: AuthUser, id: string, d: dto.IntroDto) {
    const r = await this.loadRequest(id);
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { id: d.providerId } });
    if (!p) throw new NotFoundException('Provider not found');
    const intro = await this.prisma.introductionRecord.create({ data: { requestId: id, introducedById: user.id, partyAUserId: r.ownerId, partyBUserId: p.userId, note: d.note } });
    await this.prisma.partnerMatch.upsert({
      where: { requestId_providerId: { requestId: id, providerId: p.id } },
      create: { requestId: id, providerId: p.id, suggestedById: user.id, status: 'INTRODUCED' },
      update: { status: 'INTRODUCED' },
    });
    // Open a three-way conversation so the introduction is actionable.
    await this.prisma.conversation.create({
      data: {
        subject: `Introduction: ${r.title}`, contextType: 'FACILITATION_REQUEST', contextId: id,
        participants: { create: [...new Set([r.ownerId, p.userId, user.id])].map((userId) => ({ userId })) },
        messages: { create: { senderId: user.id, body: d.note } },
      },
    });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, 'introduction.made', { provider: p.displayName });
    await this.notify.notifyMany([r.ownerId, p.userId], 'collaboration.request', `Introduction: ${r.title}`, 'A facilitator introduced you. An introduction is not an agreement.', '/messages');
    await this.audit.log(user.id, 'facilitation.introduce', 'FacilitationRequest', id, { providerId: p.id });
    return intro;
  }

  async close(user: AuthUser, id: string, d: dto.CloseDto, cancel = false) {
    const r = await this.loadRequest(id);
    const role = this.role(user, r);
    if (role === 'viewer') throw new ForbiddenException();
    if (['CLOSED', 'CANCELLED', 'COMPLETED'].includes(r.status)) throw new BadRequestException('Already closed');
    const updated = await this.prisma.facilitationRequest.update({ where: { id }, data: { status: cancel ? 'CANCELLED' : 'CLOSED', outcome: d.outcome, closedAt: new Date() } });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, cancel ? 'request.cancelled' : 'request.closed', { outcome: d.outcome });
    return this.presentRequest(updated);
  }

  async activityLog(user: AuthUser, id: string) {
    const r = await this.loadRequest(id);
    if (this.role(user, r) === 'viewer') throw new ForbiddenException();
    return this.activity.list('FACILITATION_REQUEST', id);
  }

  // ───── Proposals ─────
  async submitProposal(user: AuthUser, id: string, d: dto.ProposalDto) {
    const r = await this.loadRequest(id);
    const p = await this.ownProvider(user);
    if (!OPEN.includes(r.status)) throw new BadRequestException('This request is not accepting proposals');
    if (r.ownerId === user.id) throw new BadRequestException('You cannot propose on your own request');
    const proposal = await this.prisma.partnershipProposal.create({ data: { ...d, requestId: id, providerId: p.id, submittedById: user.id } });
    await this.prisma.partnerMatch.updateMany({ where: { requestId: id, providerId: p.id }, data: { status: 'PROPOSAL_SUBMITTED' } });
    await this.activity.record('FACILITATION_REQUEST', id, user.id, 'proposal.submitted', { provider: p.displayName });
    await this.notify.notify(r.ownerId, 'proposal.received', `New proposal for ${r.title}`, `${p.displayName} submitted a proposal.`, `/dashboard/facilitation/${id}`, { email: true });
    return { ...proposal, estimatedCost: money(proposal.estimatedCost) };
  }

  async myProposals(user: AuthUser) {
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } });
    if (!p) return [];
    const rows = await this.prisma.partnershipProposal.findMany({
      where: { providerId: p.id }, orderBy: { updatedAt: 'desc' },
      include: { request: { select: { id: true, title: true, status: true, country: true } }, collaboration: { select: { id: true, status: true } } },
    });
    return rows.map((x) => ({ ...x, estimatedCost: money(x.estimatedCost) }));
  }

  async setProposalStatus(user: AuthUser, pid: string, d: dto.ProposalStatusDto) {
    const prop = await this.prisma.partnershipProposal.findUnique({ where: { id: pid }, include: { request: true, provider: true } });
    if (!prop) throw new NotFoundException();
    const r = prop.request;
    if (d.status === 'WITHDRAWN') {
      if (prop.submittedById !== user.id) throw new ForbiddenException();
      if (['ACCEPTED', 'COMPLETED'].includes(prop.status)) throw new BadRequestException('Accepted proposals cannot be withdrawn');
    } else {
      if (r.ownerId !== user.id) throw new ForbiddenException('Only the requester decides on proposals');
      if (['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'COMPLETED'].includes(prop.status)) throw new BadRequestException(`Proposal is already ${prop.status}`);
    }
    if (d.status !== 'ACCEPTED') {
      const updated = await this.prisma.partnershipProposal.update({ where: { id: pid }, data: { status: d.status, ownerNote: d.ownerNote } });
      await this.activity.record('FACILITATION_REQUEST', r.id, user.id, `proposal.${d.status.toLowerCase()}`, { provider: prop.provider.displayName });
      if (d.status !== 'WITHDRAWN') await this.notify.notify(prop.submittedById, 'proposal.status', `Your proposal was ${d.status.toLowerCase().replace('_', ' ')}`, d.ownerNote, '/dashboard/provider');
      return updated;
    }
    // Accept → record the collaboration.
    const [updated, collab] = await this.prisma.$transaction([
      this.prisma.partnershipProposal.update({ where: { id: pid }, data: { status: 'ACCEPTED', ownerNote: d.ownerNote } }),
      this.prisma.collaboration.create({ data: { title: r.title, requestId: r.id, proposalId: pid, ownerId: r.ownerId, providerId: prop.providerId } }),
      this.prisma.facilitationRequest.update({ where: { id: r.id }, data: { status: 'IN_PROGRESS' } }),
    ]);
    await this.activity.record('FACILITATION_REQUEST', r.id, user.id, 'proposal.accepted', { provider: prop.provider.displayName, collaborationId: collab.id });
    await this.activity.record('COLLABORATION', collab.id, user.id, 'collaboration.started');
    await this.notify.notify(prop.submittedById, 'proposal.status', `Your proposal for ${r.title} was accepted`, d.ownerNote, `/collaborations/${collab.id}`, { email: true });
    return { ...updated, collaborationId: collab.id };
  }

  // ───── Collaborations ─────
  private async loadCollab(user: AuthUser, id: string) {
    const c = await this.prisma.collaboration.findUnique({
      where: { id },
      include: { provider: { select: providerCard }, deliverables: { orderBy: { createdAt: 'asc' } }, feedback: true, proposal: true, request: { select: { id: true, title: true } } },
    });
    if (!c) throw new NotFoundException();
    const isOwner = c.ownerId === user.id;
    const isProvider = c.provider?.userId === user.id;
    if (!isOwner && !isProvider && !can(user, 'facilitation.manage')) throw new NotFoundException();
    return { c, isOwner, isProvider };
  }

  async myCollaborations(user: AuthUser) {
    const p = await this.prisma.serviceProviderProfile.findUnique({ where: { userId: user.id } });
    return this.prisma.collaboration.findMany({
      where: { OR: [{ ownerId: user.id }, ...(p ? [{ providerId: p.id }] : [])] }, orderBy: { updatedAt: 'desc' },
      include: { provider: { select: { displayName: true, slug: true } }, deliverables: { select: { status: true } } },
    });
  }

  async getCollab(user: AuthUser, id: string) {
    const { c, isOwner, isProvider } = await this.loadCollab(user, id);
    const owner = await this.prisma.user.findUnique({ where: { id: c.ownerId }, select: { id: true, name: true } });
    return { ...c, owner, proposal: c.proposal ? { ...c.proposal, estimatedCost: money(c.proposal.estimatedCost) } : null, isOwner, isProvider, activity: await this.activity.list('COLLABORATION', id) };
  }

  async addDeliverable(user: AuthUser, id: string, d: dto.DeliverableDto) {
    const { c, isOwner, isProvider } = await this.loadCollab(user, id);
    if (!isOwner && !isProvider) throw new ForbiddenException();
    if (c.status !== 'ACTIVE') throw new BadRequestException('Collaboration is not active');
    const del = await this.prisma.collaborationDeliverable.create({ data: { collaborationId: id, title: d.title, dueDate: d.dueDate ? new Date(d.dueDate) : null } });
    await this.activity.record('COLLABORATION', id, user.id, 'deliverable.added', { title: d.title });
    return del;
  }

  async updateDeliverable(user: AuthUser, id: string, did: string, d: dto.DeliverableUpdateDto) {
    const { c, isOwner, isProvider } = await this.loadCollab(user, id);
    const del = c.deliverables.find((x) => x.id === did);
    if (!del) throw new NotFoundException();
    if (c.status !== 'ACTIVE') throw new BadRequestException('Collaboration is not active');
    if (d.status === 'ACCEPTED' && !isOwner) throw new ForbiddenException('Only the project owner accepts deliverables');
    if (d.status && d.status !== 'ACCEPTED' && !isProvider && !isOwner) throw new ForbiddenException();
    const updated = await this.prisma.collaborationDeliverable.update({ where: { id: did }, data: d });
    await this.activity.record('COLLABORATION', id, user.id, 'deliverable.updated', { title: del.title, status: d.status ?? del.status });
    return updated;
  }

  async completeCollab(user: AuthUser, id: string, d: dto.CloseDto) {
    const { c, isOwner } = await this.loadCollab(user, id);
    if (!isOwner && !can(user, 'facilitation.manage')) throw new ForbiddenException();
    if (c.status !== 'ACTIVE') throw new BadRequestException('Collaboration is not active');
    await this.prisma.$transaction([
      this.prisma.collaboration.update({ where: { id }, data: { status: 'COMPLETED', outcome: d.outcome, completedAt: new Date() } }),
      ...(c.proposalId ? [this.prisma.partnershipProposal.update({ where: { id: c.proposalId }, data: { status: 'COMPLETED' } })] : []),
      ...(c.requestId ? [this.prisma.facilitationRequest.update({ where: { id: c.requestId }, data: { status: 'COMPLETED', outcome: d.outcome, closedAt: new Date() } })] : []),
    ]);
    await this.activity.record('COLLABORATION', id, user.id, 'collaboration.completed', { outcome: d.outcome });
    if (c.requestId) await this.activity.record('FACILITATION_REQUEST', c.requestId, user.id, 'outcome.recorded', { outcome: d.outcome });
    if (c.provider) await this.notify.notify(c.provider.userId, 'partnership.status', `Collaboration completed: ${c.title}`, d.outcome, `/collaborations/${id}`);
    return { ok: true };
  }

  /** Feedback only after completion; the owner's feedback becomes a public provider review. */
  async feedback(user: AuthUser, id: string, d: dto.FeedbackDto) {
    const { c, isOwner, isProvider } = await this.loadCollab(user, id);
    if (!isOwner && !isProvider) throw new ForbiddenException();
    if (c.status !== 'COMPLETED') throw new BadRequestException('Feedback opens once the collaboration is completed');
    const fb = await this.prisma.collaborationFeedback.create({ data: { collaborationId: id, authorId: user.id, rating: d.rating, comment: d.comment } });
    if (isOwner && c.providerId) {
      await this.prisma.review.create({ data: { subjectType: 'SERVICE_PROVIDER', subjectId: c.providerId, reviewerId: user.id, collaborationId: id, rating: d.rating, body: d.comment } });
    }
    return fb;
  }
}

