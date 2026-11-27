# Image Generation Architecture (SPEC-05A)

Controlled pipeline for AI-assisted lifestyle/editorial imagery. Generation
is **disabled by default** and every layer fails closed.

## Layers

```
admin form ──▶ pipeline.ts ──▶ gates ──▶ provider.ts (Gemini)
                │                  │
                │                  └─ env flag + provider row + credentials
                │                     + atomic DB budget reservation ($0 default)
                ▼
        media_generation_assets (requested)
                │ begin_generation
                ▼
        PRIVATE staging bucket (product-media-staging /
        editorial-media-staging — no public access, media.manage only)
                │ mark_staged → submit_for_review
                ▼
        awaiting_review ──▶ human review_media_asset
                │ approved
                ▼
        publish_media_asset (copies staging → public bucket first,
        rolls back the copy if the DB marker fails)
```

## Components

| Piece | Location | Role |
| ----- | -------- | ---- |
| Env gates | `src/lib/media-gen/config.ts` | `IMAGE_GENERATION_ENABLED` flag, provider credentials from env only |
| Provider | `src/lib/media-gen/provider.ts` | `ImageGenerationProvider` interface + `GeminiImageProvider` (generateContent, IMAGE modality) |
| Pipeline | `src/lib/media-gen/pipeline.ts` | Asset lifecycle orchestration, staging upload, hashing, publish copy |
| Admin UI | `src/app/admin/(panel)/media/` | Upload form, generation form (gated), review/approve/reject/publish |
| DB | migration `0020` | `media_generation_assets` + lifecycle/budget functions, RLS, permissions |

## Generation gates (ALL required)

1. `IMAGE_GENERATION_ENABLED=true` in env (default unset → off)
2. `AI_PROVIDER=gemini` + `GEMINI_API_KEY` + `GEMINI_MODEL` present
3. `ai_providers` row for `gemini` with `is_enabled = true` (staff-managed)
4. Positive `ai_budget_limits` cap for `operation:image_generation`
   (seeded at **$0/month** → reservation always fails until raised)
5. Caller holds `media.generate` or `media.manage` (admin/super_admin for
   generate; editor for manage)

The budget reservation (`media_generation_budget_reserve`) inserts a
pending `ai_usage_events` row under a per-period advisory lock —
concurrent requests cannot exceed caps. Reconciliation marks
`succeeded`/`failed` with optional actual cost.

## Manual upload (no AI needed)

`stageManualUpload` accepts PNG/JPEG/WebP/AVIF ≤ 10 MB (bucket limits),
runs the identical staging → review → publish pipeline. Works with zero
AI configuration.

## Provenance

Every asset records `source` (`ai_generated`/`manual_upload`), `provider`,
`model`, `prompt_text`/`prompt_version`, `request_settings`,
`license_provenance`, `content_hash`, dimensions and cost fields — all
staff-only (RLS: `media.manage`/`media.approve` read; column grants block
direct status writes).

## What generated imagery is for

Lifestyle scenes, category headers and brand illustration contexts —
clearly labelled editorial artwork. It **never** substitutes for
authentic branded product photography, and unapproved assets are never
publicly reachable (private staging buckets + explicit publish step).
