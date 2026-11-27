# Public Data Access (SPEC-04 §5)

## Rules

1. Public reads use the **anon or ordinary authenticated** Supabase client
   (`createDbClient()` in `src/lib/db/client.ts`).
2. `createPrivilegedClient()` (service role, bypasses RLS) is **never** used
   for public catalogue reads. Enforced by a static unit test scanning all
   `(public)` routes, `/api/search`, `sitemap.ts` and the read repositories.
3. Everything public flows through the `public_*` projection views — never
   base tables. Views are `security_barrier` and apply publication + safety
   gates in SQL, so gates cannot be bypassed by query shape.

## What is exposed

- Products: slug, name, descriptions, type, brand, primary category,
  editorial score (only when `evidence_sufficient`), last-reviewed,
  approved primary image metadata.
- Variants, verified attributes only (`value_status='verified'` — unknown
  and not-applicable never rendered as values).
- Needs links, approved media (with alt text / attribution fields).
- Brands with ≥1 published product.
- Published editorial content and its category links.
- Offers: only when the full 0017 eligibility chain passes; price columns
  are NULL unless `price_display_eligibility='allowed'`; affiliate URLs only
  on eligible offers (affiliate CTAs remain disabled).

## What is never exposed

- `internal_notes`, research status/notes, evidence items, claims internals
- `commercial_assessments` scores/terms — table is RLS-denied to anon
- `content_versions` drafts, review records, audit events
- Private/unapproved media — see below
- Affiliate commission data, program terms internals

## Media staging workflow (0019)

Buckets:

| Bucket | Public? | Purpose |
|---|---|---|
| `product-media` | yes | **Publication target** — approved product images only |
| `editorial-media` | yes | Publication target — approved editorial images |
| `product-media-staging` | no | Unapproved product uploads (`media.manage` only) |
| `editorial-media-staging` | no | Unapproved editorial uploads |

Approved flow: upload to `*-staging` → create/approve the `product_media` /
editorial record → copy the object into the public bucket → reference the
public path. An unapproved upload in a staging bucket is unreachable by URL
because the bucket is private and has no anon/authenticated read policy.

> Until the admin media UI ships, staff perform the staging→public copy
> manually via the Supabase dashboard/storage API. Do **not** upload
> unapproved assets directly to the public buckets.

## Fixture discipline (§24)

Test fixtures use the `shot-*` slug/key prefix and are inserted/removed via
`scripts/spec04-fixtures.mjs`. No fabricated products exist in production;
the real catalogue import is a later, explicitly authorized step.
