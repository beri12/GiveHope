# API reference

Base URL: `http://localhost:4000/api` (also served under `/api/v1`). Interactive Swagger UI: `http://localhost:4000/docs`.

* **Auth:** `Authorization: Bearer <accessToken>`. 🔓 = public, 🔑 = signed in, 🛡 = staff permission (named).
* **Lists** return `{ items, total, page, pageSize }`; `?page=&pageSize=` (max 60, default 12).
* **Money:** `…Cents` fields are integers; decimal amounts (budgets, funding, opportunity ranges) are strings like `"12500.00"`.
* **Errors:** `{ statusCode, message, error }`. Unknown body fields → 400. Unique conflicts → 409.
* **Rate limits:** `THROTTLE_LIMIT` requests/min per client; auth routes `AUTH_THROTTLE_LIMIT`/min; contact form 5/hour.

## Auth and users
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | 🔓 | `{ name, email, password, accountTypes? }` — staff roles refused |
| POST | `/auth/login` | 🔓 | Same error for unknown email and wrong password |
| POST | `/auth/refresh` | 🔓 | Rotates; reusing an old token revokes the session |
| POST | `/auth/logout` | 🔑 | |
| GET | `/users/me` | 🔑 | Roles, permissions, organizations, provider profile, stats |
| PATCH | `/users/me` | 🔑 | Profile |
| PUT | `/users/me/account-types` | 🔑 | Self-assignable roles only |
| GET | `/users/:id` | 🔓 | Public profile |

## Fundraising
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/campaigns` | 🔓 | Active only; filters `q, category, country, sort` |
| GET | `/campaigns/stats` | 🔓 | |
| GET | `/campaigns/mine` | 🔑 | |
| GET | `/campaigns/moderation/queue` | 🛡 campaign.moderate | |
| GET | `/campaigns/:slug`, `/campaigns/:slug/related` | 🔓 | Drafts visible to owner/staff only |
| POST / PATCH / DELETE | `/campaigns`, `/campaigns/:id` | 🔑 owner | Status is not writable; campaigns with donations cannot be deleted (close them) |
| POST | `/campaigns/:id/submit` | 🔑 owner | |
| POST | `/campaigns/:id/moderate` | 🛡 campaign.moderate | `{ decision: APPROVE\|REJECT\|SUSPEND\|REINSTATE, note }` |
| POST | `/campaigns/:id/close` | 🔑 owner | |
| PATCH | `/campaigns/:id/verify` | 🛡 campaign.moderate | |
| POST | `/campaigns/:id/share` | 🔓 | Share counter |
| GET / POST | `/campaigns/:id/updates` | 🔓 / 🔑 owner | |
| POST | `/donations` | 🔓 (optional auth) | Creates pending donation + checkout URL; `idempotencyKey` |
| GET | `/donations/mine` | 🔑 | |
| GET | `/receipts/:paymentId` | 🔓 | Donor email masked |
| GET | `/campaigns/:id/donations`, `/campaigns/:id/daily` | 🔓 | Privacy-filtered |
| GET | `/campaigns/:id/supporters`, `/campaigns/:id/finance` | 🔑 owner / org finance | |
| POST | `/campaigns/:id/withdrawals` | 🔑 owner / org finance | |
| GET | `/withdrawals` · PATCH `/withdrawals/:id` | 🛡 finance.manage | `APPROVE`, `REJECT`, `MARK_PAID` |

## Payments
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/payments/providers` | 🔓 | Enabled providers |
| GET | `/payments/:id` | 🔓 | Status for the return page |
| POST | `/payments/webhooks/:provider` | provider signature | Raw body verified |
| POST | `/payments/sandbox/:id/complete` | 🔓, sandbox only | `{ outcome: succeed\|fail }`; disabled in production |
| POST | `/donations/:id/refund` | 🛡 finance.manage | `{ amountCents?, reason }` |

## Innovation Hub
| Method | Path | Access |
|---|---|---|
| GET | `/innovations`, `/innovations/:slug` | 🔓 (private fields to owner/team/moderators) |
| GET | `/innovations/mine`, `/innovations/support/mine` | 🔑 |
| PATCH | `/innovations/support/:reqId` | 🔑 recipient |
| GET | `/innovations/moderation/queue` · POST `/innovations/:id/moderate` | 🛡 innovation.moderate |
| POST / PATCH / DELETE | `/innovations`, `/innovations/:id` | 🔑 owner |
| POST | `/innovations/:id/submit`, `/:id/project` (convert) | 🔑 owner |
| POST / DELETE | `/innovations/:id/team[/:memberId]`, `/:id/documents[/:docId]` | 🔑 owner |
| POST | `/innovations/:id/updates` | 🔑 owner/team |
| GET / POST | `/innovations/:id/feedback` | 🔑 (mentor feedback) |
| GET / POST | `/innovations/:id/support` | 🔑 |

## Projects
| Method | Path | Access |
|---|---|---|
| GET | `/projects`, `/projects/:slug`, `/projects/:id/activity` | 🔓 |
| GET | `/projects/mine`, `/projects/interests/mine` | 🔑 |
| PATCH | `/projects/interests/:iid` | 🔑 project owner |
| GET | `/projects/moderation/queue` · POST `/projects/:id/moderate` | 🛡 project.moderate |
| PATCH | `/projects/funding/:fid/verify`, `/projects/expenses/:eid/review` | 🛡 project.moderate |
| POST / PATCH / DELETE | `/projects`, `/projects/:id`, `/:id/stage`, `/:id/submit` | 🔑 owner / org editor |
| POST / PATCH / DELETE | `/projects/:id/budget`, `/milestones`, `/documents`, `/updates`, `/funding`, `/expenses` | 🔑 owner / org editor |
| POST / GET | `/projects/:id/interest`, `/projects/:id/interests` | 🔑 / 🔑 owner |

