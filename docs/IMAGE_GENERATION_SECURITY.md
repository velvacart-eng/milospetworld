# Image Generation Security (SPEC-05A)

Threat model and controls for the controlled media pipeline.

## Defaults — everything off

- `IMAGE_GENERATION_ENABLED` unset/false → `imageGenCredentials()` returns
  null → provider never constructed → `generateImageAsset` refuses before
  any DB write or network call.
- `ai_budget_limits` seeds `operation:image_generation` monthly cap at
  **0** → `media_generation_budget_reserve` raises even for privileged
  callers (verified by DB regression test).
- `ai_providers.is_enabled` defaults false — a second independent gate.
- No paid API call is possible without ALL of: env flag, provider
  credentials, enabled provider row, positive budget cap, and
  `media.generate`/`media.manage` permission.

## Atomic budget enforcement

`media_generation_budget_reserve(cost, currency, media_asset_id)` runs
inside the DB under `pg_advisory_xact_lock` per period: it sums
pending+succeeded usage in the window and inserts the reservation row
only if the cap holds. Two concurrent requests cannot both pass — the
second sees the first's pending row.

Reservation binding and settlement rules (migration `0021`):

- Every reservation is bound to an immutable `media_generation_assets`
  row in `requested` state with `source = 'ai_generated'`, plus the
  authenticated `requested_by`. Manual uploads cannot consume budget;
  unbound reservations are rejected.
- Costs must be nonnegative integers; currency must be a 3-letter ISO
  code matching every active limit for the scope.
- `media_generation_budget_reconcile` only allows `pending →
  succeeded | failed | blocked_budget`. Terminal rows are immutable:
  an identical repeat is an idempotent no-op, any different status or
  cost is rejected — settled spend can never be rewritten downward.
- Only the original requester, `ai.manage`, or service role may
  reconcile; hostile cross-requester RPC calls are regression-tested.
- `media_generation_reconcile_abandoned(interval)` (service role /
  `ai.manage` only, interval validated 0–7 days) recovers stale pending
  reservations with billing-aware outcomes (0022):
  - asset still `requested` → provider never invoked → `failed` at 0
    (`abandoned_unbilled`);
  - asset past `requested` or unlinked → billing UNKNOWN → `failed` with
    `actual_cost_minor = estimated_cost_minor`
    (`abandoned_billing_unknown`) so potentially-billed spend keeps
    counting;
  - budget spend includes `failed` rows with `actual_cost_minor > 0`.

## Trusted settlement & server-side pricing (0022)

- `media_generation_budget_reconcile` is callable only by service role
  or `ai.manage` — requesters can no longer settle their own
  reservations or supply arbitrary costs/statuses. The app settles via
  `createPrivilegedClient()` (server-only).
- `media_generation_budget_reserve(asset, provider_key, model_key)`
  derives the estimate inside the DB from `ai_models.image_cost_minor`
  for the enabled provider/model — caller input cannot influence cost;
  unknown pricing, disabled provider/model → fail closed. Provider and
  model ids are recorded on the usage event.
- Provider errors are classified (`ProviderError.billing`): HTTP 4xx =
  confirmed-unbilled; timeouts, network failures, 5xx and malformed
  responses = billing-unknown → the estimate is retained. Provider
  success followed by storage/DB failure settles `succeeded` at cost.
- Public buckets (`product-media`, `editorial-media`) are now
  **service-role write only** — authenticated staff can read but cannot
  upload/update/delete, so direct storage writes cannot bypass the
  approval workflow. Publication copies are written by the trusted
  server path after approval + staged-hash verification.
- `publishAsset` re-hashes staged bytes against the approved
  `content_hash` before any public write; mismatch aborts.
- `media_asset_record_orphan` validates bucket + asset-namespaced path
  (no cross-asset references); `media_asset_clear_orphan` rechecks that
  the location is not actively published before returning it.
  `cleanupOrphanedPublicObjects()` is the executable cleanup procedure
  (storage delete → DB clear), exposed via the admin media action.

