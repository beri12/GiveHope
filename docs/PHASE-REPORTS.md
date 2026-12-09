# Phase reports

Commits on branch `claude/charming-hypatia-xkyhdp`, starting from `aa7953c` (the original GiveHope app):
`562ca17` API platform · `9818ff9` API tests · `10d0598` web foundation · `3a32aa1` creation flows · `0e27465` dashboards & messaging · `7817688` admin & static pages · `2099c8f` polish & platform tests · then documentation.

---

## Phases 1–2 · Inspection, gap analysis, architecture
* **Completed:** inspection of the existing app, gap analysis (`01-GAP-ANALYSIS.md`), decisions and roadmap (`02-ROADMAP.md`), `ARCHITECTURE.md`, `ROLES-AND-PERMISSIONS.md`.
* **Key findings acted on:** fake payment success, unmoderated publishing, boolean verification, fabricated homepage statistics/testimonials, single-session refresh tokens, no rate limits/audit, card inputs in the donate form.
* **Known issue:** Figma file not accessible from the build environment.

## Phase 3 · Design system
* **Completed:** Givora brand and logo mark, neutral-first palette usage (pink for primary actions and accents only), shared UI (`components/ui`: badges incl. truthful `VerificationBadge` and `DemoBadge`, status badges, tabs, cards, empty/error/loading states, progress, pager, fields), button and form classes, cards per module.
* **Files:** `apps/web/src/components/ui/*`, `components/cards.tsx`, `components/layout/*`, `tailwind.config.ts`, `app/globals.css`.

## Phase 4 · Public site, navigation, search
* **Completed:** navigation per brief (Home … About, Sign In, Get Started, “Start Something” menu; full nav ≥1500px, menu below), homepage sections fed by real API data (no invented statistics), Explore, directories and detail pages for all six modules, How It Works, About, Contact (working form), Help & Trust, Pricing (live fee disclosure), Start, 404, global search.
* **APIs:** `GET /search`, `GET /settings/public`, `POST /support/contact`, `POST /newsletter`.

## Phase 5 · Fundraising
* **Completed:** draft → submit → moderation → active → closed; updates; comments; reports; sharing; donation checkout via provider abstraction; signed, de-duplicated, amount-checked webhooks; receipts; refunds; withdrawals with finance review; ledger; organizer finance tab.
* **DB:** `Payment`, `WebhookEvent`, `Refund`, `Withdrawal`, `Transaction`, campaign moderation/verification fields, donation tip/fee/refund fields.
* **Tests:** Journey A (16 e2e cases) + browser journey. Unit tests for money and signatures.
* **Known issues:** Stripe untested against Stripe; tips not refundable through the UI; payouts are manual.

## Phase 6 · Innovation Hub
* **Completed:** submission wizard with drafts, stages, visibility and confidential fields, team, public/private documents (links), updates, mentor feedback, support requests with statuses, follows, convert to project; owner dashboard.
* **DB:** `Innovation*` tables. **Tests:** Journey B.

## Phase 7 · Projects
* **Completed:** stage vs computed funding status, budget items (`DECIMAL(14,2)`), milestones, documents, updates, funding sources (moderator-verified), expense records (reported vs reviewed), partner/business interest; owner dashboard.
* **DB:** `Project*` tables. **Tests:** Journey C (incl. investment offers refused, exact decimal totals).

## Phase 8 · Opportunities
* **Completed:** publishing restricted to verified-organization editors and moderators, required source URL for third-party listings, last-checked date, filters, save, application tracker with notes, hourly deadline reminders.
* **DB:** `Opportunity`, `SavedOpportunity`, `OpportunityApplication`, `ApplicationNote`. **Tests:** Journey E.
* **Known issue:** no opportunities are imported automatically; every listing is entered by an authorised person (by design — nothing is fabricated).

## Phase 9 · Facilitation marketplace
* **Completed:** provider profiles and listings, partner requests, facilitator assignment, matches, introductions, proposals, collaborations with deliverables (start → deliver with evidence → accept / request changes), completion, one feedback per side, activity history.
* **Tests:** Journey D, listing partial update, ownership checks.

## Phase 10 · Organizations & partnerships
* **Completed:** organizations with member roles, verification requests, public profile, partnership proposals with a two-sided status flow and history.
* **Tests:** Journeys C (verification) and F (partnership flow).
* **Known issue:** facilitators who introduce a partnership do not see it in `partnerships/mine`.

