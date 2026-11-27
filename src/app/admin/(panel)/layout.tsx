import type { Metadata } from "next";
import { requireAdminArea } from "@/lib/admin/auth";
import { createDbClient } from "@/lib/db/client";
import { getPermissions } from "@/lib/admin/permissions";
import { visibleNav } from "@/lib/admin/nav";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminArea("/admin");

  // Permission-aware nav. Falls back to an empty permission set when the
  // DB is unreachable — pages re-check permissions server-side regardless.
  let perms = new Set<string>();
  const db = await createDbClient();
  if (db) perms = await getPermissions(db);

  return (
    <AdminShell
      groups={visibleNav(perms)}
      email={session.email}
      roles={session.roles}
    >
      {children}
    </AdminShell>
  );
}
