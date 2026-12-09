# Phase 1 — Existing application inspection & feature gap analysis

Inspected on 2026-12-08 at commit `aa7953c` ("first commit").

## 1. What existed

| Area | Finding |
|---|---|
| Repo layout | npm workspaces monorepo: `apps/web` (Next.js 14 App Router) and `apps/api` (NestJS 10). `docker-compose.yml` runs PostgreSQL 16. |
| Frontend | Next.js 14, React 18, TypeScript (strict), Tailwind 3, GSAP (+ `@gsap/react`) for motion, `lucide-react` icons, `clsx`. No form or UI library. Brand tokens already match the Givora palette (`#FF1493` etc.) in `tailwind.config.ts`. Nunito font. |
| Backend | NestJS 10, Prisma 5, PostgreSQL, `class-validator` DTOs with a global whitelist `ValidationPipe`, Passport JWT, access + refresh tokens (bcrypt-hashed refresh token stored on the user row), Swagger at `/docs`, global prefix `/api`. |
| Data model | `User` (role `USER`/`ADMIN`), `Campaign` (enum categories, integer-cent money, `verified` boolean, status DRAFT/ACTIVE/COMPLETED/SUSPENDED), `Donation`, `NewsletterSubscriber`. **No migrations were committed** — the README told developers to run `prisma migrate dev --name init` locally. |
| APIs | auth (register/login/refresh/logout), `users/me`, campaigns (list/search/sort/paginate, stats, mine, by slug, create, update, admin verify, share counter), donations (create, mine, per-campaign list, 14-day series), newsletter. |
| Pages | `/` homepage, `/explore`, `/campaigns/[slug]`, `/campaigns/[slug]/donate` (3-step), `/create` (4-step wizard), `/dashboard`, `/auth`. |
| Working features preserved | Campaign discovery + filters + sorting, campaign page, share modal + share tracking, multi-step create wizard with session draft, donation flow UI, organizer dashboard with chart, auth + token refresh, newsletter, offline mock fallback for campaign browsing, GSAP reveal/count-up/progress animations with reduced-motion support. |
| Tests | None. |
| Figma | `https://www.figma.com/design/AlDAEOVZwDU2LfliWaMRtg/...` — **not accessible from this environment** (network policy refuses figma.com; the file also needs an authenticated token). The existing "illustration" hero was already built to that reference by the previous developer, and its layout language (cream hero, arched photo, floating featured card, pill search) is preserved. An export (PNG/PDF of the frames, or a Figma access token + allowlisted host) is needed to check the remaining frames. **Update:** the frames were later supplied as screenshots (homepage, about, contact, careers, impact, testimonials, team, guide, FAQs, brand kit, membership, help center, campaigns, fundraiser, blog); the redesign in `PHASE-REPORTS.md` → Phase 16 follows them with #FF1493 in place of the reference purple. |

## 2. Problems found in the existing code (must fix, not just extend)

1. **Fake payment success.** `PaymentsService.charge()` approved every charge, and the web client returned `{ id: 'offline' }` (a "successful" donation) when the API was unreachable. Both violate "do not fake payment success".
2. **Unmoderated publishing.** `POST /campaigns` published immediately as `ACTIVE`; there was no review/approval step (Journey A requires one).
3. **Verification is a bare boolean** flipped by any admin, with no evidence, reviewer, decision note or history.
4. **Fabricated marketing content.** Homepage showed hard-coded "$48M+ raised / 1.2M donors / 140 countries", named testimonials and a success story presented as real; the FAQ promised a "giving guarantee" and "identity-checked organizers" that do not exist. The auth page carried a named quote.
5. **Single-session refresh tokens** (one hash per user — signing in on a second device logs out the first); the JWT strategy trusted role claims until expiry (a demoted admin kept rights for 15 minutes).
6. **No rate limiting, no security headers, no audit log.**
7. Two roles only (USER/ADMIN); no organizations, no multi-role users.
8. Card number inputs rendered in the donate form (even though not sent) — encourages raw card entry outside a provider's hosted fields.

## 3. Gap analysis against the Givora brief

| Brief section | Existing | Gap |
|---|---|---|
| Brand (Givora, tagline, palette) | Palette present, brand "GiveHope" | Rename, new logo mark, neutral-first usage, design system components |
| 1 Crowdfunding | Partial (create, browse, donate UI) | Review/approval, verification workflow, updates, comments, beneficiary, currency, drafts on server, receipts, closing, reports, real provider abstraction + webhooks + idempotency, refunds, withdrawals, ledger, platform fees |
| 2 Innovation Hub | — | Everything: models, 11-step submission with drafts, stages, visibility/IP protection, team, updates, feedback, support offers with statuses, follow/support |
| 3 Projects | — | Everything: projects, stage vs funding status, budget lines, funding sources, expense records (reported ≠ verified), milestones, documents, updates/impact reports, participation requests |
| 4 Opportunities | — | Publishing (authorized orgs/admins), source/last-checked/verification fields, filters, saved, reminders, application tracker with notes |
| 5 Facilitation | — | Provider profiles, listings, facilitation requests, facilitator matching, introductions, proposals, collaborations, deliverables, feedback, activity history |
| 6 Organizations & partnerships | — | Org accounts, member roles, verification, partnership workflow |
| 12 RBAC | USER/ADMIN | 7 user roles + 9 admin roles, multi-role, permission guard, org-level roles |
| 13 Dashboards | One organizer dashboard | Role-aware dashboards, admin console, facilitator console |
| 14–15 Finance & revenue | Stub | Provider abstraction, webhooks, refunds, withdrawals, fees, plans/subscriptions/invoices records |
| 16 Search | Campaign-only | Global search across all content types |
| 17 Notifications/messaging | — | In-app notifications, email adapter, conversations, read state, blocking, reporting |
| 18 Trust | Boolean | Generic verification workflow, reports, moderation queues, audit log |
| 22 Security | JWT, validation | Throttling, helmet, server-side permission checks everywhere, session table, audit |
| 25 Seed | 10 campaigns presented as real | Demo-labelled seed for every module; no fabricated verification |
| 27 Tests | None | Unit + API integration + browser E2E |
