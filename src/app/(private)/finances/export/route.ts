import { NextResponse, type NextRequest } from "next/server";
import { recordTitle } from "@/features/records/types";
import { buildFinancesCsv, normalizeFinanceRange, rangeCutoffIso } from "@/lib/finances";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, localDateIso } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { supabase, user } = await requireVerifiedUser("/finances");
  const { searchParams } = request.nextUrl;
  const requestedVehicle = searchParams.get("vehicle");
  const vehicleId = requestedVehicle && isUuid(requestedVehicle) ? requestedVehicle : null;
  const range = normalizeFinanceRange(searchParams.get("range") ?? undefined);
  const todayIso = localDateIso();
  const cutoff = rangeCutoffIso(range, todayIso);

  const [vehiclesRes, recordsRes] = await Promise.all([
    supabase.from("vehicles").select("id,name").eq("owner_id", user.id),
    (() => {
      let query = supabase
        .from("records")
        .select("vehicle_id,kind,event_date,title,odometer_km,fuel_litres,amount_minor,notes")
        .eq("owner_id", user.id)
        .order("event_date", { ascending: false })
        .order("id", { ascending: false });
      if (vehicleId) query = query.eq("vehicle_id", vehicleId);
      if (cutoff) query = query.gte("event_date", cutoff);
      return query;
    })(),
  ]);

  if (vehiclesRes.error || recordsRes.error) {
    return new NextResponse("Could not generate export.", {
      status: 500,
      headers: { "Cache-Control": "private, no-store" },
    });
  }

  const vehicleNames = new Map((vehiclesRes.data ?? []).map((v) => [v.id, v.name]));
  const csvRows = (recordsRes.data ?? []).map((r) => ({
    eventDate: r.event_date,
    vehicleName: vehicleNames.get(r.vehicle_id) ?? "Vehicle",
    kind: r.kind,
    title: recordTitle({ kind: r.kind, title: r.title }),
    odometerKm: r.odometer_km,
    fuelLitres: r.fuel_litres,
    amountPhp: r.amount_minor != null ? (r.amount_minor / 100).toFixed(2) : "",
    notes: r.notes,
  }));

  const csv = buildFinancesCsv(csvRows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sigamit-finances-${todayIso}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
