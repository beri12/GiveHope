# Architecture

## Overview

```
Browser ── Next.js 14 (apps/web, client-rendered App Router pages)
              │  fetch with a Bearer access token; access + refresh tokens are kept in localStorage
              ▼
         NestJS 10 API (apps/api) — /api and /api/v1
              │  Prisma 5
              ▼
         PostgreSQL 16
              ▲
Payment provider (sandbox | Stripe) ── signed webhooks ──► /api/payments/webhooks/:provider
```

* **One API, one database.** Each domain is a Nest module under `apps/api/src/<domain>`. Shared platform services (audit log, notifications, email, settings, activity feed) live in `src/platform`; cross-cutting helpers (RBAC, decimal money, pagination, access checks, subject naming) in `src/common`.
* **Web app** pages are client components that call the API through `lib/api.ts`. Shared hooks: `useApi(path)` (data + loading + error + reload) and `useRequireAuth()` (redirects to sign-in; exposes `can(permission)` and `hasRole`). There is no server-side rendering of data yet (see known limitations).
* **Security middleware:** `helmet`, CORS restricted to `WEB_ORIGIN`, global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted` — unknown fields are rejected, which blocks mass assignment of `status`, `ownerId` etc.), global rate limit (`THROTTLE_LIMIT`/min) plus a stricter limit on auth routes, a Prisma exception filter that maps unique/foreign-key errors to 409/400 without leaking SQL.

## Modules

| API module | Responsibility | Main web routes |
|---|---|---|
| `auth` | Register, login, refresh (rotating; reuse revokes the session), logout. Refresh tokens are stored as SHA-256 digests | `/auth` |
| `users` | `GET /users/me` (roles, permissions, orgs, provider profile, stats), profile, account types, public profiles | `/dashboard/settings`, `/users/[id]` |
| `campaigns` | Fundraisers: draft → submit → moderation → active → closed; updates; sharing; related | `/fundraisers`, `/create`, `/dashboard/fundraising` |
| `donations` | Donation checkout, receipts, supporters (privacy-filtered), finance summary, withdrawals | `/fundraisers/[slug]/donate`, `/receipts/[id]` |
| `payments` | Provider abstraction, webhooks, sandbox completion, refunds | `/checkout/sandbox/[id]` |
| `innovations` | Ideas with visibility, team, documents (public/private), updates, mentor feedback, support requests, convert to project | `/innovations`, `/dashboard/innovations` |
| `projects` | Budget items, milestones, documents, updates, funding sources (verified by moderators), expenses (reviewed), interests, stage | `/projects`, `/dashboard/projects` |
| `opportunities` | Opportunities (verified-org or moderator publishing, source URL for third-party listings), save, applications + notes, deadline reminders job | `/opportunities`, `/dashboard/opportunities` |
| `facilitation` | Provider profiles + listings, facilitation requests, matches, introductions, proposals, collaborations, deliverables, feedback | `/partners`, `/dashboard/partnerships`, `/collaborations/[id]` |
| `organizations` | Organizations and members (`OWNER`, `ADMIN`, `EDITOR`, `FINANCE`, `VIEWER`) | `/organizations`, `/dashboard/organizations` |
| `partnerships` | Org-to-org partnership requests and status flow with history | `/dashboard/partnerships` |
| `verification` | Verification requests for any subject type; decided by staff with the matching permission | `/dashboard/verification`, admin “Verification” |
| `social` | Comments, follows, reports | components on detail pages; admin “Reports” |
| `messaging` | Conversations, messages, link attachments, blocks, new-conversation limit | `/messages` |
| `notifications` | In-app notifications + count + mark read | `/notifications` |
| `search` | Cross-module search | `/search` |
| `admin` | Analytics, users and roles, settings (fees, homepage, plans), audit, payments, featured content, broadcast | `/admin` |
| `support` | Contact form → support staff notifications (+ optional inbox email) | `/contact` |
| `newsletter` | Newsletter sign-up | footer |

## Data model

About 60 Prisma models (`apps/api/prisma/schema.prisma`). Two migrations:

* `00000000000000_init` — the original GiveHope schema (baseline; existing databases mark it applied with `prisma migrate resolve`).
* `20261208000000_givora` — everything added for Givora. It only adds tables, columns, enum values and indexes; existing rows are kept, and legacy `User.role = ADMIN` is honoured as `SUPER_ADMIN`.

Groups:

| Group | Models |
|---|---|
| Identity | `User`, `UserProfile`, `UserRole`, `UserSession` |
| Organizations | `Organization`, `OrganizationMember`, `Partnership` |
| Fundraising | `Campaign`, `CampaignUpdate`, `Donation`, `Payment`, `WebhookEvent`, `Refund`, `Withdrawal`, `Transaction` (ledger) |
| Innovation | `Innovation`, `InnovationDocument`, `InnovationTeamMember`, `InnovationUpdate`, `InnovationSupportRequest`, `InnovationFeedback` |
| Projects | `Project`, `ProjectBudgetItem`, `ProjectMilestone`, `ProjectDocument`, `ProjectUpdate`, `ProjectFundingSource`, `ProjectExpenseRecord`, `ProjectInterest` |
| Opportunities | `Opportunity`, `SavedOpportunity`, `OpportunityApplication`, `ApplicationNote` |
| Facilitation | `ServiceProviderProfile`, `ServiceListing`, `FacilitationRequest`, `PartnerMatch`, `IntroductionRecord`, `PartnershipProposal`, `Collaboration`, `CollaborationDeliverable`, `CollaborationFeedback` |
| Messaging | `Conversation`, `ConversationParticipant`, `Message`, `MessageAttachment`, `UserBlock`, `Notification` |
| Trust & platform | `Verification`, `Comment`, `Follow`, `Review`, `Report`, `ActivityEvent`, `AuditLog`, `PlatformSetting`, `SubscriptionPlan`, `Subscription`, `Invoice`, `NewsletterSubscriber` |

**Polymorphic tables.** `Verification`, `Report`, `Comment`, `Follow`, `ActivityEvent` and `AuditLog` use `(subjectType, subjectId)` instead of a table per module. Where the brief named per-module tables they map as follows: `CampaignReport` / `InnovationReport` → `Report`; `OrganizationVerification` / `ProviderVerification` → `Verification`; `CampaignComment` → `Comment`; `CampaignImage` → `Campaign.imageUrl` + `gallery` URLs; `DonationReceipt` → derived from `Payment` + `Donation` (`GET /receipts/:paymentId`). `src/common/subjects.ts` resolves a subject's display name and link for dashboards and queues.

**Demo data.** Seeded rows carry `isDemo = true` and render a “Demo” badge. No seeded row is marked verified unless it is clearly a fictional demo organization, and the badge stays visible.

## Money

* Donations, tips, fees, refunds, withdrawals and ledger rows: **integer minor units** (`Int` cents).
* Budgets, funding sources, expenses, proposals and opportunity amounts: PostgreSQL `DECIMAL(14,2)` (Prisma `Decimal`), serialised to the web as strings; `src/common/decimal.ts` does arithmetic on `Decimal` only.
* The web never computes money with floats: it parses user input to cents/decimal strings (`toCents`, `toDecimalString`) and formats with `Intl.NumberFormat`.
* Campaign totals (`raisedCents`, `donorCount`) are updated only inside the webhook transaction and refunds.

## Security model

* **Authentication:** short-lived JWT access tokens + rotating refresh tokens bound to a `UserSession`. Reusing an old refresh token revokes the session. Suspended users are rejected on every request (status is checked, not just the token).
* **Authorization:** see `ROLES-AND-PERMISSIONS.md`. Ownership checks live in each service (`src/common/access.ts` helpers for org membership).
* **Privacy:** donor emails are never returned publicly; anonymous donors are shown as “Anonymous”. Innovation confidential notes and private documents are returned only to the owner/team and moderators. Withdrawal destinations are masked.
* **Audit:** moderation, verification, role changes, settings, refunds, withdrawals and support messages write `AuditLog` rows (admin “Audit” tab).
* **Secrets:** read from environment variables only; none are committed.
