"use server";

import { redirect } from "next/navigation";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export type ScheduleActionState = {
  attempt: number;
  error?: string;
};

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function createScheduleAction(
  prevState: ScheduleActionState,
  formData: FormData
): Promise<ScheduleActionState> {
  const attempt = prevState.attempt + 1;
  const vehicleId = field(formData, "vehicleId");
  const title = field(formData, "title");
  const intervalKmRaw = field(formData, "intervalKm");
  const intervalMonthsRaw = field(formData, "intervalMonths");
  const lastDate = field(formData, "lastCompletedDate") || null;
  const lastKmRaw = field(formData, "lastCompletedKm");

  const intervalKm = intervalKmRaw ? Number(intervalKmRaw) : null;
  const intervalMonths = intervalMonthsRaw ? Number(intervalMonthsRaw) : null;
  const lastKm = lastKmRaw ? Number(lastKmRaw) : null;

  if (!isUuid(vehicleId)) {
    return { attempt, error: "Choose a valid active vehicle." };
  }
  if (!title || title.length > 120) {
    return { attempt, error: "Enter a schedule title up to 120 characters." };
  }
  if (
    (intervalKm !== null && (!Number.isFinite(intervalKm) || intervalKm <= 0)) ||
    (intervalMonths !== null && (!Number.isFinite(intervalMonths) || intervalMonths <= 0)) ||
    (intervalKm === null && intervalMonths === null)
  ) {
    return { attempt, error: "Provide at least one positive interval (kilometres or months)." };
  }
  if (lastDate && !/^\d{4}-\d{2}-\d{2}$/.test(lastDate)) {
    return { attempt, error: "Choose a valid last-completed date." };
  }
  if (lastKm !== null && (!Number.isFinite(lastKm) || lastKm < 0)) {
    return { attempt, error: "Last-completed odometer must be zero or greater." };
  }

  const { supabase, user } = await requireVerifiedUser("/reminders");
  const { error } = await supabase.from("maintenance_schedules").insert({
    owner_id: user.id,
    vehicle_id: vehicleId,
    title,
    interval_km: intervalKm !== null ? Math.round(intervalKm) : null,
    interval_months: intervalMonths !== null ? Math.round(intervalMonths) : null,
    last_completed_date: lastDate,
    last_completed_km: lastKm !== null ? Math.round(lastKm) : null,
    is_active: true,
  });

  if (error) {
    return { attempt, error: "Could not save schedule. Ensure the latest database migration is applied." };
  }

  redirect("/reminders?saved=1");
}

export async function deleteScheduleAction(formData: FormData) {
  const id = field(formData, "scheduleId");
  if (!isUuid(id)) redirect("/reminders");

  const { supabase, user } = await requireVerifiedUser("/reminders");
  await supabase.from("maintenance_schedules").delete().eq("id", id).eq("owner_id", user.id);
  redirect("/reminders?deleted=1");
}