## Failure & cost accounting

- Provider API failure **before** a billable response → reservation
  settles `failed` with no actual cost.
- Provider success followed by storage/DB failure → the generation WAS
  billed: reservation settles `succeeded` at the conservative estimate.
- When the provider does not itemize cost (`actualCostMinor: null`),
  the original estimate is retained — never assumed free.
- Budget spend sums `coalesce(actual_cost_minor, estimated_cost_minor)`
  over pending+succeeded rows only.

## Publication hardening (0021)

- `publish_media_asset` additionally requires recorded provenance
  (`license_provenance`), `reviewed_by`, and `content_hash`, and the
  public path must match `<category>/<asset_id>/<safe-filename>` —
  direct RPC callers cannot assign arbitrary public locations.
- A unique partial index on `(public_bucket, public_path)` plus the
  `status='approved'` predicate make duplicate/concurrent publication
  impossible; re-publish of a published asset fails.
- The app verifies the public copy uploaded before calling the RPC;
  on RPC failure it deletes the copy, and if deletion fails it records
  the location via `media_asset_record_orphan` (refuses published
  assets). `media_asset_orphans()` lists the cleanup queue and
  `media_asset_clear_orphan` returns the location for safe deletion —
  both staff-gated, and a published asset can never be orphaned.

## Image input validation

`src/lib/media-gen/image-validate.ts` validates **decoded bytes**, never
MIME claims: magic-byte signatures for PNG/JPEG/WebP/AVIF, dimension
and pixel-count caps (≤4096px side, ≤16.7 MP), 10 MB size limit, and a
server-side aspect-ratio allow-list for generation. SVG is unsupported
— brand SVGs are project-owned assets under `public/brand/`, never
user uploads. The Gemini client enforces a 120 s timeout and caps
response payload size; provider-returned bytes are re-sniffed before
staging.

## No unapproved exposure

- Staging buckets (`product-media-staging`, `editorial-media-staging`) are
  **private** (`public = false`); storage policies restrict all operations
  to `media.manage`.
- Public buckets are writable only by `media.manage` and readable by
  anyone — they are publication targets, never upload destinations for
  unreviewed content.
- `publish_media_asset` only accepts `approved` assets with staged
  content; the app copies staging → public **before** calling it and
  deletes the public copy if the marker fails.
- Status/review/publication columns are not column-grant writable —
  transitions only via SECURITY DEFINER functions that re-check
  `has_permission()` and write audit events.

## Prompt & data handling

- Prompts are staff-only (`media_generation_assets` select requires
  media permissions; never in public views).
- Provider errors are sanitized — response payloads are never propagated
  (they can echo request details).
- API keys live only in env (`GEMINI_API_KEY`); `ai_providers.
  credential_env_var` stores the variable NAME, never the secret.
- Manual upload validates MIME (png/jpeg/webp/avif) and size ≤ 10 MB
  before any storage write; content hash (SHA-256) recorded at staging.

## Permission separation

| Action | Permission |
| ------ | ----------- |
| Read assets | `media.manage` OR `media.approve` |
| Insert/request | `media.manage` OR `media.generate` |
| Stage/submit/fail | `media.manage` |
| Review (approve/reject) | `media.approve` |
| Publish | `media.approve` |
| Budget reserve | `media.manage` OR `media.generate` + bound asset |
| Budget reconcile | requester OR `ai.manage` OR service role |
| Abandoned recovery / orphan cleanup | `ai.manage`/media perms OR service role |

Editor (manage) cannot approve; reviewer (approve) cannot generate or
stage. Role seeds: `media.generate` → super_admin/admin only.

## Admin surface

`/admin/(panel)/media` sits behind `requireAdminArea` (now includes media
permissions) and every server action re-checks `has_permission` before
calling the pipeline. Forms are server actions — no client-side secrets.
