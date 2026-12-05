import { answerVehicleQuestion, buildSanitizedAiContext } from "./insights";
import type { FinanceRecordInput, FinanceVehicleInput } from "./finances";
import { buildDeterministicBuyerSummary, type PassportPayload } from "./passport";

export type ExtractedReceiptData = {
  kind: "maintenance" | "fuel" | "expense" | "document";
  title: string;
  eventDate: string | null;
  amountPhp: string | null;
  fuelLitres: string | null;
  odometerKm: string | null;
  notes: string | null;
  source: "ai" | "unavailable";
};

function geminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

export function isAiProviderConfigured(): boolean {
  return Boolean(geminiKey());
}

async function callGemini(parts: Record<string, unknown>[], jsonMode = false): Promise<string | null> {
  const key = geminiKey();
  if (!key) return null;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
    generationConfig: jsonMode
      ? { responseMimeType: "application/json", temperature: 0.1 }
      : { temperature: 0.3, maxOutputTokens: 500 },
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
  } catch {
    return null;
  }
}

/**
 * Extracts structured vehicle record fields from a receipt, invoice, or odometer photo.
 */
export async function extractReceiptWithAi(
  bytes: Buffer,
  mimeType: string
): Promise<ExtractedReceiptData | null> {
  const prompt = `Extract vehicle log details from this receipt, invoice, or odometer photo.
Return strict JSON with keys:
- kind: one of "maintenance", "fuel", "expense", "document"
- title: short label (e.g., "Shell V-Power", "Engine oil change", "Parking", "LTO OR/CR")
- eventDate: YYYY-MM-DD or null
- amountPhp: decimal string without currency symbol (e.g., "1450.00") or null
- fuelLitres: decimal string (e.g., "24.50") or null
- odometerKm: whole integer string (e.g., "42850") or null
- notes: brief shop/item summary up to 160 chars or null`;

  const raw = await callGemini(
    [
      { text: prompt },
      {
        inlineData: {
          mimeType,
          data: bytes.toString("base64"),
        },
      },
    ],
    true
  );

  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawKind = String(parsed.kind ?? "expense");
    const kind =
      rawKind === "maintenance" || rawKind === "fuel" || rawKind === "expense" || rawKind === "document"
        ? rawKind
        : "expense";
    const title = String(parsed.title ?? "").trim().slice(0, 120) || "Scanned receipt";
    const eventDate =
      typeof parsed.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.eventDate)
        ? parsed.eventDate
        : null;
    const amountNum = parsed.amountPhp != null ? Number(parsed.amountPhp) : NaN;
    const amountPhp = Number.isFinite(amountNum) && amountNum >= 0 ? amountNum.toFixed(2) : null;
    const litresNum = parsed.fuelLitres != null ? Number(parsed.fuelLitres) : NaN;
    const fuelLitres = Number.isFinite(litresNum) && litresNum >= 0 ? litresNum.toFixed(2) : null;
    const odoNum = parsed.odometerKm != null ? Number(parsed.odometerKm) : NaN;
    const odometerKm = Number.isFinite(odoNum) && odoNum >= 0 ? String(Math.round(odoNum)) : null;
    const notes = typeof parsed.notes === "string" ? parsed.notes.trim().slice(0, 200) || null : null;

    return { kind, title, eventDate, amountPhp, fuelLitres, odometerKm, notes, source: "ai" };
  } catch {
    return null;
  }
}

/**
 * Answers an owner question using Gemini grounded in sanitized vehicle history,
 * with automatic deterministic fallback when no API key is set or the API fails.
 */
export async function askCopilotWithAi(
  question: string,
  vehicles: FinanceVehicleInput[],
  records: FinanceRecordInput[]
): Promise<{ answer: string; mode: "ai" | "deterministic" }> {
  const ctx = buildSanitizedAiContext(vehicles, records);
  const prompt = `You are Sigamit Garage Copilot. Answer the owner's question concisely using ONLY the verified vehicle facts below.
Never diagnose mechanical faults as confirmed fact; recommend a qualified mechanic for physical inspections.
Vehicles: ${ctx.vehicleNames.join(", ") || "None"}
Total records: ${ctx.recordCount}
Recent facts:
${ctx.recentFacts.join("\n")}

Question: ${question.trim().slice(0, 400)}`;

  const aiAnswer = await callGemini([{ text: prompt }], false);
  if (aiAnswer) {
    return { answer: aiAnswer, mode: "ai" };
  }
  return {
    answer: answerVehicleQuestion(question, vehicles, records),
    mode: "deterministic",
  };
}

export async function generateBuyerSummaryWithAi(
  passport: PassportPayload
): Promise<{ summary: string; mode: "ai" | "deterministic" }> {
  const fallback = buildDeterministicBuyerSummary(passport);
  const recent = passport.records
    .slice(0, 20)
    .map((r) => `${r.event_date}: [${r.kind}] ${r.title}${r.odometer_km !== null ? ` (${r.odometer_km} km)` : ""}`)
    .join("\n");

  const prompt = `Write a concise, trustworthy 3-sentence pre-sale vehicle history summary for a prospective buyer based ONLY on these verified records. Do not invent condition claims.
Vehicle: ${passport.vehicle.name} (${[passport.vehicle.year, passport.vehicle.make, passport.vehicle.model, passport.vehicle.fuel_type, passport.vehicle.color].filter(Boolean).join(" ")})
Current odometer: ${passport.vehicle.odometer_km ?? "Not recorded"} km
Recent records:
${recent || "No public records yet."}`;

  const aiText = await callGemini([{ text: prompt }], false);
  if (aiText) {
    return { summary: aiText, mode: "ai" };
  }
  return { summary: fallback, mode: "deterministic" };
}
