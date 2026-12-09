# Givora — From Ideas to Impact

Givora is an ecosystem for turning ideas into impact. It connects six modules on one account:

| Module | What it does |
|---|---|
| **Crowdfunding** | Fundraisers with moderation, updates, donations through a payment provider, receipts, refunds, a ledger and reviewed withdrawals |
| **Innovation Hub** | Ideas with visibility controls, team, documents, mentor feedback and support offers; convert an idea into a project |
| **Projects & Development** | Budgets, milestones, funding sources, expenses, updates, documents and partner interest; funding status is computed, never typed in |
| **Opportunities** | Grants, competitions, accelerators and programmes from verified organizations or moderators (with source links); save, track applications, deadline reminders |
| **Facilitation & Services** | Service-provider profiles and listings, partner requests, facilitator matching and introductions, proposals, collaborations with deliverables and feedback |
| **Organizations & Partnerships** | Organization profiles with team roles and verification; partnership requests with a two-sided status flow |

Around them: role-based access control, an admin console, verification, moderation, reports, global search, notifications, messaging, an audit log and a fee/plan model.

> This repository began as the **GiveHope** crowdfunding app. It was extended in place — the original data, migrations and fundraising flow were kept, not rebuilt. See `docs/01-GAP-ANALYSIS.md`.

## Repository

```
apps/
  api/   NestJS 10 · Prisma 5 · PostgreSQL · JWT access + rotating refresh tokens · Swagger at /docs
  web/   Next.js 14 (App Router) · TypeScript · Tailwind CSS · lucide-react · GSAP
docs/    Gap analysis, roadmap, architecture, roles, journeys, admin guide, API, payments, deployment, testing, phase reports
docker-compose.yml   PostgreSQL 16 (+ optional pgAdmin with `--profile tools`)
```

## Quick start

Requirements: Node 20, npm 9+, Docker (or any PostgreSQL 14+).

```bash
docker compose up -d db
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
npm run db:migrate      # prisma migrate dev
npm run db:seed         # fictional demo data (refuses to run in production)
npm run dev             # API http://localhost:4000/api (Swagger /docs) + web http://localhost:3000; Ctrl-C stops both
```

`npm run dev:api` and `npm run dev:web` start them separately.

**Upgrading a database created by the original GiveHope app?** Its tables match the baseline migration. Mark it as applied once, then deploy:

```bash
cd apps/api
npx prisma migrate resolve --applied 00000000000000_init
npx prisma migrate deploy
```

### Demo accounts

Every seeded account uses the password `Password123!`. All seeded people, organizations, campaigns, donations and opportunities are **fictional** and flagged `isDemo` (the UI shows a “Demo” badge).

| Account | Roles |
|---|---|
| `admin@givora.dev` | Super admin |
| `moderator@givora.dev` | Campaign, innovation and project moderator |
| `finance@givora.dev` | Finance manager |
| `facilitator@givora.dev` | Facilitator |
| `verifier@givora.dev` | Organization verifier |
| `support@givora.dev` | Support agent |
| `jordan@givora.dev` | Individual fundraiser organizer |
| `amina@givora.dev`, `tomas@givora.dev` | Founders |
| `ngo@givora.dev`, `school@givora.dev` | NGO / school leads |
| `business@givora.dev` | Business + investor (information only) |
| `devshop@givora.dev`, `supply@givora.dev`, `grants@givora.dev`, `mentor@givora.dev`, `me@givora.dev` | Service providers / mentors |

Payments use the **sandbox provider** locally: checkout shows a test page, and “Simulate successful payment” sends a signed webhook through the same code path a real provider uses. No money moves.

## Design

The interface follows the supplied reference frames (warm sand sections, white cards, round icon badges, colour bands, dark footer) with the brand pink `#FF1493`. The homepage has three hero options: set `NEXT_PUBLIC_HERO_VARIANT` to `centered`, `split` or `search`, or preview with `/?hero=split`.

## Tests

```bash
cd apps/api
npm test            # unit: money, webhook signatures, RBAC
npm run test:e2e    # end-to-end against a separate database (givehope_test) — journeys A–F and platform services
cd ../web && npx tsc --noEmit && npx next build
```

**Everything at once:** `npm run check:local` migrates, type-checks, runs unit and e2e tests, re-seeds the demo data, builds both apps, starts them, and runs the browser smoke test and user journey against the running pair (`--skip-e2e` skips the e2e suite). Stop any server on ports 3000/4000 first.

See `docs/TESTING.md` for the test database setup and the browser smoke test.

## Documentation

| Doc | Contents |
|---|---|
| `docs/01-GAP-ANALYSIS.md` | What existed, what was missing, the Figma situation |
| `docs/02-ROADMAP.md` | Decisions and phase status |
| `docs/PHASE-REPORTS.md` | Per phase: work, files, APIs, DB changes, tests, known issues |
| `docs/ARCHITECTURE.md` | System design, modules, data model, money, security |
| `docs/ROLES-AND-PERMISSIONS.md` | Account types, staff roles, permission matrix |
| `docs/USER-JOURNEYS.md` | Journeys A–F step by step, with where each is tested |
| `docs/ADMIN-GUIDE.md` | Running the admin console |
| `docs/API.md` | Endpoint reference by module |
| `docs/PAYMENTS.md` | Payment flow, webhooks, refunds, withdrawals, ledger, fees |
| `docs/DEPLOYMENT.md` | Environment variables, production checklist |
| `docs/TESTING.md` | Test suites and how to run them |

## Known limitations (read before going live)

* **Stripe** is implemented against Stripe’s documented REST API and its webhook signature check is unit-tested, but it has **not** been exercised against a live or test Stripe account from this codebase.
* **Email** only has a log transport (`EMAIL_TRANSPORT=log`); no messages are delivered until an email provider is integrated.
* **File uploads** are not available; documents, images and evidence are links (https URLs).
* **Background jobs** (deadline reminders) run in-process on an hourly timer; run a single API instance with `JOBS_ENABLED=true`, or move to a queue.
* **Pages are client-rendered.** Public pages work but are not server-rendered for SEO yet.
* **Subscription plans** are records only; there is no online billing.
* **Legal and regulatory compliance** (charity/fundraising law, payments, data protection, tax receipts) has **not** been reviewed. Nothing in the product claims compliance.
* **Refresh-token storage changed** to SHA-256 digests: sessions created before this change are invalid and users must sign in again once.
* **Photos** are AI-generated samples for now (`*.sample.jpg`, each labelled “AI sample image” on the site). Replace them by adding real files named after each slot, as described in `apps/web/public/images/README.md`; a real file always wins over a sample. Team members, job openings and testimonials are edited in `apps/web/src/lib/site-content.ts` and start empty.
