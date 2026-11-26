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
| RBAC enforcement            | SPEC-06    | Admin routes + server actions must check role server-side, never trust client claims                                                                  |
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
