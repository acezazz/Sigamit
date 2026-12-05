import { NextResponse, type NextRequest } from "next/server";
import { generateBuyerSummaryWithAi } from "@/lib/ai";
import { buildSanitizedPassportPayload, type PassportOwnershipEvent, type PassportRecord } from "@/lib/passport";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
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

  const body = (await request.json().catch(() => null)) as { vehicleId?: string } | null;
  const vehicleId = typeof body?.vehicleId === "string" ? body.vehicleId.trim() : "";
  if (!isUuid(vehicleId)) {
    return NextResponse.json(
      { error: "Invalid vehicle identifier." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const [vehicleRes, recordsRes, eventsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("name,type,make,model,year,odometer_km,fuel_type,color")
      .eq("id", vehicleId)
      .eq("owner_id", user.id)
      .maybeSingle(),
    supabase
      .from("records")
      .select("kind,event_date,title,odometer_km,amount_minor")
      .eq("vehicle_id", vehicleId)
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false })
      .limit(100),
    supabase
      .from("ownership_events")
      .select("event_type,event_date,odometer_km")
      .eq("vehicle_id", vehicleId)
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false }),
  ]);

  if (vehicleRes.error || !vehicleRes.data) {
    return NextResponse.json(
      { error: "Vehicle not found." },
      { status: 404, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const payload = buildSanitizedPassportPayload({
    label: null,
    includeFinancials: false,
    vehicle: vehicleRes.data,
    records: (recordsRes.data ?? []) as PassportRecord[],
    ownershipEvents: (eventsRes.data ?? []) as PassportOwnershipEvent[],
  });

  const result = await generateBuyerSummaryWithAi(payload);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}
