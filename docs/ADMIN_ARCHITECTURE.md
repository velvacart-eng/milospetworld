# Admin Architecture (SPEC-06)

## Route layout

```
src/app/admin/
  actions.ts                  # login / logout / password reset server actions
  login|forgot-password|reset-password/   # public auth pages (noindex)
  (panel)/
    layout.tsx                # requireAdminArea + permission-aware AdminShell
    page.tsx                  # dashboard
    products/page.tsx         # list (URL-state filters, pagination)
    products/new/page.tsx     # draft creation
    products/[id]/page.tsx    # 12-tab editor
    products/actions.ts       # "use server" product mutations
    products/product-form.tsx # client create/edit form
    products/[id]/editor-forms.tsx # client tab forms
    categories|brands|needs/  # taxonomy pages
    taxonomy/actions.ts       # "use server" taxonomy mutations
    taxonomy/taxonomy-forms.tsx
    markets|research|safety|editorial|affiliates/  # read-only workspaces
    media/                    # SPEC-05 studio + filters/pagination
    analytics/ users/ settings/ audit/ system/ search/
    settings-users-actions.ts # "use server" role + settings mutations
src/app/api/admin/search/route.ts  # permission-aware search API
src/components/admin/
  shell.tsx                  # client: sidebar, drawer, topbar, account menu
  page-header.tsx            # PageHeader, DataTable, Td, StatusBadge, AdminSection
src/lib/admin/
  auth.ts                    # requireAdminArea (SPEC-03)
  permissions.ts             # getPermissions (my_permissions RPC), can()
  nav.ts                     # ADMIN_NAV + visibleNav (serializable icon keys)
  dashboard.ts               # permission-aware metrics
  products.ts                # list/detail/reference queries
  schemas.ts                 # Zod contracts for every mutation
  media.ts                   # media queries + hasPerm
```

## Request flow

1. `admin/(panel)/layout.tsx` calls `requireAdminArea("/admin")` — verifies a
   Supabase session and at least one admin-area permission, then redirects
   unauthenticated users to `/admin/login?next=…`.
2. The layout fetches `getPermissions(db)` (single `my_permissions()` RPC)
   and renders `<AdminShell groups={visibleNav(perms)} …>`.
3. `nav.ts` items carry **string icon keys** (not components) so props stay
   serializable across the server→client boundary; `shell.tsx` maps keys to
   Lucide components.
4. Each page re-checks the specific permission it needs (e.g.
   `taxonomy.manage`, `offers.manage`, `ai.manage`) — nav hiding is cosmetic
   only.
5. Mutations are `"use server"` actions in `*/actions.ts`. Each parses
   `FormData` with a Zod schema from `src/lib/admin/schemas.ts`, verifies
   the permission again, writes via the caller's RLS-scoped client, calls
   `revalidatePath`, and returns `{ error } | { message }` state consumed by
   `useActionState` forms.

## Data access rules

- **Ordinary client** (`createDbClient`) for all admin CRUD — RLS decides
  row visibility. Column-level grants (0017) keep status/publication fields
  unwritable.
- **Controlled functions** for protected transitions:
  `publish_product`, `archive_product`, `set_product_editorial_status`,
  `set_product_safety_status`, `set_product_lifecycle_status`,
  `set_offer_status`, `admin_grant_role`, `admin_revoke_role`,
  `media_*` pipeline functions.
- **Privileged client** (`createPrivilegedClient`) only inside trusted
  server paths already established in SPEC-05B (media publish/settlement).

## UI framework

- Server components by default; `"use client"` only for interactive
  controls (forms via `useActionState`, shell, search box).
- Shared primitives in `components/admin/page-header.tsx`:
  `PageHeader` (title/description/breadcrumbs/actions), `DataTable`/`Td`
  (consistent table chrome + empty state), `StatusBadge` (status→color),
  `AdminSection` (titled card).
- Brand tokens from `globals.css` (`primary` #245C46, `honey` #E7A936,
  `cream`, `charcoal`, `soft-green`, `border`); Nunito Sans headings, Inter
  body; Lucide icons.
- Tables are always server-paginated (`pageQuerySchema`, `rangeFor`,
  `toPage` from `src/lib/db/pagination.ts`) — no unbounded client fetches.

## Search

`/admin/search` page + `/api/admin/search?q=` route. The route authenticates,
loads the permission set, and runs four bounded `ilike` queries (products,
brands, categories, needs — ≤8 rows each) only for sections the caller may
see. The client (`search-box.tsx`) debounces 250 ms, aborts stale requests
via `AbortController`, supports ArrowUp/Down/Enter/Escape keyboard
navigation, and `/` focuses the input globally.
