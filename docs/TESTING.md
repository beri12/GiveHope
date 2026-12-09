# Testing

| Suite | Command | What it covers | Last result |
|---|---|---|---|
| API unit | `cd apps/api && npm test` | Money (cents/decimal), webhook signatures, RBAC map | 22 passed |
| API end-to-end | `cd apps/api && npm run test:e2e` | Journeys A–F, auth/sessions, admin scoping, platform services, against a real PostgreSQL database | 48 passed |
| Type checks | `npx tsc --noEmit` in `apps/api` and `apps/web` | | clean |
| Web build | `cd apps/web && npx next build` | Compiles all routes | passes |
| Browser smoke | `node scripts/browser/smoke.js` | Opens every public page (all three hero options included), dashboard and admin page as anonymous, an individual, an NGO, a service provider and a super admin; fails on page errors, console errors, API 4xx/5xx, error screens and “undefined/NaN” text | 0 problems |
| Browser journey | `node scripts/browser/journey.js` | Journey A in a real browser: wizard → admin approval → sandbox donation → total changes only after the webhook → organizer sees supporter; contact form; settings | passes |

## End-to-end database

The e2e suite **truncates every table** in its database. It uses `TEST_DATABASE_URL`, defaulting to `postgresql://givehope:givehope@localhost:5432/givehope_test`. Create it once and apply migrations:

```bash
createdb -h localhost -U givehope givehope_test
cd apps/api
DATABASE_URL=postgresql://givehope:givehope@localhost:5432/givehope_test npx prisma migrate deploy
npm run test:e2e
```

The suite sets its own test secrets, the sandbox provider, `EMAIL_TRANSPORT=log`, `JOBS_ENABLED=false` and high rate limits (`test/e2e/env.ts`). Files run in band.

## Browser scripts

Requirements: API and web running locally with the demo seed (`npm run db:seed`), and Playwright with Chromium available to Node (`npm i -D playwright && npx playwright install chromium` if you don't have it — it is deliberately not a project dependency). Override the URLs with `API_URL` and `WEB_URL`. The journey creates a real fundraiser and sandbox donation in the database it runs against: use a development database.

## What the tests prove (and do not)

* Proven: payments only count after a valid signed webhook; duplicates, bad signatures and amount mismatches are rejected; refunds and withdrawals cannot exceed balances even concurrently; private donor and innovation data stay private; staff permissions are scoped; users cannot grant themselves roles or publish/verify their own content.
* Not proven: Stripe against Stripe’s servers, email delivery, behaviour under production load, accessibility beyond manual checks, mobile browsers other than Chromium’s responsive mode.

## One-command local check

```bash
npm run check:local            # or: bash scripts/local-check.sh --skip-e2e
```

Runs migrations, type-checks, API unit and e2e tests, re-seeds the demo data, builds, starts the built API (port 4000)
and web app (port 3000), waits for both, then runs `scripts/browser/smoke.js` and `scripts/browser/journey.js`.
Server output goes to `.local-api.log` and `.local-web.log`. It stops at the first failure.
