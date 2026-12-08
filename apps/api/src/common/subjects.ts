import { SubjectType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Adds a display name and public link for each row's subject. Never adds private fields. */
export async function withSubjects<T extends { subjectType: SubjectType; subjectId: string }>(prisma: PrismaService, rows: T[]) {
  const ids = (t: SubjectType) => rows.filter((r) => r.subjectType === t).map((r) => r.subjectId);
  const [users, orgs, camps, projs, inns, provs, opps] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids('USER') } }, select: { id: true, name: true } }),
    prisma.organization.findMany({ where: { id: { in: ids('ORGANIZATION') } }, select: { id: true, name: true, slug: true } }),
    prisma.campaign.findMany({ where: { id: { in: ids('CAMPAIGN') } }, select: { id: true, title: true, slug: true } }),
    prisma.project.findMany({ where: { id: { in: ids('PROJECT') } }, select: { id: true, title: true, slug: true } }),
    prisma.innovation.findMany({ where: { id: { in: ids('INNOVATION') } }, select: { id: true, title: true, slug: true } }),
    prisma.serviceProviderProfile.findMany({ where: { id: { in: ids('SERVICE_PROVIDER') } }, select: { id: true, displayName: true, slug: true } }),
    prisma.opportunity.findMany({ where: { id: { in: ids('OPPORTUNITY') } }, select: { id: true, title: true, slug: true } }),
  ]);
  const map = new Map<string, { name: string; href: string }>();
  users.forEach((x) => map.set(`USER:${x.id}`, { name: x.name, href: `/users/${x.id}` }));
  orgs.forEach((x) => map.set(`ORGANIZATION:${x.id}`, { name: x.name, href: `/organizations/${x.slug}` }));
  camps.forEach((x) => map.set(`CAMPAIGN:${x.id}`, { name: x.title, href: `/campaigns/${x.slug}` }));
  projs.forEach((x) => map.set(`PROJECT:${x.id}`, { name: x.title, href: `/projects/${x.slug}` }));
  inns.forEach((x) => map.set(`INNOVATION:${x.id}`, { name: x.title, href: `/innovations/${x.slug}` }));
  provs.forEach((x) => map.set(`SERVICE_PROVIDER:${x.id}`, { name: x.displayName, href: `/providers/${x.slug}` }));
  opps.forEach((x) => map.set(`OPPORTUNITY:${x.id}`, { name: x.title, href: `/opportunities/${x.slug}` }));
  return rows.map((r) => ({ ...r, subject: map.get(`${r.subjectType}:${r.subjectId}`) ?? null }));
}
