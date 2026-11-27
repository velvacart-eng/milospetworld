import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { safeRedirectPath } from "@/lib/validation/schemas";

export interface AdminSession {
  userId: string;
  email: string | null;
  /** Role keys assigned via user_roles (RBAC — never profile metadata). */
  roles: string[];
}

/**
 * Permissions that grant access to the /admin area. Checked via the
 * has_any_permission() SECURITY DEFINER function — the same source of
 * truth as RLS policies. No hardcoded role-name checks for authorization.
 */
const ADMIN_AREA_PERMISSIONS = [
  "admin.roles.manage",
  "admin.users.read",
  "admin.settings.manage",
  "admin.audit.read",
  // SPEC-05A: media staff (editor/reviewer roles) use /admin/media without
  // holding admin.* permissions.
  "media.manage",
  "media.approve",
  "media.generate",
] as const;

/** Returns the authenticated user's admin session, or null. */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: assignments } = await supabase
    .from("user_roles")
    .select("roles(key)")
    .eq("user_id", user.id);

  const roles = (assignments ?? [])
    .map((a) => (a.roles as unknown as { key?: string } | null)?.key)
    .filter((k): k is string => Boolean(k));

  return { userId: user.id, email: user.email ?? null, roles };
}

/** True when the session holds any permission that grants /admin access. */
export async function hasAdminAreaAccess(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const supabase = await createClient();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("has_any_permission", {
    p_keys: [...ADMIN_AREA_PERMISSIONS],
  });
  if (error) return false;
  return data === true;
}

/**
 * Server-side guard for protected admin routes. Redirects unauthenticated
 * users to login (with a safe `next` param) and authenticated users
 * without admin permissions back to login with an error flag.
 */
export async function requireAdminArea(nextPath = "/admin"): Promise<AdminSession> {
  const session = await getAdminSession();
  const loginUrl = `/admin/login?next=${encodeURIComponent(safeRedirectPath(nextPath, "/admin"))}`;

  if (!session) redirect(loginUrl);
  if (!(await hasAdminAreaAccess())) redirect("/admin/login?error=forbidden");
  return session;
}
