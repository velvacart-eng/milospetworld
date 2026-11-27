# Admin User Guide (SPEC-06)

## Signing in

1. Go to `/admin/login` (or any `/admin/*` URL — you'll be redirected with a
   `next` parameter).
2. Enter your staff email and password.
3. Accounts without an admin-area role see "Your account does not have
   administrator access." Public customer registration does not exist.

Password reset: `/admin/forgot-password` → email link →
`/admin/reset-password`.

## Navigation

- **Desktop**: collapsible left sidebar (state persists in
  `localStorage`). Click the chevron to collapse to icons.
- **Mobile** (<768 px): hamburger opens a drawer; it closes on navigation.
- Only destinations your roles permit appear. Every page still verifies
  permissions server-side.
- **Topbar**: global search (`/` focuses it), account menu (email, roles,
  sign out).
- **Breadcrumbs + page actions** appear under the topbar on every page.

## Dashboard (`/admin`)

Real database metrics only: catalogue totals by lifecycle/editorial/
research/safety state, research tasks, pending editorial work, media
awaiting approval, approved affiliate programs, AI budget/usage, and recent
audit activity. A metric you can't read shows **unavailable**, never a
made-up number. Zero is shown when the query succeeds with no rows.

## Products

### List (`/admin/products`)

- Columns: name/slug, brand, type, categories, lifecycle, editorial,
  research, safety, updated, edit link.
- Filters (GET form, shareable URLs): text search, lifecycle, editorial,
  safety, research, brand, category, sort. Pagination preserves filters.
- Row actions depend on permissions: Edit (products.write), and on the
  editor — Publish (products.publish), Archive (products.archive).

### Create (`/admin/products/new`)

Required: name, slug (unique), product type (physical/digital), brand,
primary category, short factual description. Optional: pet type, summary,
description, manufacturer ref, official URL (http/https), digital-download
flag, additional categories, customer needs.

New products are **always drafts** — nothing is marked researched, safe,
approved, or published automatically. Duplicate slugs and identifiers
return actionable errors.

### Editor (`/admin/products/[id]?tab=…`)

| Tab | Contents | Who can edit |
|---|---|---|
| Overview | Core fields + status card | products.write |
| Categories & needs | Primary/additional categories, needs | products.write |
| Features & specs | Feature flags; structured specs | write / attributes.manage |
| Attributes | Category-driven attribute values | attributes.manage |
| Variants & IDs | SKUs, variants, GTIN/UPC/EAN/ASIN/MPN | products.write |
| Media | Attached product media (studio link) | read-only here |
| Offers | Merchant offers + status | offers.manage |
| Research | Tasks, claims, evidence | read-only |
| Safety | Status + flags + reviews | safety.review for status |
| Editorial | Status + assessments + content links | editorial perms for status |
| SEO | Preview derived from fields | read-only |
| Activity | Internal notes + audit events | products.write (notes) |

Status changes use the controlled functions — the UI never writes status
columns directly. "Publish product" runs the publication gates and shows
the blockers if rejected. Archiving asks for confirmation.

## Taxonomy

- **Categories** (`/admin/categories`): the seven dog categories. Edit
  name/slug/description/parent/order/active/image. Parent changes that
  would create a cycle are rejected; categories referenced by products
  should be deactivated rather than deleted (no delete UI for referenced
  rows).
- **Brands** (`/admin/brands`): name/slug/description/official URL/logo +
  market associations. No partnership or reseller claims are implied.
- **Customer needs** (`/admin/needs`): the 12 seeded needs — name/slug/
  description/pet type/order/active + category links. Inactive needs are
  hidden from public pages automatically.

All taxonomy edits require `taxonomy.manage`.

## Workspaces (read-only)

- **Markets** — US/USD active; GB/CA/AU inactive. Shows configuration and
  offer eligibility. Activation is intentionally not exposed.
- **Research** — candidates, tasks (type/status/priority/due/outcome),
  evidence availability. No AI execution.
- **Safety** — review queue, open flags (severity, verification,
  resolution), completed reviews. Product safety status changes require
  `safety.review` and go through the controlled function; critical flags
  keep suppressing public exposure.
- **Editorial** — drafts, content versions, assessments, review queue,
  publication blockers. No alternate publish path.
- **Affiliates** — networks, merchants, programs (status, partner status,
  market eligibility, terms verification), offers. Approval permissions
  unchanged (`affiliates.approve`); nothing is activated.

## Media studio (`/admin/media`)

The SPEC-05 workspace inside the new shell: manual uploads to private
staging, provenance + human approval, content-hash-verified publication,
orphan cleanup queue, AI budget display. New in SPEC-06: thumbnail
previews, text search, category and status filters, server-side
pagination. Generation stays disabled; budget stays $0.

## Users & roles (`/admin/users`)

Lists staff users, their roles, and the permission each role grants.
`admin.roles.manage` holders can grant/revoke the six staff roles
(super_admin, admin, researcher, editor, reviewer, analyst) through the
RPCs:

- You cannot grant or revoke your own roles.
- Only a super_admin can grant or revoke `super_admin`.
- The last active super_admin can never be removed — not even by the
  service role.
- Every grant/revoke writes an audit event.

## Settings (`/admin/settings`)

- **System settings** (`admin.settings.manage`): key/value config;
  secrets render as `•••••• (secret)` and are never sent to the browser.
- **Feature flags**: toggles; launch-restricted flags stay disabled.
- **AI providers/models/budgets** (`ai.manage`): configured status,
  per-image pricing, budget caps. No paid provider is enabled and budgets
  are not raised by this UI.

## Audit log (`/admin/audit`)

Searchable, paginated history (`admin.audit.read`). Filters: date range,
actor, operation, entity type, entity id. Payloads are sanitized; the log
is append-only — nobody can edit or delete records.

## System (`/admin/system`)

Live DB connectivity, background-job counts by status, pending AI
reservations, failed-but-billed requests, orphaned media objects, feature
flags, and configured (not live-called) provider availability. Requires
`admin.settings.manage`, `ai.manage`, or `jobs.manage`. No external paid
provider calls are made to render the page.

## Analytics (`/admin/analytics`)

Recorded affiliate click/conversion counts and conversion rate, plus
recent import batches. Only real events — no fabricated revenue or
traffic.
