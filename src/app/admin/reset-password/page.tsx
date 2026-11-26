import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold">Choose a new password</h1>
        <p className="mt-1 text-sm text-stone-600">
          Use at least 8 characters. You&apos;ll be signed in automatically.
        </p>
        <ResetPasswordForm />
      </div>
    </main>
  );
}
