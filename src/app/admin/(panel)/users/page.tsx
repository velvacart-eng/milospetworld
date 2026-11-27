import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { PageHeader, DataTable, Td, StatusBadge, AdminSection } from "@/components/admin/page-header";
import { RoleActions } from "./role-actions";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await requireAdminArea("/admin/users");
  const db = await createDbClient();
  if (!db) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Supabase is not configured.</p>;
  }
  const perms = await getPermissions(db);
  const canRead = perms.has("admin.users.read") || perms.has("admin.roles.manage");
  const canManageRoles = perms.has("admin.roles.manage");

  if (!canRead) {
    return (
      <div>
        <PageHeader title="Users & roles" />
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          You do not have permission to view staff users.
        </p>
      </div>
    );
  }

  // Staff users = profiles that hold at least one role.
  const [{ data: assignments }, { data: roles }] = await Promise.all([
    db.from("user_roles").select("user_id, role_id, roles(key, name)"),
    db.from("roles").select("id, key, name, description, is_active, is_system").order("key"),
  ]);

  const { data: profiles } = await db.from("profiles").select("id, display_name, created_at");
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  // Group assignments by user.
  const byUser = new Map<string, { roleKey: string; roleName: string }[]>();
  for (const a of assignments ?? []) {
    const role = a.roles as unknown as { key: string; name: string } | null;
    if (!role) continue;
    const list = byUser.get(a.user_id) ?? [];
    list.push({ roleKey: role.key, roleName: role.name });
    byUser.set(a.user_id, list);
  }

  const users = [...byUser.entries()]
    .map(([userId, userRoles]) => ({
      userId,
      displayName: profileMap.get(userId)?.display_name ?? null,
      roles: userRoles,
    }))
    .sort((a, b) => (a.displayName ?? a.userId).localeCompare(b.displayName ?? b.userId));

  const activeRoles = (roles ?? []).filter((r) => r.is_active);

  return (
    <div>
      <PageHeader
        title="Users & roles"
        description="Staff accounts and role assignments. Role changes go through audited server functions — self-escalation and last-super_admin removal are blocked."
        breadcrumbs={[{ label: "Administration" }]}
      />

      <AdminSection title="Staff users" description={`${users.length} user${users.length === 1 ? "" : "s"} with role assignments.`}>
        <DataTable head={["User", "Roles", "User ID", "Actions"]} empty="No staff users.">
          {users.map((u) => (
            <tr key={u.userId}>
              <Td>
                <span className="font-medium">{u.displayName ?? "—"}</span>
                {u.userId === session.userId && (
                  <span className="ml-2 rounded bg-soft-green px-1.5 py-0.5 text-[10px] font-semibold text-primary">you</span>
                )}
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {u.roles.map((r) => (
                    <StatusBadge key={r.roleKey} status={r.roleKey === "super_admin" ? "critical" : "active"} />
                  ))}
                </div>
                <p className="mt-1 text-xs text-charcoal/50">{u.roles.map((r) => r.roleName).join(", ")}</p>
              </Td>
              <Td className="font-mono text-xs text-charcoal/50">{u.userId.slice(0, 8)}…</Td>
              <Td className="w-64">
                {canManageRoles ? (
                  <RoleActions
                    userId={u.userId}
                    currentRoles={u.roles.map((r) => r.roleKey)}
                    roles={activeRoles.map((r) => ({ key: r.key, name: r.name }))}
                    isSelf={u.userId === session.userId}
                  />
                ) : (
                  <span className="text-xs text-charcoal/40">Read-only</span>
                )}
              </Td>
            </tr>
          ))}
        </DataTable>
      </AdminSection>

      <div className="mt-6">
        <AdminSection title="Role catalog" description="System roles and their permission scope.">
          <DataTable head={["Role", "Key", "System", "Active", "Description"]} empty="No roles.">
            {(roles ?? []).map((r) => (
              <tr key={r.id}>
                <Td className="font-medium">{r.name}</Td>
                <Td className="font-mono text-xs">{r.key}</Td>
                <Td>{r.is_system ? "yes" : "no"}</Td>
                <Td><StatusBadge status={r.is_active ? "active" : "archived"} /></Td>
                <Td className="max-w-96 text-xs text-charcoal/60">{r.description ?? "—"}</Td>
              </tr>
            ))}
          </DataTable>
        </AdminSection>
      </div>
    </div>
  );
}
