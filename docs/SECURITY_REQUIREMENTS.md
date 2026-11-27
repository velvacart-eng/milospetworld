# Security Requirements

## Implemented (SPEC-00/01 foundation)

- **Env validation** — Zod schema in `src/lib/env.ts`; all vars optional at
  build, invalid values fail loudly. No silent fallbacks for credentials.
- **Server-only privileged modules** — `lib/supabase/server.ts` and
  `admin.ts` import `server-only`; service-role client throws clear
  configuration errors when env is missing.
- **Security headers** (`next.config.ts`) — CSP foundation
  (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`,
  `upgrade-insecure-requests`), `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` denying
  camera/mic/geo/payment/usb, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`.
- **Input validation** — `src/lib/validation/schemas.ts` (slug, email,
  pagination, uuid, `safeRedirectPath` — rejects `//`, backslashes,
  absolute URLs; prevents open redirects).
- **No hardcoded secrets** — all credentials via env; `.env*` gitignored;
  `.env.example` contains placeholders only.
- **RLS foundation** — every public table has RLS enabled; public reads
  limited to `published` content; `affiliate_clicks` has no public read.
- **No arbitrary redirects** — `safeRedirectPath` is the only sanctioned
  helper for user-supplied redirect targets.

## Required before the relevant feature ships

| Requirement                 | Needed by  | Notes                                                                                                                                                 |
| --------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase RLS audit          | SPEC-03    | Editor/admin write policies via `profiles.role`; verify with `supabase db lint` / policy tests                                                        |
| ~~RBAC enforcement~~ | ~~SPEC-06~~ | ✅ Done — every admin server action re-verifies permissions; nav hiding is cosmetic only (see below) |
| SSRF protection             | SPEC-08    | Any URL-fetching worker: scheme allowlist (https only), private-IP/metadata-endpoint blocklist, DNS rebinding checks, timeout + size caps             |
| Prompt-injection resistance | SPEC-09/10 | Treat all scraped content as untrusted data; delimiters + instruction hierarchy; never let source text alter system prompts; output schema validation |
| Research source validation  | SPEC-08    | Domain allowlist, robots.txt/ToS compliance flags, content-type checks                                                                                |
| Rate limiting               | SPEC-16/17 | API routes + affiliate click endpoint: per-IP + per-session limits (Upstash or edge middleware)                                                       |
| Webhook verification        | SPEC-17/18 | Signature verification (HMAC) on all inbound webhooks before processing                                                                               |
| Audit logs                  | SPEC-06/13 | Append-only log of admin actions, editorial approvals, offer changes                                                                                  |
| AI budget enforcement       | SPEC-09    | Hard monthly cap (`AI_MONTHLY_BUDGET_USD`); fail closed when exceeded; per-feature budgets                                                            |
| CSP nonce tightening        | SPEC-21    | Replace `unsafe-inline` script-src with per-request nonces                                                                                            |
| Dependency scanning         | ongoing    | `npm audit` in CI; Dependabot/Renovate; pin versions ≥7 days old                                                                                      |
| Security headers review     | SPEC-21    | Re-verify CSP against all third-party embeds (GA, merchant iframes)                                                                                   |

## Rules for contributors

- Never put secrets in client bundles (`NEXT_PUBLIC_*` is public by definition).
- Never expose internal config, stack traces, or admin data publicly.
- Never simulate successful auth/DB writes when unconfigured — fail loudly.
- New external fetches require SSRF review before merge.

## SPEC-03 additions (implemented)

- RBAC: `roles`/`permissions`/`role_permissions`/`user_roles`; authorization
  via `has_permission()`/`has_any_permission()` SECURITY DEFINER functions.
  Users cannot self-grant (RLS `with check` + function guard). Verified by
  real-PostgreSQL tests.
- RLS enabled on every application table; deny-by-default; public access
  only through five `security_barrier` projection views with explicit
  column lists.
- Publication gates (`publish_product`, `publish_content_item`,
  `offer_publication_blockers`) enforced in DB; `publication_records`
  has no write policies.
- Critical unresolved safety flags auto-flip products to `flagged` and
  remove them from all public projections.
- `audit_events` append-only (no update/delete policies; DML revoked).
- Storage: public buckets for brand/product/editorial media; private
  `research-private` bucket staff-only; MIME/size limits configured.
- Secrets: service-role key server-only (`server-only` imports); no
  secrets in DB records; `system_settings.is_secret` marks sensitive keys.
- Admin auth: Supabase SSR, server-validated sessions, safe redirects,
  enumeration-safe errors, permission-based `/admin` guard.

## SPEC-06 additions (implemented)

- **Permission-aware admin shell**: `my_permissions()` RPC (keys only,
  revoked from anon) feeds `visibleNav()`; every page and every server
  action independently re-checks permissions — hidden UI is never the
  only guard.
- **Role-management hardening (0023)**: `admin_grant_role`/
  `admin_revoke_role` require `admin.roles.manage`; `super_admin` targets
  additionally require the caller to be `super_admin`; self grant/revoke
  rejected; the last active `super_admin` cannot be removed by anyone,
  including the service role. All changes audit-logged.
- **Server-action mutations**: Zod-whitelisted fields per action
  (`src/lib/admin/schemas.ts`); status/publication columns remain
  unwritable via table grants — transitions only through audited
  SECURITY DEFINER functions. No bulk-update endpoints.
- **Secret redaction**: `system_settings.is_secret` values are replaced
  server-side before render (`•••••• (secret)`); credentials, API keys
  and service-role material never reach the browser. Financial settings
  require `ai.manage`/`admin.settings.manage`.
- **Admin search**: `/api/admin/search` authenticates, gates each section
  by permission, bounds results (≤8/section), parameterizes `ilike`,
  returns 401 anonymous — no cross-permission leakage.
- **Audit viewer**: read-only, sanitized payloads, append-only table
  (no UPDATE/DELETE policies exist for any role).
- **System health**: live DB checks only; no external paid provider calls
  to render; infrastructure detail limited to elevated permissions.