## Phase 11 · Dashboards
* **Completed:** role-aware overview with “needs attention”, giving, fundraising (overview, edit, updates, supporters, finance), innovations, projects, opportunities, partnerships, provider, organizations, verification, settings; messages; notifications; collaboration pages.

## Phase 12 · Administration
* **Completed:** permission-gated admin console — overview, moderation, verification (with subject and requester context), users & roles, finance, facilitation, reports, settings (fees, homepage announcement, plans), audit log.
* **Tests:** admin scoping, role-grant limits, suspension (auth e2e); verification queue context (platform e2e); browser smoke of every tab.

## Phase 13 · Notifications & messaging
* **Completed:** in-app notifications with unread counts; conversations with link attachments, message deletion, blocking, reporting, daily limit on new conversations; email adapter interface.
* **Known issue:** only the `log` email transport exists.

## Phase 14 · Security & financial integrity
* **Completed:** helmet, CORS, rate limits, validation whitelist (no mass assignment), session table with rotating SHA-256-hashed refresh tokens and reuse detection, live suspension checks, audit log, privacy filters, concurrency-safe refunds and withdrawals.
* **Breaking change:** existing sessions from the original app are invalid; users sign in again once.

## Phase 15 · Testing & documentation
* **Completed:** 22 unit + 47 e2e tests, browser smoke and journey scripts (`scripts/browser`), README and docs set, env examples, screenshots (`docs/screenshots`).

## Phase 16 · Visual redesign from the reference frames
* **Completed:** the reference layouts (warm sand bands, white cards with soft shadows, tight corners, round icon badges, full-width colour bands, dark warm footer) applied across the site, with #FF1493 replacing the reference purple and the brief’s palette everywhere else. Typeface changed to Outfit.
  * Header and footer rebuilt (Sign In / Get Started pair, Start Something menu; four-column footer).
  * Directory pages: white search band with filters, warm results area, breadcrumb, sort, numbered pagination with “1 – 12 of 40”.
  * Cards restyled (category, title, excerpt, “raised of goal”, organizer, donors chip).
  * Homepage: three hero options — A centred with a live featured-fundraiser card and thumbnail strip, B split with photo, C search-first — chosen with `NEXT_PUBLIC_HERO_VARIANT` and previewable with `/?hero=split|search`; all 19 sections restyled.
  * New pages: FAQs, Impact, Testimonials, Team, Careers, Brand kit, Membership, Stories (blog layout). Rebuilt: About, Guide (How it works), Help Center (searchable), Contact, Sign in.
  * Photo slots (`components/ui/Photo.tsx`): drop files named after each slot into `apps/web/public/images/` (list in the README there); empty slots show a neutral placeholder.
  * Team members, job openings and testimonials come from `src/lib/site-content.ts` and start empty — no invented people, jobs or quotes. Every statistic on these pages is read live from the API.
* **APIs:** `GET /stories` (public updates feed); support topics `support`, `membership`, `careers`.
* **Tests:** stories feed e2e (private innovations and draft fundraisers excluded); browser smoke covers the new pages and all hero options; no page wider than a 390px phone screen.
* **Photos (update):** AI-generated sample photos fill every slot and the demo records’ covers for local testing (`scripts/images/generate-samples.sh`, prompts in `scripts/images/samples.txt`). Each shows an “AI sample image” label; a real upload named `<slot>.jpg` replaces it, and `SAMPLE_PHOTOS=off` hides them all. The edit forms leave a sample cover untouched.
* **Known issues:** the sample photos are placeholders, not real members, beneficiaries or results — replace them before launch. The reference illustrations are not reproduced. Pages from the reference that need content we don’t have (team, open positions, testimonials) show honest empty states.

---

## Open items

| Item | Why it matters |
|---|---|
| Test Stripe in test mode | Required before taking real payments |
| Email provider | Notifications marked “email” are only logged |
| File uploads | Documents and images are URLs only |
| Server-side rendering for public pages | SEO and first paint |
| Tokens in `localStorage` | Move to httpOnly cookies to reduce XSS impact |
| Password change / reset | No endpoint yet |
| Public verification-status endpoint | Unauthenticated by design (status only); review if subjects should be hidden |
| Plan billing | Plans/subscriptions/invoices are records only |
| Legal review | No compliance claim is made |
| Photos | Replace the AI samples with real files in `apps/web/public/images/` (slot list in the README there) |
