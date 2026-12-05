"use server";

import { redirect } from "next/navigation";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export type VehicleActionState = {
  attempt: number;
  error?: string;
  values?: Record<string, string>;
};

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function validateVehicleFields(formData: FormData) {
  const name = field(formData, "name");
  const type = field(formData, "type");
  const make = field(formData, "make");
  const model = field(formData, "model");
  const year = field(formData, "year");
  const odometer = field(formData, "odometer");
  const values = { name, type, make, model, year, odometer };

  if (!name || name.length > 80) {
    return { ok: false as const, error: "Enter a recognizable vehicle name (up to 80 characters).", values };
  }
  if ([type, make, model].some((item) => item.length > 80)) {
    return { ok: false as const, error: "Vehicle type, make, and model must be 80 characters or fewer.", values };
  }
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1886 || Number(year) > 2200)) {
    return { ok: false as const, error: "Enter a 4-digit model year between 1886 and 2200.", values };
  }
  if (odometer && (!/^\d+$/.test(odometer) || Number(odometer) > 2147483647)) {
    return { ok: false as const, error: "Enter a whole-number odometer reading in kilometres.", values };
  }

  return {
    ok: true as const,
    values,
    payload: {
      name,
      type: type || null,
      make: make || null,
      model: model || null,
      year: year ? Number(year) : null,
      odometer_km: odometer ? Number(odometer) : null,
    },
  };
}

export async function createVehicleAction(
  prevState: VehicleActionState,
  formData: FormData
): Promise<VehicleActionState> {
  const id = field(formData, "id");
  const additional = formData.get("additional") === "yes";
  const validated = validateVehicleFields(formData);
  const attempt = prevState.attempt + 1;

  if (!isUuid(id)) {
    return { attempt, error: "Invalid vehicle identifier. Reload the page and try again.", values: validated.values };
  }
  if (!validated.ok) {
    return { attempt, error: validated.error, values: validated.values };
  }

  const { supabase, user } = await requireVerifiedUser(additional ? "/garage" : "/onboarding");
  const { error } = await supabase
    .from("vehicles")
    .upsert({ id, owner_id: user.id, ...validated.payload }, { onConflict: "id", ignoreDuplicates: true });

  if (error) {
    return { attempt, error: "Could not save vehicle. Try again.", values: validated.values };
  }

  redirect(additional ? "/garage?created=1" : `/vehicles/${id}?setup=1&add=maintenance`);
}

export async function updateVehicleAction(
  prevState: VehicleActionState,
  formData: FormData
): Promise<VehicleActionState> {
  const id = field(formData, "vehicleId");
  const validated = validateVehicleFields(formData);
  const attempt = prevState.attempt + 1;

  if (!isUuid(id)) {
    return { attempt, error: "Vehicle could not be identified.", values: validated.values };
  }
  if (!validated.ok) {
    return { attempt, error: validated.error, values: validated.values };
  }

  const { supabase, user } = await requireVerifiedUser(`/vehicles/${id}`);
  const result = await supabase
    .from("vehicles")
    .update(validated.payload)
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .is("deletion_pending_at", null)
    .select("id")
    .maybeSingle();

  if (result.error || !result.data) {
    return { attempt, error: "Could not save vehicle details. Try again.", values: validated.values };
  }

  redirect(`/vehicles/${encodeURIComponent(id)}?vehicleSaved=1`);
}
