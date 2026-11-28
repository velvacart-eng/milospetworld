import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "./forgot-form";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const linkError =
    error === "link" || error === "session"
      ? "That reset link is invalid or has expired. Request a new one below."
      : null;
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold">Reset your password</h1>
        {linkError && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {linkError}
          </p>
        )}
        <p className="mt-1 text-sm text-stone-600">
          We&apos;ll email you a secure reset link.
        </p>
        <ForgotPasswordForm />
        <p className="mt-4 text-center text-sm">
          <Link href="/admin/login" className="text-emerald-700 underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
