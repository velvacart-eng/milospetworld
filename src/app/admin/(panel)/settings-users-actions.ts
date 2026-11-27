"use server";

import { revalidatePath } from "next/cache";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { roleActionSchema, settingUpdateSchema, flagUpdateSchema } from "@/lib/admin/schemas";
import type { ProductActionState } from "./products/actions";

async function dbOrError() {
  const db = await createDbClient();
  if (!db) return { db: null, error: "Database is not configured." } as const;
  return { db, error: null } as const;
}

// ------------------------------------------------------------------
// Role grant/revoke — delegates to audited SECURITY DEFINER functions
// which enforce admin.roles.manage, self-escalation and last-super_admin
// protections (migration 0023).
// ------------------------------------------------------------------
export async function grantRoleAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const parsed = roleActionSchema.safeParse({
    user_id: formData.get("user_id"),
    role_key: formData.get("role_key"),
  });
  if (!parsed.success) return { error: "Invalid role assignment." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("admin_grant_role" as never, {
    p_user_id: parsed.data.user_id,
    p_role_key: parsed.data.role_key,
  } as never);
  if (rpcErr) return { error: rpcErr.message };
  revalidatePath("/admin/users");
  return { message: `Role "${parsed.data.role_key}" granted.` };
}

export async function revokeRoleAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const parsed = roleActionSchema.safeParse({
    user_id: formData.get("user_id"),
    role_key: formData.get("role_key"),
  });
  if (!parsed.success) return { error: "Invalid role revocation." };
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const { error: rpcErr } = await db.rpc("admin_revoke_role" as never, {
    p_user_id: parsed.data.user_id,
    p_role_key: parsed.data.role_key,
  } as never);
  if (rpcErr) return { error: rpcErr.message };
  revalidatePath("/admin/users");
  return { message: `Role "${parsed.data.role_key}" revoked.` };
}

// ------------------------------------------------------------------
// System settings & feature flags (admin.settings.manage)
// ------------------------------------------------------------------
export async function updateSettingAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("admin.settings.manage")) {
    return { error: "You do not have admin.settings.manage permission." };
  }
  const parsed = settingUpdateSchema.safeParse({
    key: formData.get("key"),
    value: formData.get("value"),
  });
  if (!parsed.success) return { error: "Invalid setting." };

  // Preserve secret-ness: never allow flipping is_secret via this form,
  // and never echo secret values back. Upsert by key.
  const { data: existing } = await db
    .from("system_settings")
    .select("is_secret")
    .eq("key", parsed.data.key)
    .maybeSingle();
  if (existing?.is_secret) {
    return { error: "Secret settings cannot be edited here — use the deployment secret store." };
  }

  const { error: upErr } = await db.from("system_settings").upsert(
    {
      key: parsed.data.key,
      value: parsed.data.value,
      description: null,
      is_secret: false,
    },
    { onConflict: "key" },
  );
  if (upErr) return { error: upErr.message };
  revalidatePath("/admin/settings");
  return { message: "Setting saved." };
}

export async function toggleFlagAction(
  _prev: ProductActionState,
  formData: FormData,
): Promise<ProductActionState> {
  const { db, error } = await dbOrError();
  if (!db) return { error };
  const perms = await getPermissions(db);
  if (!perms.has("admin.settings.manage")) {
    return { error: "You do not have admin.settings.manage permission." };
  }
  const parsed = flagUpdateSchema.safeParse({
    key: formData.get("key"),
    enabled: formData.get("enabled") === "true",
  });
  if (!parsed.success) return { error: "Invalid flag update." };

  const { error: upErr } = await db
    .from("feature_flags")
    .update({ enabled: parsed.data.enabled })
    .eq("key", parsed.data.key);
  if (upErr) return { error: upErr.message };
  revalidatePath("/admin/settings");
  return { message: `Flag "${parsed.data.key}" ${parsed.data.enabled ? "enabled" : "disabled"}.` };
}
