import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PrismaClient, RoleKey } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/main';

export const prisma = new PrismaClient();

export async function makeApp() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = mod.createNestApplication<NestExpressApplication>({ rawBody: true, logger: ['error'] });
  configureApp(app);
  await app.init();
  return app;
}

/** Empties every table except Prisma's migration history. */
export async function resetDb() {
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (rows.length) await prisma.$executeRawUnsafe(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(', ')} CASCADE`);
}

export type Client = ReturnType<typeof client>;
export const client = (app: NestExpressApplication, token?: string) => {
  const s = () => request(app.getHttpServer());
  const auth = <T extends request.Test>(t: T) => (token ? t.set('Authorization', `Bearer ${token}`) : t);
  return {
    get: (u: string) => auth(s().get(`/api/v1${u}`)),
    post: (u: string, body?: object) => auth(s().post(`/api/v1${u}`)).send(body ?? {}),
    patch: (u: string, body?: object) => auth(s().patch(`/api/v1${u}`)).send(body ?? {}),
    put: (u: string, body?: object) => auth(s().put(`/api/v1${u}`)).send(body ?? {}),
    del: (u: string) => auth(s().delete(`/api/v1${u}`)),
    raw: s,
  };
};

let n = 0;
/** Registers a user through the API, then grants staff roles directly (admins can only be created by admins). */
export async function makeUser(app: NestExpressApplication, name: string, opts: { accountTypes?: RoleKey[]; staff?: RoleKey[] } = {}) {
  const email = `${name.toLowerCase().replace(/\W+/g, '')}${++n}@test.givora.dev`;
  const res = await client(app).post('/auth/register', { name, email, password: 'Correct-Horse-9', accountTypes: opts.accountTypes });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  const id = res.body.user.id as string;
  if (opts.staff?.length) await prisma.userRole.createMany({ data: opts.staff.map((role) => ({ userId: id, role })) });
  return { id, email, token: res.body.accessToken as string, api: client(app, res.body.accessToken) };
}
