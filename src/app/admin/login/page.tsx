import type { Metadata } from "next";
import { safeRedirectPath } from "@/lib/validation/schemas";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeRedirectPath(next, "/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold">Milo&apos;s Pet World Admin</h1>
        <p className="mt-1 text-sm text-stone-600">Staff sign in</p>
        {!isSupabaseConfigured() ? (
          <p className="mt-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Authentication is not configured. Set the Supabase environment
            variables to enable admin sign in.
          </p>
        ) : (
          <LoginForm next={target} forbidden={error === "forbidden"} />
        )}
      </div>
    </main>
  );
}
