"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { resolveNextVehicleOdometer } from "@/lib/odometer";
import { findMatchingScheduleIds } from "@/lib/reminders";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, normalizeRecordTitle } from "@/lib/validation";
import { isDocumentCategory, isRecordKind } from "./types";

export type RecordActionState = {
  attempt: number;
  error?: string;
  values?: Record<string, string>;
};

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function numberOrNull(formData: FormData, name: string) {
  const value = text(formData, name);
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : NaN;
}

export async function saveRecordAction(
  prevState: RecordActionState,
  formData: FormData
): Promise<RecordActionState> {
  const editIdRaw = text(formData, "editId");
  const editId = editIdRaw || null;
  const vehicleId = text(formData, "vehicleId");
  const kind = text(formData, "kind");
  const rawTitle = text(formData, "title");
  const title = normalizeRecordTitle(kind, rawTitle);
  const eventDate = text(formData, "eventDate");
  const notes = text(formData, "notes") || null;
  const odometerRaw = text(formData, "odometerKm");
  const amountRaw = text(formData, "amount");
  const litresRaw = text(formData, "fuelLitres");
  const docCategoryRaw = text(formData, "docCategory");
  const expiresAtRaw = text(formData, "expiresAt");
  const odometer = numberOrNull(formData, "odometerKm");
  const amount = numberOrNull(formData, "amount");
  const litres = numberOrNull(formData, "fuelLitres");

  const values = {
    kind,
    title: rawTitle,
    eventDate,
    notes: notes ?? "",
    odometerKm: odometerRaw,
    amount: amountRaw,
    fuelLitres: litresRaw,
    docCategory: docCategoryRaw || "other",
    expiresAt: expiresAtRaw,
  };
  const attempt = prevState.attempt + 1;

  if (!isUuid(vehicleId) || (editId && !isUuid(editId)) || !isRecordKind(kind)) {
    return { attempt, error: "Invalid record request. Reload and try again.", values };
  }
  if (!title || title.length > 120) {
    return { attempt, error: "Enter a title up to 120 characters.", values };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return { attempt, error: "Choose a valid record date.", values };
  }
  if (kind === "document" && expiresAtRaw && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAtRaw)) {
    return { attempt, error: "Choose a valid expiration date.", values };
  }
  if (Number.isNaN(odometer) || Number.isNaN(amount) || Number.isNaN(litres)) {
    return { attempt, error: "Numeric fields must be zero or greater.", values };
  }
  if (kind === "expense" && amount === null) {
    return { attempt, error: "Enter an expense amount in PHP.", values };
  }
  if (kind === "fuel" && amount === null && litres === null) {
    return { attempt, error: "Enter fuel in litres, cost in PHP, or both.", values };
  }

  const { supabase, user } = await requireVerifiedUser(`/vehicles/${vehicleId}`);
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id,odometer_km")
    .eq("id", vehicleId)
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .is("deletion_pending_at", null)
    .maybeSingle();

  if (vehicleError || !vehicle) {
    redirect("/garage?error=unavailable");
  }

  const submittedRecordId = text(formData, "recordId");
  const id = editId ?? (isUuid(submittedRecordId) ? submittedRecordId : randomUUID());
  const record = {
    id,
    owner_id: user.id,
    vehicle_id: vehicleId,
    kind,
    event_date: eventDate,
    title,
    notes,
    odometer_km: odometer !== null ? Math.round(odometer) : null,
    amount_minor: amount === null ? null : Math.round(amount * 100),
    fuel_litres: litres,
  };

  if (editId) {
    const { id: updatedId, owner_id, vehicle_id, kind: recordKind, ...fields } = { ...record, id: editId };
    const { data, error } = await supabase
      .from("records")
      .update(fields)
      .eq("id", updatedId)
      .eq("owner_id", owner_id)
      .eq("vehicle_id", vehicle_id)
      .eq("kind", recordKind)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      return { attempt, error: "Could not save changes to this record. Try again.", values };
    }
  } else {
    const { error } = await supabase.from("records").upsert(record, { onConflict: "id", ignoreDuplicates: true });
    if (error) {
      return { attempt, error: "Could not save the record. Try again.", values };
    }
  }

  // Sync odometer history and advance vehicle odometer if this reading is higher.
  if (record.odometer_km !== null) {
    await supabase.from("odometer_readings").upsert(
      {
        owner_id: user.id,
        vehicle_id: vehicleId,
        record_id: id,
        reading_km: record.odometer_km,
        recorded_at: eventDate,
        source: "record",
      },
      { onConflict: "record_id" }
    );
    const nextOdometer = resolveNextVehicleOdometer(vehicle.odometer_km, record.odometer_km);
    if (nextOdometer !== null && nextOdometer !== vehicle.odometer_km) {
      await supabase
        .from("vehicles")
        .update({ odometer_km: nextOdometer })
        .eq("id", vehicleId)
        .eq("owner_id", user.id)
        .is("archived_at", null)
        .is("deletion_pending_at", null);
    }
  } else if (editId) {
    await supabase.from("odometer_readings").delete().eq("record_id", id).eq("owner_id", user.id);
  }

  // Auto-advance matching maintenance schedules when a maintenance record is saved.
  if (kind === "maintenance") {
    const { data: activeSchedules } = await supabase
      .from("maintenance_schedules")
      .select("id,title,is_active")
      .eq("owner_id", user.id)
      .eq("vehicle_id", vehicleId)
      .eq("is_active", true);
    if (activeSchedules?.length) {
      const matchedIds = findMatchingScheduleIds(activeSchedules, title);
      if (matchedIds.length > 0) {
        const updatePayload: { last_completed_date: string; last_completed_km?: number } = {
          last_completed_date: eventDate,
        };
        if (record.odometer_km !== null) {
          updatePayload.last_completed_km = record.odometer_km;
        }
        await supabase
          .from("maintenance_schedules")
          .update(updatePayload)
          .in("id", matchedIds)
          .eq("owner_id", user.id);
      }
    }
  }

  let metaSaveFailed = false;
  if (kind === "document") {
    const docCategory = isDocumentCategory(docCategoryRaw) ? docCategoryRaw : "other";
    const expiresAt = expiresAtRaw || null;

    if (docCategory !== "other" || expiresAt !== null) {
      const { error: metaError } = await supabase.from("document_metadata").upsert(
        {
          record_id: id,
          owner_id: user.id,
          doc_category: docCategory,
          expires_at: expiresAt,
        },
        { onConflict: "record_id" }
      );
      if (metaError) {
        metaSaveFailed = true;
      }
    } else if (editId) {
      await supabase.from("document_metadata").delete().eq("record_id", id).eq("owner_id", user.id);
    }

    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      const extension = ALLOWED_MIME_TYPES.get(file.type);
      if (!extension || file.size > 5 * 1024 * 1024 || !(await validFileSignature(file, file.type))) {
        redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=file#record-${id}`);
      }

      const { data: existing, error: lookupError } = await supabase
        .from("document_attachments")
        .select("id,object_key,upload_state,mime_type,byte_count")
        .eq("record_id", id)
        .eq("owner_id", user.id)
        .maybeSingle();

      if (lookupError) {
        redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=upload#record-${id}`);
      }
      if (existing?.upload_state === "ready") {
        if (metaSaveFailed) {
    redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=metaerror#record-${id}`);
  }

  redirect(`/vehicles/${encodeURIComponent(vehicleId)}?saved=1`);
      }

      let activeAttachment = existing;
      const targetKey = `${user.id}/${id}/document.${extension}`;
      if (
        activeAttachment &&
        (activeAttachment.mime_type !== file.type ||
          activeAttachment.byte_count !== file.size ||
          activeAttachment.object_key !== targetKey)
      ) {
        await supabase.storage.from("vehicle-documents").remove([activeAttachment.object_key]);
        const { error: deletePendingError } = await supabase
          .from("document_attachments")
          .delete()
          .eq("id", activeAttachment.id)
          .eq("owner_id", user.id);
        if (deletePendingError) {
          redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=upload#record-${id}`);
        }
        activeAttachment = null;
      }

      let attachmentId = activeAttachment?.id;
      const key = activeAttachment?.object_key ?? targetKey;

      if (!activeAttachment) {
        const { data: inserted, error: metadataError } = await supabase
          .from("document_attachments")
          .insert({
            record_id: id,
            owner_id: user.id,
            object_key: key,
            mime_type: file.type,
            byte_count: file.size,
            upload_state: "pending",
          })
          .select("id")
          .single();

        if (metadataError || !inserted) {
          redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=file#record-${id}`);
        }
        attachmentId = inserted.id;
      }

      const { error: uploadError } = await supabase.storage
        .from("vehicle-documents")
        .upload(key, file, { contentType: file.type, upsert: true });

      if (uploadError && uploadError.status !== 409 && uploadError.statusCode !== "409") {
        redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=upload#record-${id}`);
      }

      const { data: markedReady, error: readyError } = attachmentId
        ? await supabase.rpc("mark_document_attachment_ready", { attachment_id: attachmentId })
        : { data: null, error: new Error("Attachment metadata could not be found.") };

      if (readyError || markedReady === false) {
        redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=upload#record-${id}`);
      }
    }
  }

  if (metaSaveFailed) {
    redirect(`/vehicles/${encodeURIComponent(vehicleId)}?error=metaerror#record-${id}`);
  }

  redirect(`/vehicles/${encodeURIComponent(vehicleId)}?saved=1`);
}