## Opportunities
| Method | Path | Access |
|---|---|---|
| GET | `/opportunities`, `/opportunities/:slug` | 🔓 — filters `q, type, country, sector, status=open\|closed, deadlineBefore, sort` |
| GET | `/opportunities/saved`, `/opportunities/mine` | 🔑 |
| GET | `/opportunities/moderation/queue` · POST `/:id/moderate` | 🛡 opportunity.moderate |
| POST / PATCH / DELETE | `/opportunities`, `/:id`, `/:id/submit` | 🔑 verified-org editor or moderator |
| POST | `/opportunities/:id/save` | 🔑 toggle |
| GET / POST / PATCH / DELETE | `/applications`, `/applications/:id`, `/applications/:id/notes` | 🔑 own tracking |

## Facilitation and services
| Method | Path | Access |
|---|---|---|
| GET | `/providers`, `/providers/:slug` | 🔓 |
| GET / POST / PATCH | `/providers/me`, `/providers` | 🔑 |
| POST / PATCH / DELETE | `/providers/me/listings[/:id]` | 🔑 provider (PATCH is partial) |
| GET | `/facilitation` (open requests), `/facilitation/mine`, `/facilitation/:id`, `/:id/activity` | 🔑 |
| GET | `/facilitation/admin/queue` | 🛡 facilitation.manage |
| POST / PATCH | `/facilitation`, `/:id`, `/:id/publish`, `/:id/close`, `/:id/cancel` | 🔑 requester |
| POST | `/facilitation/:id/assign`, `/:id/matches`, `/:id/introductions` | 🛡 facilitation.manage |
| POST | `/facilitation/:id/proposals` | 🔑 provider |
| GET / PATCH | `/proposals/mine`, `/proposals/:id` | 🔑 (accept starts a collaboration) |
| GET | `/collaborations/mine`, `/collaborations/:id` | 🔑 participant |
| POST / PATCH | `/collaborations/:id/deliverables[/:did]` | 🔑 participant; only while ACTIVE |
| POST | `/collaborations/:id/complete`, `/:id/feedback` | 🔑 participant; one feedback each |

## Organizations and partnerships
| Method | Path | Access |
|---|---|---|
| GET | `/organizations`, `/organizations/:slug` | 🔓 |
| POST | `/organizations` | 🔑 (creator becomes OWNER, status unverified) |
| PATCH | `/organizations/:id` | 🔑 OWNER/ADMIN |
| POST / PATCH / DELETE | `/organizations/:id/members[/:memberId]` | 🔑 OWNER/ADMIN |
| POST | `/partnerships` | 🔑 org admin of the proposing org |
| GET | `/partnerships/mine`, `/partnerships/:id/history` | 🔑 |
| PATCH | `/partnerships/:id` | 🔑 — next status per flow; only the recipient can activate |

## Trust, social and messaging
| Method | Path | Access |
|---|---|---|
| POST | `/verifications` | 🔑 subject owner — `{ subjectType, subjectId, evidence, notes }` |
| GET | `/verifications/mine` | 🔑 |
| GET | `/verifications/status/:type/:id` | 🔓 status only |
| GET | `/verifications/queue` · PATCH `/verifications/:id` | 🛡 matching *.verify; not your own |
| GET / POST / DELETE | `/comments` | 🔓 / 🔑 / 🔑 author or moderator |
| GET / POST | `/follows/status`, `/follows`, `/follows/mine` | 🔑 |
| POST | `/reports` | 🔑 |
| GET / PATCH | `/reports`, `/reports/:id` | 🛡 reports.manage |
| GET / POST | `/conversations`, `/conversations/:id`, `/conversations/:id/messages` | 🔑 participant; new conversations limited per day |
| DELETE | `/messages/:id` | 🔑 sender |
| GET / POST / DELETE | `/blocks[/:userId]` | 🔑 |
| GET / POST | `/notifications`, `/notifications/count`, `/notifications/read` | 🔑 |
| GET | `/search?q=` | 🔓 |
| GET | `/stories?type=all\|campaigns\|projects\|innovations&page=` | 🔓 | Newest updates from public fundraisers, published projects and visible innovations, each linking back to its page |
| POST | `/support/contact` | 🔓 — topics: general, account, donation, fundraiser, verification, partnership, safety, story, press, support, membership, careers; email required when signed out; 5/hour |
| POST | `/newsletter` | 🔓 |
| GET | `/health` | 🔓 |

## Administration
| Method | Path | Permission |
|---|---|---|
| GET | `/admin/analytics` | admin.access |
| GET | `/admin/users`, `/admin/roles` | users.read |
| PUT | `/admin/users/:id/roles` | roles.manage (SUPER_ADMIN only by super admins) |
| PATCH | `/admin/users/:id/status` | users.manage |
| GET / PUT | `/admin/settings`, `/admin/settings/:key` | admin.access / settings.manage (`fees`, `homepage`) |
| GET | `/admin/audit` | audit.read |
| GET | `/admin/payments` | finance.manage |
| GET / POST / PATCH | `/admin/plans[/:id]` | admin.access / settings.manage |
| GET / POST | `/admin/subscriptions`, `/admin/subscriptions/:id/invoices`; PATCH `/admin/invoices/:id` | finance.manage |
| PATCH | `/admin/featured` | content.feature |
| POST | `/admin/broadcast` | users.manage |
| POST | `/admin/jobs/reminders` | settings.manage |
| GET | `/plans`, `/settings/public` | 🔓 |
