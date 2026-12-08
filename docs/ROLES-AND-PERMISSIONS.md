# Roles and permissions

Roles are rows in `UserRole` (a user can hold several). Permissions are mapped to roles **in code** (`apps/api/src/common/rbac.ts`) so every change is reviewed. `GET /api/users/me` returns the user’s roles and their effective permission list; the web uses it to show or hide controls, and the API re-checks every action.

## Account types (self-assignable)

Chosen at sign-up or in **Dashboard → Settings**. They shape the dashboard and defaults; they grant **no** staff permissions.

| Role | Typical use |
|---|---|
| `INDIVIDUAL` | Give, follow, fundraise for a person or cause |
| `FOUNDER` | Innovations, projects, opportunity applications |
| `NGO` | Organization fundraisers and projects, partnerships |
| `BUSINESS` | CSR partnerships, project interest |
| `MENTOR` | Feedback and support offers on innovations |
| `SERVICE_PROVIDER` | Provider profile, listings, proposals, collaborations |
| `INVESTOR` | Browse informational investment opportunities only — no transactions exist |

A user cannot give themselves a staff role: registration and `PUT /users/me/account-types` accept only the list above (tested).

## Staff roles

Granted by a `SUPER_ADMIN` or `PLATFORM_ADMIN` in **Admin → Users**. A `PLATFORM_ADMIN` cannot grant or remove `SUPER_ADMIN`.

| Permission | SUPER / PLATFORM ADMIN | CAMPAIGN MOD | INNOVATION MOD | PROJECT MOD | ORG VERIFIER | FINANCE | FACILITATOR | SUPPORT |
|---|---|---|---|---|---|---|---|---|
| `admin.access` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `campaign.moderate` | ✓ | ✓ | | | | | | |
| `innovation.moderate` | ✓ | | ✓ | | | | | |
| `project.moderate` | ✓ | | | ✓ | | | | |
| `opportunity.moderate` | ✓ | | | ✓ | | | | |
| `organization.verify` | ✓ | | | | ✓ | | | |
| `provider.verify` | ✓ | | | | ✓ | | | |
| `user.verify` | ✓ | | | | ✓ | | | |
| `finance.manage` | ✓ | | | | | ✓ | | |
| `analytics.read` | ✓ | | | | | ✓ | | |
| `facilitation.manage` | ✓ | | | | | | ✓ | |
| `reports.manage` | ✓ | ✓ | ✓ | ✓ | | | | ✓ |
| `users.read` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `users.manage`, `roles.manage`, `settings.manage`, `content.feature`, `audit.read` | ✓ | | | | | | | |

The legacy `User.role = ADMIN` column from GiveHope is treated as `SUPER_ADMIN`.

## Who decides what

| Decision | Requires | Notes |
|---|---|---|
| Publish / reject a fundraiser | `campaign.moderate` | Owners can only submit; status is not a writable field |
| Publish an innovation / project | `innovation.moderate` / `project.moderate` | |
| Publish an opportunity | Editor of a **verified** organization, or `opportunity.moderate` | Third-party listings must include `sourceUrl` |
| Verify an organization, provider or user | `organization.verify` / `provider.verify` / `user.verify` | Reviewers cannot decide their own request |
| Verify a project funding source, review an expense | `project.moderate` | |
| Refund, review withdrawals | `finance.manage` | No self-review of one’s own withdrawal |
| Assign facilitators, add matches and introductions | `facilitation.manage` | |
| Resolve reports | `reports.manage` | |
| Roles, user suspension, settings, featured content, broadcast | `roles.manage` / `users.manage` / `settings.manage` / `content.feature` | |

## Organization roles

Per organization (`OrganizationMember.role`): `OWNER`, `ADMIN` (manage profile and members), `EDITOR` (create content for the org), `FINANCE` (request withdrawals for org fundraisers), `VIEWER`.
