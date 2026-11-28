"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { safeRedirectPath } from "@/lib/validation/schemas";
import { emailSchema } from "@/lib/validation/schemas";
import { siteConfig } from "@/config/site";

export interface AuthFormState {
  error?: string;
  message?: string;
}

function supabaseOrError() {
  return createClient();
}

/** Email + password sign-in for the admin area. */
export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) {
    return { error: "Authentication is not configured yet." };
  }
  const email = emailSchema.safeParse(String(formData.get("email") ?? "").trim());
  const password = String(formData.get("password") ?? "");
  if (!email.success) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = await supabaseOrError();
  if (!supabase) return { error: "Authentication is not configured yet." };

  const { error } = await supabase.auth.signInWithPassword({
    email: email.data,
    password,
  });
  if (error) {
    // Generic message — never reveal whether the account exists.
    return { error: "Invalid email or password." };
  }

  const next = safeRedirectPath(String(formData.get("next") ?? ""), "/admin");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

/** Signs out and returns to the login page. */
export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await supabaseOrError();
    await supabase?.auth.signOut();
  }
  redirect("/admin/login");
}

/**
 * Password reset request. Always returns the same message so the endpoint
 * can't be used to enumerate accounts. The recovery link lands on
 * /admin/reset-password (configure the Supabase email template redirect).
 */
export async function forgotPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) {
    return { error: "Authentication is not configured yet." };
  }
  const email = emailSchema.safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { error: "Enter a valid email address." };

  const supabase = await supabaseOrError();
  if (!supabase) return { error: "Authentication is not configured yet." };

  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${siteConfig.url}/admin/reset-password`,
  });
  return { message: "If that email has an account, a reset link is on its way." };
}

/** Completes the recovery flow — requires the recovery session. */
export async function resetPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) {
    return { error: "Authentication is not configured yet." };
  }
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await supabaseOrError();
  if (!supabase) return { error: "Authentication is not configured yet." };

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    return { error: "Your reset session was not found. Request a new reset link." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: `Could not update the password: ${error.message}` };

  redirect("/admin");
}
