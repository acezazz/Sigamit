import { NextResponse, type NextRequest } from "next/server";
import { askCopilotWithAi } from "@/lib/ai";
import type { FinanceRecordInput, FinanceVehicleInput } from "@/lib/finances";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("ai_assistant_enabled")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!prefs?.ai_assistant_enabled) {
    return NextResponse.json(
      { error: "Assistant is disabled in Settings." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const body = (await request.json().catch(() => null)) as { question?: string } | null;
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json(
      { error: "Enter a question." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const [vehiclesRes, recordsRes] = await Promise.all([
    supabase.from("vehicles").select("id,name,type,archived_at").eq("owner_id", user.id),
    supabase
      .from("records")
      .select("id,vehicle_id,kind,event_date,title,amount_minor,fuel_litres,odometer_km")
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false })
      .limit(100),
  ]);

  if (vehiclesRes.error || recordsRes.error) {
    return NextResponse.json(
      { error: "Could not load vehicle history." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const result = await askCopilotWithAi(
    question,
    (vehiclesRes.data ?? []) as FinanceVehicleInput[],
    (recordsRes.data ?? []) as FinanceRecordInput[]
  );

  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}
