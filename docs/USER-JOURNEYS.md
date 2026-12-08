# User journeys

Each journey lists the screens a person uses and where it is tested. API e2e tests: `apps/api/test/e2e/`. Browser journey: the script described in `TESTING.md`.

## A. Fundraiser: create → review → publish → donate → receipt → update → withdraw

| Step | Who | Where |
|---|---|---|
| 1. Create a fundraiser in the wizard (story, goal, category, image URL) and submit | Organizer (`jordan@givora.dev`) | Start Something → Start a fundraiser (`/create`) |
| 2. Review and approve (or reject with a note) | Campaign moderator | Admin → Moderation |
| 3. Donate; choose an optional tip; pay on the provider page | Anyone, signed in or not | `/fundraisers/[slug]` → Donate |
| 4. Payment confirmed by signed webhook; totals and ledger update; receipt | System | `/checkout/return` → `/receipts/[paymentId]` |
| 5. See supporters (anonymous donors stay anonymous) and post an update | Organizer | Dashboard → Fundraising → (fundraiser) → Supporters / Updates |
| 6. Verify the campaign | Moderator | Admin → Verification or Moderation |
| 7. Request a withdrawal to a masked destination | Organizer / org finance | Dashboard → Fundraising → Finance |
| 8. Approve, then mark paid after the manual transfer | Finance manager | Admin → Finance |
| Refund (when needed) | Finance manager | Admin → Finance |

Tested: `a-fundraising.e2e-spec.ts` (16 cases incl. bad signatures, duplicate webhooks, amount mismatch, concurrent refunds/withdrawals, donor privacy) and the browser journey (steps 1–5 with the sandbox).

## B. Innovation: draft → review → publish → support → project

1. Founder (`amina@givora.dev`) submits an idea: Start Something → Submit an idea. Confidential notes and private documents stay private.
2. Innovation moderator publishes it (Admin → Moderation).
3. A mentor leaves feedback and offers support; the founder accepts (Dashboard → Innovations).
4. Others follow it.
5. The founder converts it into a draft project.

Tested: `b-f-journeys.e2e-spec.ts` → Journey B.

## C. NGO project with budget, milestones and funding

1. NGO lead (`ngo@givora.dev`) creates an organization (unverified until a verifier decides) — Dashboard → Organizations.
2. Creates a project under it with budget items (exact decimals) and milestones; submits.
3. Project moderator publishes.
4. Funding sources are recorded; “investment offers” are refused; the funding status (`SEEKING_FUNDING` / `PARTIALLY_FUNDED` / `FULLY_FUNDED`) is computed from sources marked received plus a linked fundraiser’s total (never typed in); moderators can mark a source verified, and verified amounts are shown separately.
5. A business registers interest; the owner sees it in Dashboard → Projects.
6. The NGO requests organization verification; an organization verifier decides it (never the requester).

Tested: Journey C.

## D. Facilitation: request → match → introduction → proposal → collaboration

1. Provider (`devshop@givora.dev`) creates a profile and listings — Dashboard → Provider.
2. A school (`school@givora.dev`) publishes a partner request — Start Something → Request a partner.
3. A facilitator assigns themselves, adds matches and introductions — Admin → Facilitation.
4. The provider sends a proposal; the school accepts; a collaboration starts.
5. Deliverables: provider starts and delivers with evidence; owner accepts or requests changes (`/collaborations/[id]`). Deliverables are frozen once the collaboration is no longer active.
6. Complete with an outcome; each side leaves one feedback rating.

Tested: Journey D (incl. duplicate feedback → 409, frozen deliverable → 400).

## E. Opportunity discovery and application tracking

1. A verified organization (or a moderator) publishes an opportunity; listings copied from a third party must link the source.
2. A founder browses and filters `/opportunities`, saves one, and tracks an application with status and notes — Dashboard → Opportunities.
3. Deadline reminders: 7 days before for saved opportunities, 3 days before for applications still in preparation (hourly job).

Tested: Journey E. Ordinary users cannot publish (tested).

## F. NGO ↔ business partnership

1. NGO proposes a partnership from the business’s organization page (“Propose a partnership”).
2. The business accepts it into discussion (or declines); either side moves it on to proposal and agreement pending; only the recipient can make it active. The sender can withdraw before that; a facilitator can record an introduction. Each change is kept in the history.

Tested: Journey F.

## Platform

Contact form, verification queue context, partial listing updates and follows: `c-platform.e2e-spec.ts`. Auth/session/admin scoping: `auth.e2e-spec.ts`.
