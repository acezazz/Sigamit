import { NextResponse, type NextRequest } from "next/server";
import { searchPixabayPhotos } from "@/lib/pixabay";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { lookupVehicleAndPhotos } from "@/lib/vehicle-media";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email_confirmed_at) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!query) {
    return NextResponse.json(
      { specs: {}, photos: [] },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const result = await lookupVehicleAndPhotos(query);
  let photos = result.photos;
  if (photos.length === 0) {
    const fallbackVehicleKind =
      result.specs.type === "Motorcycle"
        ? "motorcycle"
        : result.specs.type === "Truck"
          ? "truck"
          : "car";
    const pxQuery =
      result.specs.photoQuery?.trim() ||
      [result.specs.make, result.specs.model, fallbackVehicleKind]
        .filter(Boolean)
        .join(" ") ||
      query;
    const px = await searchPixabayPhotos(pxQuery, 6 - photos.length);
    photos = [
      ...photos,
      ...px.map((p) => ({
        id: `px-${p.id}`,
        previewUrl: p.previewUrl,
        fullUrl: p.webformatUrl,
        label: p.tags,
        source: "pixabay" as const,
      })),
    ];
  }

  return NextResponse.json({ specs: result.specs, photos }, { headers: { "Cache-Control": "private, no-store" } });
}
