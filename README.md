# GiveHope — Crowdfunding Platform

Monorepo with a Next.js front end and a NestJS API backed by PostgreSQL.

```
givehope/
├─ apps/
│  ├─ web/   Next.js 14 (App Router) · TypeScript · Tailwind CSS · GSAP · lucide-react
│  └─ api/   NestJS 10 · Prisma · PostgreSQL · JWT + refresh tokens · RBAC · Swagger
└─ docker-compose.yml   PostgreSQL 16 (+ optional pgAdmin)
```

## Quick start

Requirements: Node 18.18+ (20 recommended), npm 9+, Docker.

```bash
# 1. Database
docker compose up -d db

# 2. Install all workspaces
npm install

# 3. API
cp apps/api/.env.example apps/api/.env
npm run db:migrate          # prisma migrate dev
npm run db:seed             # demo users, campaigns, donations
npm run dev:api             # http://localhost:4000  ·  docs at /docs

# 4. Web (new terminal)
cp apps/web/.env.example apps/web/.env.local
npm run dev:web             # http://localhost:3000
```

Demo login after seeding: `jordan@givehope.dev` / `Password123!` (organizer) · `admin@givehope.dev` / `Password123!` (admin).

The web app falls back to built-in mock data when the API is unreachable, so the UI can be explored without a database.

## Pages

| Route | Description |
|---|---|
| `/` | Homepage: hero, search, featured fundraisers, categories, how it works, why us, stats, success story, testimonials, nonprofits, FAQ, newsletter |
| `/explore` | Search, category + region filters, Trending / Recent / Most funded / Close to goal tabs, grid & list views |
| `/campaigns/[slug]` | Cover, organizer + verified badge, story, gallery, video, progress, donate CTA, share modal, copy link |
| `/campaigns/[slug]/donate` | 3-step donate flow: amount + tip → details & payment → thank you |
| `/create` | 4-step wizard with live preview card |
| `/dashboard` | Overview stats + 14-day chart, my fundraisers, donations made |
| `/auth` | Sign in / sign up |

## API overview

Base URL `http://localhost:4000/api` — interactive docs at `http://localhost:4000/docs`.

| Method | Path | Auth |
|---|---|---|
| POST | `/auth/register` · `/auth/login` · `/auth/refresh` | — |
| POST | `/auth/logout` | JWT |
| GET | `/users/me` | JWT |
| GET | `/campaigns?q=&category=&region=&sort=trending\|recent\|funded\|close&page=&pageSize=` | — |
| GET | `/campaigns/stats` | — |
| GET | `/campaigns/mine` | JWT |
| GET | `/campaigns/:slug` | — |
| POST | `/campaigns` · PATCH `/campaigns/:id` | JWT (owner or ADMIN) |
| PATCH | `/campaigns/:id/verify` | ADMIN |
| GET | `/campaigns/:id/donations` | — |
| POST | `/donations` | optional JWT |
| GET | `/donations/mine` | JWT |

### Payments

`apps/api/src/donations/payments.service.ts` is a provider-agnostic stub that marks charges as succeeded. Replace `charge()` with a Stripe PaymentIntent (or similar) and confirm via webhook before going live.

## Brand tokens

Defined in `apps/web/tailwind.config.ts`:
primary `#FF1493` · hover `#E60083` · light `#FFE4F1` · secondary `#FFF0F7` · cream `#FBF8F3` · sand `#F4EEE2` · ink `#171717` · muted `#737373` · line `#EEEEEE` · success `#16A34A` · warning `#F59E0B` · error `#DC2626`.

## Next steps for production

- Real payment provider + webhooks, payouts (e.g. Stripe Connect)
- Image uploads (S3 / Cloudinary) — `coverUrl`, `gallery`, `videoUrl` fields are ready
- Email notifications and background jobs (BullMQ + Redis)
- Rate limiting, CSRF strategy for cookie auth if you move tokens to httpOnly cookies
