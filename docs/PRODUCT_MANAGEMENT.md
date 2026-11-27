# Product Management (SPEC-06)

How catalogue products are created, edited, and transitioned through the
controlled publication pipeline.

## Lifecycle model

Every product carries four independent status axes:

| Axis | Values | Controlled by |
|---|---|---|
| `lifecycle_status` | draft → active → discontinued → archived | `set_product_lifecycle_status`, `archive_product` |
| `editorial_status` | not_started → in_research → draft → in_review → approved → published / changes_requested / archived | `set_product_editorial_status`, `publish_product` |
| `safety_review_status` | not_started → in_review → cleared / flagged / blocked | `set_product_safety_status` |
| `research_status` | not_started → queued → in_progress → evidence_gathered → complete | research pipeline (SPEC-08+) |

Table grants (migration 0017) make these columns **unwritable** via
INSERT/UPDATE — they can only change through SECURITY DEFINER functions
that enforce permissions and write audit events. The admin UI never sends
status fields in ordinary update payloads.

## Creation

`/admin/products/new` → `createProductAction`:

1. Zod-validates `productCreateSchema` (name, slug, type, brand, pet type,
   descriptions, URLs, primary + additional categories, needs).
2. Checks slug uniqueness with an actionable error before insert.
3. Inserts the product row with all four statuses at their safe defaults
   (`draft`/`draft`/`not_started`/`not_started`).
4. Writes `product_categories` (exactly one `is_primary`) and
   `product_customer_needs` rows.
5. Redirects to the editor with a "created as draft" notice.

Identifiers (GTIN/UPC/EAN/ASIN/MPN/merchant SKU) are added afterwards on the
Variants & IDs tab — the scoped unique index rejects accidental duplicates
with a friendly message.

## Editing

The editor (`/admin/products/[id]?tab=`) is a 12-tab workspace. Editable
surfaces and their guards:

- **Overview** — `updateProductAction` (`products.write`): core fields
  only; slug changes re-check uniqueness.
- **Categories & needs** — `updateProductTaxonomyAction` (`products.write`):
  rewrites `product_categories`/`product_customer_needs` for the product.
- **Features** — `saveFeatureAction`/`deleteFeatureAction`
  (`products.write`): `product_features` key/value rows.
- **Specifications** — `saveSpecAction`/`deleteSpecAction`
  (`attributes.manage`): `product_specifications`.
- **Attributes** — `saveAttributeValueAction`/`deleteAttributeValueAction`
  (`attributes.manage`): `product_attribute_values` with verification
  status.
- **Variants & identifiers** — `saveVariantAction`,
  `addIdentifierAction`, deletes (`products.write`): SKU uniqueness and
  identifier-scoped uniqueness enforced by DB constraints → friendly
  errors.
- **Offers** — `saveOfferAction` (`offers.manage`): merchant + market
  required; `offer_status` changes only via `set_offer_status()` RPC.
- **Activity** — `addNoteAction` (`products.write`): internal notes
  (staff-only, never public).

## Publication gates

`publish_product()` (products.publish) refuses while
`product_publication_blockers()` reports missing identity fields, no primary
category, non-active lifecycle, insufficient evidence, incomplete
assessment, or unapproved content. The editor surfaces the rejection
message verbatim. `archive_product()` requires `products.archive` and a
reason; archived products leave all public projections.

## Listing & discovery

`/admin/products` is fully server-driven: `listAdminProducts` parses URL
params through `productQuerySchema` (bounded `page`/`per_page`, allow-listed
sort keys), applies `ilike` search, status/brand/category filters, and
returns a `Page<T>` — the browser never holds the full catalogue.
