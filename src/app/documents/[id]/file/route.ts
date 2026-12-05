import { NextResponse, type NextRequest } from "next/server";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, sanitizeDownloadFilename } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const { supabase, user } = await requireVerifiedUser();
  const { data: attachment } = await supabase
    .from("document_attachments")
    .select("object_key,mime_type,records!inner(title,vehicles!inner(deletion_pending_at))")
    .eq("record_id", id)
    .eq("owner_id", user.id)
    .eq("upload_state", "ready")
    .is("records.vehicles.deletion_pending_at", null)
    .maybeSingle();

  if (!attachment) {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const { data: file, error } = await supabase.storage.from("vehicle-documents").download(attachment.object_key);
  if (error || !file) {
    return new NextResponse("File unavailable", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const joined = attachment.records as unknown as { title?: string } | { title?: string }[] | null;
  const recordTitle = Array.isArray(joined) ? joined[0]?.title : joined?.title;
  const filename = sanitizeDownloadFilename(recordTitle ?? "vehicle-document", attachment.mime_type);

  return new NextResponse(file, {
    headers: {
      "Content-Type": attachment.mime_type,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
