import { NextResponse, type NextRequest } from "next/server";
import { extractReceiptWithAi, isAiProviderConfigured } from "@/lib/ai";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ALLOWED_SCAN_MIME = new Set(["image/jpeg", "image/png", "application/pdf"]);

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email_confirmed_at) {
    return NextResponse.json(
      { error: "Sign in with a verified account to scan receipts." },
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
      { error: "Enable History & AI Assistant in Account settings first." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  if (!isAiProviderConfigured()) {
    return NextResponse.json(
      { error: "Receipt scanning requires GEMINI_API_KEY in the server environment." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Choose a receipt image or PDF to scan." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  if (!ALLOWED_SCAN_MIME.has(file.type) || file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Choose a JPEG, PNG, or PDF up to 5 MB." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extracted = await extractReceiptWithAi(bytes, file.type);
  if (!extracted) {
    return NextResponse.json(
      { error: "Could not read receipt details from that file. Enter fields manually." },
      { status: 422, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  return NextResponse.json(extracted, { headers: { "Cache-Control": "private, no-store" } });
}
