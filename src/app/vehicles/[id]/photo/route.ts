import { NextResponse, type NextRequest } from "next/server";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const { supabase, user } = await requireVerifiedUser();
  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("photo_key")
    .eq("id", id)
    .eq("owner_id", user.id)
    .is("deletion_pending_at", null)
    .maybeSingle();

  if (!vehicle?.photo_key) {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const { data: file, error } = await supabase.storage.from("vehicle-photos").download(vehicle.photo_key);
  if (error || !file) {
    return new NextResponse("File unavailable", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const ext = vehicle.photo_key.split(".").pop()?.toLowerCase() ?? "jpg";
  const mime = EXT_MIME[ext] ?? "image/jpeg";

  return new NextResponse(file, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
