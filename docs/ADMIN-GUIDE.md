# Admin guide

Open **Admin console** from the account menu (visible to anyone with `admin.access`). Tabs appear only for the permissions you hold; deep links use the hash, e.g. `/admin#finance`.

| Tab | Permission | What you do there |
|---|---|---|
| Overview | admin.access | Counts across modules and the queues waiting for you |
| Moderation | campaign / innovation / project / opportunity.moderate | Approve, reject (with a note the owner sees), suspend or reinstate submissions |
| Verification | *.verify | Review evidence (registration number, website, document links) for organizations, providers, users, campaigns, projects; decide `UNDER_REVIEW`, `VERIFIED`, `REJECTED`, `SUSPENDED` or `EXPIRED`. You cannot decide your own request |
| Users | users.read / users.manage / roles.manage | Search users, grant/remove staff roles, suspend/reactivate (takes effect immediately) |
| Finance | finance.manage | Payments, refunds, withdrawals (approve → mark paid / reject) |
| Facilitation | facilitation.manage | Assign facilitators to partner requests, add matches and introductions |
| Reports | reports.manage | Review reported content and users; resolve or dismiss |
| Settings | settings.manage | Platform fee (basis points + public disclosure), homepage announcement, subscription plans |
| Audit | audit.read | Who did what, when |

## Working rules

* **Verification is a human decision.** Only mark something verified after checking the evidence against an independent source (official registry, the organization’s own domain). The product never verifies automatically.
* **Moderation notes are visible to the owner.** Write what needs to change.
* **Refunds**: the maximum is the donation amount minus earlier refunds; tips are not refundable through the product.
* **Withdrawals**: the campaign must be verified before approval. Make the transfer outside the platform first, then “Mark paid” — that writes the ledger entry. You cannot review a withdrawal you requested.
* **Opportunities** copied from another organization must keep their source link and should be re-checked (the “last checked” date is shown to users).
* **Demo data** is flagged and badged. Before launch, wipe it (do not run the seed against production; it refuses unless `SEED_FORCE=true`).
* Every moderation, verification, role, settings, refund and withdrawal action is written to the audit log.

## Staff accounts in the demo

`admin@`, `moderator@`, `finance@`, `facilitator@`, `verifier@`, `support@givora.dev` — password `Password123!`. Change or delete these before any shared deployment.
