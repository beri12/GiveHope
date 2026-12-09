# Deployment

Givora is two Node services and a PostgreSQL database. Nothing here has been deployed to a production host from this repository yet; this is the checklist to do it.

## Build

```bash
npm ci
npm run build            # builds apps/api (nest build) and apps/web (next build)
```

* API: `cd apps/api && npx prisma migrate deploy && node dist/main` (port `PORT`, default 4000).
* Web: `cd apps/web && npx next start -p 3000`. `NEXT_PUBLIC_*` variables are baked in at build time — set them before `next build`.

## Database

* PostgreSQL 14+ (16 used in development via `docker-compose.yml`).
* New database: `npx prisma migrate deploy`.
* Database created by the original GiveHope app: run once `npx prisma migrate resolve --applied 00000000000000_init`, then `migrate deploy`. The Givora migration only adds tables, columns, enum values and indexes.
* **Never run the seed against production.** It deletes all data; it refuses when `NODE_ENV=production` unless `SEED_FORCE=true`.
* Back up before every migration.

## Environment variables

API (`apps/api/.env.example` has every variable with comments):

| Variable | Required in production | Notes |
|---|---|---|
| `DATABASE_URL` | yes | |
| `NODE_ENV=production` | yes | Disables the sandbox provider |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | yes | Long random values, different from each other |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | no | Defaults 15m / 7d |
| `WEB_ORIGIN` | yes | Exact web origin(s) for CORS |
| `PUBLIC_WEB_URL` | yes | Used in payment return links and notifications |
| `PAYMENT_PROVIDERS` | yes | `stripe` in production (after it has been tested — see `PAYMENTS.md`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | with Stripe | Store in the host’s secret manager |
| `EMAIL_TRANSPORT` | — | Only `log` exists; integrate a provider before relying on email |
| `SUPPORT_INBOX_EMAIL` | no | |
| `TRUST_PROXY` | behind a proxy | `true` only behind exactly one trusted proxy |
| `THROTTLE_LIMIT`, `AUTH_THROTTLE_LIMIT`, `NEW_CONVERSATION_LIMIT` | no | Defaults 300/min, 10/min, 15/day |
| `JOBS_ENABLED` | no | `true` on exactly one API instance |

Web: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_HERO_VARIANT` (`centered`, `split` or `search`).

Site photos live in `apps/web/public/images/` (see the README there). The list of photo files is read at build time, so rebuild after adding photos. The repository ships AI-generated sample photos (`*.sample.jpg`, labelled on the site); set `SAMPLE_PHOTOS=off` at build time to hide them, and re-run the seed (`npm run db:seed`) to attach sample covers to the demo records.

## Production checklist

- [ ] Secrets set in a secret manager; none in the repo or images.
- [ ] HTTPS everywhere; `WEB_ORIGIN` and `PUBLIC_WEB_URL` use `https://`.
- [ ] Stripe tested end to end in test mode (payment, failed payment, refund, duplicate webhook), webhook endpoint registered at `https://<api>/api/payments/webhooks/stripe`.
- [ ] Email provider integrated and tested (notification emails such as verification decisions and reminders are only logged until then).
- [ ] Demo data removed; demo staff accounts deleted; a real super admin created.
- [ ] Legal review: fundraising/charity rules, payments, tax receipts, data protection, terms and privacy pages, for each country you operate in.
- [ ] Backups and restore tested; logs shipped; uptime check on `GET /api/health`.
- [ ] One instance with `JOBS_ENABLED=true`.
- [ ] Consider moving tokens from `localStorage` to httpOnly cookies, and adding server-side rendering for public pages (SEO).

## Docker

`docker-compose.yml` provides PostgreSQL (and pgAdmin with `--profile tools`) for development. There are no production Dockerfiles for the apps yet.
