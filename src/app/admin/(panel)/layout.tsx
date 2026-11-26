import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminArea } from "@/lib/admin/auth";
import { logoutAction } from "../actions";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminArea("/admin");

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-sm font-bold">Milo&apos;s Pet World — Admin</p>
            <p className="text-xs text-stone-500">
              {session.email ?? session.userId}
              {session.roles.length > 0 && ` · ${session.roles.join(", ")}`}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-stone-600 hover:underline">View site</Link>
            <form action={logoutAction}>
              <button type="submit" className="text-stone-600 hover:underline">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
