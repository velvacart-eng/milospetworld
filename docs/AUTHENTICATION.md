# Authentication — Milo's Pet World Admin (SPEC-03 §22)

Supabase Auth (email + password) via `@supabase/ssr`. No public
registration UI exists; disable sign-ups in the Supabase dashboard
(Authentication → Sign In / Providers → disable "Allow new users to sign
up") — enforcement is server-side, not just hidden UI.

## Routes

| Route | Purpose |
|---|---|
| `/admin/login` | Staff sign-in (`noindex`) |
| `/admin/forgot-password` | Password reset request (enumeration-safe response) |
| `/admin/reset-password` | Completes recovery flow via `updateUser` |
| `/admin` | Protected landing — identity + roles + access status |

## Flow

1. `src/proxy.ts` → `updateSession()` refreshes the auth cookie on every
   request (existing convention, unchanged).
2. `(panel)/layout.tsx` calls `requireAdminArea()`:
   - no session → redirect `/admin/login?next=<safe path>`
   - session without admin permission → redirect `/admin/login?error=forbidden`
3. Permission check uses `rpc('has_any_permission', …)` against
   `admin.*` permissions — the same RBAC source of truth as RLS. Role
   *names* are never trusted for authorization; `user_roles` assignments
   are the only authority.
4. Server actions (`src/app/admin/actions.ts`): `loginAction`,
   `logoutAction`, `forgotPasswordAction`, `resetPasswordAction`.
   Inputs validated with Zod (`emailSchema`, length checks).

## Security properties

- **Safe redirects**: `safeRedirectPath()` only permits same-site `/…`
  paths — `//evil.com`, `https://…`, backslashes all rejected; `next`
  is additionally constrained to `/admin*` after login.
- **Generic errors**: failed login returns "Invalid email or password" —
  no account enumeration. Reset always returns the same message.
- **Session validation**: `supabase.auth.getUser()` (server-validated
  token, not cookie trust). Expired sessions redirect to login.
- **Rate limiting**: Supabase Auth built-in rate limits apply
  (configurable in dashboard). No custom limiter in SPEC-03 — document
  and revisit if brute-force telemetry warrants it.
- **Service role**: `SUPABASE_SERVICE_ROLE_KEY` is server-only
  (`createServiceClient`, `server-only` import); never shipped to the
  browser. Public reads must not use it.
- **No self-privilege**: users cannot insert `user_roles` rows for
  themselves (RLS `with check`) nor call `admin_grant_role` on themselves
  (function raises). Verified by DB tests.

## Configuration

See `docs/SUPABASE_SETUP.md`. Required env: `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server).
Email templates: set the recovery redirect to
`https://<project>/admin/reset-password` (Supabase → Authentication →
Email Templates → Reset Password → Redirect URL allowlist).

## Owner password recovery runbook

If the owner cannot sign in at `/admin/login`:

1. Go to `/admin/forgot-password` and request a reset for the account email.
2. If the form reports a **rate-limit error**, wait ~1 hour (Supabase's
   default email cap is low on the built-in SMTP) and retry once. Repeated
   attempts extend the lockout.
3. If mail never arrives, the durable fix is custom SMTP — the built-in
   Supabase mailer is rate-limited and not for production:
   Supabase Dashboard → Project → **Authentication → Emails → SMTP
   Settings** → enable Custom SMTP with any transactional provider
   (Resend, Postmark, SES, etc.). Sender domain should match
   `milospetworld.com`. No code change is required; `resetPasswordForEmail`
   uses the project SMTP automatically.
4. The recovery email links to `/admin/reset-password`; the page detects a
   missing/expired session and asks for a new link instead of failing on
   submit. Links expire per the project's email OTP expiry setting.
5. Alternative without email: an existing signed-in admin can reset via
   Supabase Dashboard → Authentication → Users → user → "Send password
   recovery" (still email) — there is intentionally **no** password-reset
   bypass in the app; sessions are never minted server-side.
