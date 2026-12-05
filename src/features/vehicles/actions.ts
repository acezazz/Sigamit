"use server";

import { redirect } from "next/navigation";
import { isValidStockMediaUrl } from "@/lib/vehicle-media";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, localDateIso } from "@/lib/validation";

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
  const plateNumber = field(formData, "plateNumber");
  const vin = field(formData, "vin");
  const fuelType = field(formData, "fuelType");
  const color = field(formData, "color");
  const acquiredAt = field(formData, "acquiredAt");
  const values = { name, type, make, model, year, odometer, plateNumber, vin, fuelType, color, acquiredAt };

  if (!name || name.length > 80) {
    return { ok: false as const, error: "Enter a recognizable vehicle name (up to 80 characters).", values };
  }
  if ([type, make, model].some((item) => item.length > 80)) {
    return { ok: false as const, error: "Vehicle type, make, and model must be 80 characters or fewer.", values };
  }
  if (plateNumber.length > 32 || vin.length > 32 || fuelType.length > 32 || color.length > 40) {
    return { ok: false as const, error: "Vehicle specification fields exceed maximum length.", values };
  }
  if (acquiredAt && !/^\d{4}-\d{2}-\d{2}$/.test(acquiredAt)) {
    return { ok: false as const, error: "Choose a valid acquired date.", values };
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
    basePayload: {
      name,
      type: type || null,
      make: make || null,
      model: model || null,
      year: year ? Number(year) : null,
      odometer_km: odometer ? Number(odometer) : null,
    },
    extendedPayload: {
      plate_number: plateNumber || null,
      vin: vin || null,
      fuel_type: fuelType || null,
      color: color || null,
      acquired_at: acquiredAt || null,
    },
  };
}

const ALLOWED_PHOTO_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

async function validPhotoSignature(file: File, mimeType: string) {
  const bytes = Buffer.from(await file.slice(0, 12).arrayBuffer());
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/webp") {
    return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  }
  return false;
}

async function uploadVehiclePhotoIfPresent(
  supabase: Awaited<ReturnType<typeof requireVerifiedUser>>["supabase"],
  userId: string,
  vehicleId: string,
  formData: FormData
) {
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return;
  const ext = ALLOWED_PHOTO_MIME.get(photo.type);
  if (!ext || photo.size > 5 * 1024 * 1024 || !(await validPhotoSignature(photo, photo.type))) return;
  const key = `${userId}/${vehicleId}/photo.${ext}`;
  const stockPhotoRaw = field(formData, "stockPhotoUrl");
  const stockPhotoUrl = stockPhotoRaw && isValidStockMediaUrl(stockPhotoRaw) ? stockPhotoRaw : null;

  const { error: uploadError } = await supabase.storage
    .from("vehicle-photos")
    .upload(key, photo, { contentType: photo.type, upsert: true });
  if (uploadError) return;
  await supabase
    .from("vehicles")
    .update({ photo_key: key, ...(stockPhotoUrl ? { stock_photo_url: stockPhotoUrl } : {}) })
    .eq("id", vehicleId)
    .eq("owner_id", userId);
}

async function saveStockPhotoIfPresent(
  supabase: Awaited<ReturnType<typeof requireVerifiedUser>>["supabase"],
  userId: string,
  vehicleId: string,
  formData: FormData
) {
  const stockPhotoRaw = field(formData, "stockPhotoUrl");
  if (!stockPhotoRaw || !isValidStockMediaUrl(stockPhotoRaw)) return;
  await supabase
    .from("vehicles")
    .update({ stock_photo_url: stockPhotoRaw })
    .eq("id", vehicleId)
    .eq("owner_id", userId);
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
  let { error } = await supabase
    .from("vehicles")
    .upsert(
      { id, owner_id: user.id, ...validated.basePayload, ...validated.extendedPayload },
      { onConflict: "id", ignoreDuplicates: true }
    );

  if (error) {
    const fallback = await supabase
      .from("vehicles")
      .upsert({ id, owner_id: user.id, ...validated.basePayload }, { onConflict: "id", ignoreDuplicates: true });
    error = fallback.error;
  }

  if (error) {
    return { attempt, error: "Could not save vehicle. Try again.", values: validated.values };
  }

  await saveStockPhotoIfPresent(supabase, user.id, id, formData);
  await uploadVehiclePhotoIfPresent(supabase, user.id, id, formData);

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
  let result = await supabase
    .from("vehicles")
    .update({ ...validated.basePayload, ...validated.extendedPayload })
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .is("deletion_pending_at", null)
    .select("id")
    .maybeSingle();

  if (result.error) {
    result = await supabase
      .from("vehicles")
      .update(validated.basePayload)
      .eq("id", id)
      .eq("owner_id", user.id)
      .is("archived_at", null)
      .is("deletion_pending_at", null)
      .select("id")
      .maybeSingle();
  }

  if (result.error || !result.data) {
    return { attempt, error: "Could not save vehicle details. Try again.", values: validated.values };
  }

  if (validated.basePayload.odometer_km !== null) {
    await supabase.from("odometer_readings").insert({
      owner_id: user.id,
      vehicle_id: id,
      reading_km: validated.basePayload.odometer_km,
      recorded_at: localDateIso(),
      source: "manual",
    });
  }

  await saveStockPhotoIfPresent(supabase, user.id, id, formData);
  await uploadVehiclePhotoIfPresent(supabase, user.id, id, formData);

  redirect(`/vehicles/${encodeURIComponent(id)}?vehicleSaved=1`);
}
