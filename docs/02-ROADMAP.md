# Phase 2 — Architecture decisions & implementation roadmap

## Decisions

* **Extend, don't replace.** Same monorepo, same frameworks, same conventions (Nest module per domain, DTOs with class-validator, `{ items, total, page, pageSize }` list responses, Tailwind utility classes + the `btn-*`/`field`/`label` component classes, GSAP motion).
* **No new UI frameworks.** shadcn/ui, Framer Motion, React Hook Form and Zod were listed as *suggested* stack; the app already has a working Tailwind component layer and GSAP motion, so adding a second motion library and a form library would be duplication. New shared components live in `apps/web/src/components/ui`.
* **New backend dependencies, each justified:** `helmet` (security headers), `@nestjs/throttler` (rate limiting). Test-only: `jest`, `ts-jest`, `supertest`, `@nestjs/testing`. Redis/BullMQ were **not** added: the only background job today (deadline reminders) runs as an in-process interval and can move to BullMQ when a second worker is needed.
* **Money.** Donations, payments, refunds, withdrawals and the ledger keep the existing exact **integer minor units** (cents) — aligned with payment-provider APIs. Project budgets, funding sources, expenses, proposals and opportunity amounts use PostgreSQL `DECIMAL(14,2)` via Prisma `Decimal`. No floating-point arithmetic on money anywhere on the server.
* **Permissions in code, roles in the database.** `UserRole` rows give a user any number of roles; the role → permission map is versioned in `apps/api/src/common/rbac.ts` so permission changes are code-reviewed. The legacy `User.role = ADMIN` column is kept and treated as `SUPER_ADMIN`.
* **Polymorphic platform tables** (`Verification`, `Report`, `Comment`, `Follow`, `ActivityEvent`, `AuditLog`) instead of one table per subject type, so every module shares the same trust & moderation tooling. Where the brief listed per-module tables (e.g. `CampaignReport`, `OrganizationVerification`, `CampaignImage`), the mapping is documented in `docs/ARCHITECTURE.md`.
* **Payments.** `PaymentProvider` interface with `sandbox` (development only, refuses to load when `NODE_ENV=production`, every screen says "Test mode — no money moves") and `stripe` (Checkout Sessions + signed webhooks via Stripe's REST API, no SDK). A donation becomes `SUCCEEDED` **only** after a signature-verified webhook; webhook events are de-duplicated; checkout creation is idempotent.
* **Investment** is discovery-only (opportunity type `INVESTMENT` is informational; no subscription, equity or profit-sharing transaction exists in the data model).
* **API versioning.** URI versioning with `VERSION_NEUTRAL` + `v1`, so existing `/api/campaigns` clients keep working and `/api/v1/campaigns` is available.

## Roadmap (as executed)

| Phase | Scope | Status |
|---|---|---|
| 1 | Inspection, gap analysis | Done — `01-GAP-ANALYSIS.md` |
| 2 | Architecture, permissions, data model | Done — this file, `ARCHITECTURE.md`, `ROLES-AND-PERMISSIONS.md` |
| 3 | Design system | Done (not compared against Figma — file not accessible) |
| 4 | Public site, navigation, global search | Done; pages are client-rendered (no SSR yet) |
| 5 | Fundraising (moderation, updates, comments, payments, refunds, withdrawals) | Done with the sandbox provider; Stripe implemented but not tested against Stripe |
| 6 | Innovation Hub | Done; documents are links, no uploads |
| 7 | Projects | Done |
| 8 | Opportunities | Done; listings are entered by authorised people, none imported |
| 9 | Facilitation marketplace | Done |
| 10 | Organizations & partnerships | Done |
| 11 | Dashboards | Done |
| 12 | Administration | Done; plan billing is records only |
| 13 | Notifications & messaging | Done in-app; email is the log adapter only |
| 14 | Security & financial integrity tests | Done; tokens still in localStorage, no password change/reset |
| 15 | Testing & deployment docs | Done — `TESTING.md`, `DEPLOYMENT.md`, browser scripts in `scripts/browser` |

See `PHASE-REPORTS.md` for files, APIs, tests and known issues per phase.
