import { redirect } from "next/navigation";
import { safeReturnPath } from "@/lib/validation";
import { createSupabaseServerClient } from "./server";

export async function requireVerifiedUser(returnTo?: string) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(returnTo ? `/login?returnTo=${encodeURIComponent(safeReturnPath(returnTo))}` : "/login");
  }
  if (!user.email_confirmed_at) {
    const emailParam = user.email ? `&email=${encodeURIComponent(user.email)}` : "";
    redirect(`/login?error=verify${emailParam}`);
  }
  return { supabase, user };
}
