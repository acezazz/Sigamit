import { NextResponse, type NextRequest } from "next/server";
import { searchPixabayPhotos } from "@/lib/pixabay";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  const query = request.nextUrl.searchParams.get("q") ?? "car";
  const photos = await searchPixabayPhotos(query, 6);
  return NextResponse.json({ photos }, { headers: { "Cache-Control": "private, no-store" } });
}
