"use server";

import { redirect } from "next/navigation";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SettingsActionState = {
  attempt: number;
  error?: string;
  success?: string;
  values?: Record<string, string>;
};

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect("/settings?error=logout");
  redirect("/login");
}

export async function updateProfileAction(
  prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const preferredName = String(formData.get("preferredName") ?? "").trim();
  const attempt = prevState.attempt + 1;
  const values = { firstName, preferredName };

  if (!firstName || firstName.length > 80 || preferredName.length > 80) {
    return {
      attempt,
      error: "Enter a first name (1–80 characters). Preferred name may be up to 80 characters.",
      values,
    };
  }

  const { supabase } = await requireVerifiedUser("/settings");
  const { error } = await supabase.auth.updateUser({
    data: {
      first_name: firstName,
      preferred_name: preferredName || null,
    },
  });

  if (error) {
    return { attempt, error: "Could not save profile details. Try again.", values };
  }

  return {
    attempt,
    success: "Profile details updated.",
    values,
  };
}

export async function sendAccountResetAction(prevState: SettingsActionState): Promise<SettingsActionState> {
  const attempt = prevState.attempt + 1;
  const { supabase, user } = await requireVerifiedUser("/settings");

  if (!user.email) {
    return { attempt, error: "No account email is available for password reset." };
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
    redirectTo: new URL("/auth/confirm?next=/reset-password", origin).toString(),
  });

  if (error) {
    return { attempt, error: "Could not send a password reset link right now. Try again shortly." };
  }

  return {
    attempt,
    success: `Password reset link sent to ${user.email}. Check your inbox to choose a new password.`,
  };
}

export async function toggleAiConsentAction(formData: FormData) {
  const enabled = formData.get("aiEnabled") === "yes";
  const { supabase, user } = await requireVerifiedUser("/settings");
  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      ai_assistant_enabled: enabled,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) redirect("/settings?error=prefs");
  redirect("/settings?prefsSaved=1");
}

export async function updatePreferencesAction(formData: FormData) {
  const currencyRaw = String(formData.get("currencyCode") ?? "PHP").trim().toUpperCase();
  const distanceRaw = String(formData.get("distanceUnit") ?? "km").trim();
  const volumeRaw = String(formData.get("volumeUnit") ?? "L").trim();
  const timezoneRaw = String(formData.get("timezone") ?? "Asia/Manila").trim();

  const currencyCode = /^[A-Z]{3,8}$/.test(currencyRaw) ? currencyRaw : "PHP";
  const distanceUnit = distanceRaw === "mi" ? "mi" : "km";
  const volumeUnit = volumeRaw === "gal" ? "gal" : "L";
  const timezone = timezoneRaw.length > 0 && timezoneRaw.length <= 64 ? timezoneRaw : "Asia/Manila";

  const { supabase, user } = await requireVerifiedUser("/settings");
  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      currency_code: currencyCode,
      distance_unit: distanceUnit,
      volume_unit: volumeUnit,
      timezone,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) redirect("/settings?error=prefs");
  redirect("/settings?prefsSaved=1");
}