export async function deleteRecord(vehicleId: string, recordId: string, formData: FormData) {
  if (!isUuid(vehicleId) || !isUuid(recordId)) redirect("/garage?error=unavailable");
  const timeline = `/vehicles/${encodeURIComponent(vehicleId)}`;
  if (formData.get("confirm") !== "yes") redirect(timeline);

  const { supabase, user } = await requireVerifiedUser(timeline);
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id,odometer_km")
    .eq("id", vehicleId)
    .eq("owner_id", user.id)
    .is("archived_at", null)
    .is("deletion_pending_at", null)
    .maybeSingle();
  if (vehicleError || !vehicle) redirect(`${timeline}?error=delete`);

  const { data: record, error: recordError } = await supabase
    .from("records")
    .select("id")
    .eq("id", recordId)
    .eq("vehicle_id", vehicleId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (recordError || !record) redirect(`${timeline}?error=delete`);

  const { data: attachment, error: attachmentError } = await supabase
    .from("document_attachments")
    .select("object_key")
    .eq("record_id", recordId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (attachmentError) redirect(`${timeline}?error=delete`);

  if (attachment) {
    const { error } = await supabase.storage.from("vehicle-documents").remove([attachment.object_key]);
    if (error) redirect(`${timeline}?error=delete`);
  }

  const { data, error } = await supabase
    .from("records")
    .delete()
    .eq("id", recordId)
    .eq("vehicle_id", vehicleId)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();
  if (error || !data) redirect(`${timeline}?error=delete`);
  redirect(`${timeline}?deleted=1`);
}

async function validFileSignature(file: File, mimeType: string) {
  const bytes = Buffer.from(await file.slice(0, 12).arrayBuffer());
  if (mimeType === "application/pdf") return bytes.subarray(0, 5).toString() === "%PDF-";
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return false;
}
