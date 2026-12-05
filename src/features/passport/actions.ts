"use server";

import { redirect } from "next/navigation";
import { generatePassportToken, hashPassportToken } from "@/lib/passport";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export type PassportActionState = {
  attempt: number;
  error?: string;
  shareUrl?: string;
};

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function createOwnershipEventAction(
  prevState: PassportActionState,
  formData: FormData
): Promise<PassportActionState> {
  const attempt = prevState.attempt + 1;
  const vehicleId = field(formData, "vehicleId");
  const eventType = field(formData, "eventType");
  const eventDate = field(formData, "eventDate");
  const odometerRaw = field(formData, "odometerKm");
  const amountRaw = field(formData, "amount");
  const notes = field(formData, "notes") || null;

  if (!isUuid(vehicleId) || !["acquired", "transferred", "disposed"].includes(eventType)) {
    return { attempt, error: "Invalid ownership event." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return { attempt, error: "Choose a valid event date." };
  }

  const odometer = odometerRaw ? Number(odometerRaw) : null;
  const amount = amountRaw ? Number(amountRaw) : null;
  if (
    (odometer !== null && (!Number.isFinite(odometer) || odometer < 0)) ||
    (amount !== null && (!Number.isFinite(amount) || amount < 0))
  ) {
    return { attempt, error: "Numeric values must be zero or greater." };
  }

  const { supabase, user } = await requireVerifiedUser(`/vehicles/${vehicleId}/passport`);
  const { error } = await supabase.from("ownership_events").insert({
    owner_id: user.id,
    vehicle_id: vehicleId,
    event_type: eventType,
    event_date: eventDate,
    odometer_km: odometer !== null ? Math.round(odometer) : null,
    amount_minor: amount !== null ? Math.round(amount * 100) : null,
    notes,
  });

  if (error) {
    return { attempt, error: "Could not save ownership event. Ensure migration 0005 is applied." };
  }

  redirect(`/vehicles/${encodeURIComponent(vehicleId)}/passport?saved=1`);
}

export async function createPassportShareAction(
  prevState: PassportActionState,
  formData: FormData
): Promise<PassportActionState> {
  const attempt = prevState.attempt + 1;
  const vehicleId = field(formData, "vehicleId");
  const label = field(formData, "label") || null;
  const includeFinancials = formData.get("includeFinancials") === "yes";
  const expiresDaysRaw = Number(field(formData, "expiresDays") || "30");
  const expiresDays = Number.isFinite(expiresDaysRaw) && expiresDaysRaw > 0 ? Math.min(365, expiresDaysRaw) : 30;

  if (!isUuid(vehicleId)) {
    return { attempt, error: "Invalid vehicle identifier." };
  }

  const { supabase, user } = await requireVerifiedUser(`/vehicles/${vehicleId}/passport`);
  const token = generatePassportToken();
  const tokenHash = hashPassportToken(token);
  const expiresAt = new Date(Date.now() + expiresDays * 86_400_000).toISOString();

  const { error } = await supabase.from("passport_shares").insert({
    owner_id: user.id,
    vehicle_id: vehicleId,
    token_hash: tokenHash,
    label,
    include_financials: includeFinancials,
    expires_at: expiresAt,
  });

  if (error) {
    return { attempt, error: "Could not create share link. Ensure migration 0005 is applied." };
  }

  return {
    attempt,
    shareUrl: `/passport/${token}`,
  };
}

export async function revokePassportShareAction(formData: FormData) {
  const vehicleId = field(formData, "vehicleId");
  const shareId = field(formData, "shareId");
  if (!isUuid(vehicleId) || !isUuid(shareId)) redirect("/garage");

  const { supabase, user } = await requireVerifiedUser(`/vehicles/${vehicleId}/passport`);
  await supabase
    .from("passport_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", shareId)
    .eq("owner_id", user.id);

  redirect(`/vehicles/${encodeURIComponent(vehicleId)}/passport?revoked=1`);
}
