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

`media_generation_budget_reserve` runs inside the DB under
`pg_advisory_xact_lock` per period: it sums pending+succeeded usage in the
window and inserts the reservation row only if the cap holds. Two
concurrent requests cannot both pass — the second sees the first's
pending row. Reconciliation (`media_generation_budget_reconcile`) closes
the reservation as `succeeded` or `failed` with actual cost.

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
| Budget reserve/reconcile | `media.manage` OR `media.generate` |

Editor (manage) cannot approve; reviewer (approve) cannot generate or
stage. Role seeds: `media.generate` → super_admin/admin only.

## Admin surface

`/admin/(panel)/media` sits behind `requireAdminArea` (now includes media
permissions) and every server action re-checks `has_permission` before
calling the pipeline. Forms are server actions — no client-side secrets.
