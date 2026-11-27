# Admin Permission Matrix (SPEC-06)

Permission keys are seeded in `0015_reference_data.sql`; role→permission
grants live in `role_permissions`. `has_permission()`/`has_any_permission()`
(RLS source of truth) and `my_permissions()` (admin UI) read the same tables.

## Roles

| Role | Purpose |
|---|---|
| `super_admin` | Everything, incl. `admin.roles.manage` and `super_admin` role management |
| `admin` | Broad staff access — notably **no** `admin.roles.manage` |
| `researcher` | `research.manage`, `products.read_internal`, `safety.review` |
| `editor` | `editorial.write`, `editorial.assess`, `products.read_internal`, `media.manage` |
| `reviewer` | `editorial.review`, `content.publish`, `safety.review`, `media.approve`, `products.read_internal` |
| `analyst` | `analytics.read`, commercial assessment read/write, `products.read_internal` |
| `customer`, `supplier_manager` | Non-staff roles (no admin-area access) |

## Admin-area permission → capability

| Permission | Gates |
|---|---|
| `products.read_internal` | `/admin` metrics, `/admin/products` (read), product editor (read), workspaces, search products |
| `products.write` | Product create/edit, taxonomy assignment, variants, identifiers, features, notes |
| `products.publish` | `publish_product()` only |
| `products.archive` | `archive_product()` only |
| `taxonomy.manage` | `/admin/categories`, `/admin/brands`, `/admin/needs` CRUD |
| `attributes.manage` | Specifications + attribute values |
| `offers.manage` | Offer create/edit; status via `set_offer_status` |
| `affiliates.manage` | Affiliate workspace data (read) |
| `affiliates.approve` | Program approval (unchanged, restricted) |
| `research.manage` | Research workspace detail |
| `safety.review` | Safety status transitions via `set_product_safety_status` |
| `scoring.manage` | Assessment rubric management |
| `editorial.write` / `editorial.assess` / `editorial.review` | Editorial workspace capabilities |
| `content.publish` | Content publication functions |
| `comparisons.manage` | Comparison management |
| `analytics.read` | `/admin/analytics` |
| `media.manage` / `media.approve` / `media.generate` | Media studio upload / approve / (disabled) generate |
| `admin.users.read` | `/admin/users` listing |
| `admin.roles.manage` | Role grant/revoke RPCs (**super_admin only in practice**) |
| `admin.settings.manage` | `/admin/settings` system settings + flags, `/admin/system` |
| `admin.audit.read` | `/admin/audit` |
| `ai.manage` | AI providers/models/budgets settings, trusted settlement |
| `jobs.manage` | `/admin/system` job visibility |

## Role-management invariants (0023)

- `admin_grant_role`/`admin_revoke_role` require `admin.roles.manage`
  (effectively super_admin only, since `admin` lacks it).
- Self-grant and self-revoke are rejected.
- Granting or revoking `super_admin` additionally requires the caller to
  hold `super_admin`.
- The last active `super_admin` cannot be revoked — enforced for every
  caller including the service role.
- Every grant/revoke writes an `audit_events` row (`role.grant` /
  `role.revoke`).

## Navigation

`src/lib/admin/nav.ts` `visibleNav(perms)` shows an item when the caller
holds **any** of its permission keys; the dashboard (`/admin`) is visible to
anyone who passed `requireAdminArea`. Pages re-check permissions
independently — hidden navigation is never the only guard.
