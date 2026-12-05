"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeReturnPath } from "@/lib/validation";

export type AuthFormState = {
  attempt: number;
  error?: string;
  code?: string;
  success?: string;
  values?: Record<string, string>;
};

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function siteOrigin() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function signUpAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const firstName = field(formData, "firstName");
  const preferredName = field(formData, "preferredName");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const values = { firstName, preferredName, email };
  const attempt = prevState.attempt + 1;

  if (!firstName || firstName.length > 80 || preferredName.length > 80 || !email.includes("@") || password.length < 8) {
    return {
      attempt,
      error: "Enter your first name, a valid email address, and a password with at least 8 characters.",
      values,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: new URL("/auth/confirm", siteOrigin()).toString(),
      data: { first_name: firstName, preferred_name: preferredName || null },
    },
  });
  if (error) {
    return {
      attempt,
      error: "We couldn’t create your account with those details. Check your email or try signing in.",
      values,
    };
  }
  redirect(`/check-email?email=${encodeURIComponent(email)}`);
}

export async function signInAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const returnTo = safeReturnPath(field(formData, "returnTo"));
  const values = { email, returnTo };
  const attempt = prevState.attempt + 1;

  if (!email || !password) {
    return { attempt, error: "Enter your email address and password.", values };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { attempt, error: "We couldn’t sign you in with those details.", values };
  }

  const { data } = await supabase.auth.getUser();
  if (!data.user?.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    return {
      attempt,
      code: "verify",
      error: "Verify your email first. Check your inbox or request a fresh confirmation link below.",
      values,
    };
  }

  redirect(returnTo);
}

export async function resendVerificationAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = field(formData, "email");
  const attempt = prevState.attempt + 1;
  if (!email || !email.includes("@")) {
    return { attempt, error: "Enter the email address you used to register.", values: { email } };
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: new URL("/auth/confirm", siteOrigin()).toString(),
    },
  });

  return {
    attempt,
    success: "If an unverified account matches that address, we sent a fresh confirmation link.",
    values: { email },
  };
}

export async function requestPasswordResetAction(
  prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = field(formData, "email");
  const attempt = prevState.attempt + 1;
  if (!email || !email.includes("@")) {
    return { attempt, error: "Enter a valid account email address.", values: { email } };
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/auth/confirm?next=/reset-password", siteOrigin()).toString(),
  });
  redirect(`/check-email?flow=reset&email=${encodeURIComponent(email)}`);
}

export async function updatePasswordAction(prevState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const attempt = prevState.attempt + 1;

  if (password.length < 8) {
    return { attempt, error: "Use at least 8 characters for your new password." };
  }
  if (password !== confirmPassword) {
    return { attempt, error: "Passwords do not match. Enter the same password in both fields." };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/forgot-password?error=expired");
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { attempt, error: "Could not save your new password. Request a fresh link and try again." };
  }

  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?changed=1");
}
