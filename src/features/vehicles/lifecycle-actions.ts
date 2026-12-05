"use server";

import { redirect } from "next/navigation";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export async function archiveVehicle(formData: FormData) {
  const id = String(formData.get("vehicleId") ?? "").trim();
  if (!isUuid(id)) redirect("/garage?error=archive");

  const { supabase, user } = await requireVerifiedUser("/garage");
  const { data, error } = await supabase
    .from("vehicles")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .is("deletion_pending_at", null)
    .select("id")
    .maybeSingle();

  if (error || !data) redirect("/garage?error=archive");
  redirect("/garage?archived=1");
}

export async function restoreVehicle(formData: FormData) {
  const id = String(formData.get("vehicleId") ?? "").trim();
  if (!isUuid(id)) redirect("/garage/archived?error=restore");

  const { supabase, user } = await requireVerifiedUser("/garage/archived");
  const { data, error } = await supabase
    .from("vehicles")
    .update({ archived_at: null, deletion_pending_at: null })
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("deletion_pending_at", null)
    .select("id")
    .maybeSingle();

  if (error || !data) redirect("/garage/archived?error=restore");
  redirect("/garage/archived?restored=1");
}

export async function permanentlyDeleteVehicle(formData: FormData) {
  const id = String(formData.get("vehicleId") ?? "").trim();
  if (!isUuid(id)) redirect("/garage/archived?error=unavailable");
  if (formData.get("confirm") !== "DELETE") redirect("/garage/archived?error=confirm");

  const { supabase, user } = await requireVerifiedUser("/garage/archived");
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id")
    .eq("id", id)
    .eq("owner_id", user.id)
    .not("archived_at", "is", null)
    .maybeSingle();

  if (vehicleError || !vehicle) redirect("/garage/archived?error=unavailable");

  const { error: pendingError } = await supabase
    .from("vehicles")
    .update({ deletion_pending_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", user.id)
    .not("archived_at", "is", null);

  if (pendingError) redirect("/garage/archived?error=delete");

  const { data: attachments, error: attachmentError } = await supabase
    .from("document_attachments")
    .select("object_key,records!inner(vehicle_id)")
    .eq("owner_id", user.id)
    .eq("records.vehicle_id", id);

  if (attachmentError) redirect("/garage/archived?error=delete");

  const keys = (attachments ?? []).map((item) => item.object_key);
  if (keys.length) {
    const { error } = await supabase.storage.from("vehicle-documents").remove(keys);
    if (error) redirect("/garage/archived?error=delete");
  }

  const { error } = await supabase.from("vehicles").delete().eq("id", id).eq("owner_id", user.id);
  if (error) redirect("/garage/archived?error=delete");
  redirect("/garage/archived?deleted=1");
}
