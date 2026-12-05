import type { FinanceRecordInput, FinanceVehicleInput } from "./finances";

function computeQuickFuelSegments(records: FinanceRecordInput[]) {
  const byVehicle = new Map<string, FinanceRecordInput[]>();
  for (const r of records) {
    if (r.kind !== "fuel" || r.odometer_km === null) continue;
    const list = byVehicle.get(r.vehicle_id) ?? [];
    list.push(r);
    byVehicle.set(r.vehicle_id, list);
  }
  const segments: { eventDate: string; distanceKm: number; fuelLitres: number; kmPerLitre: number }[] = [];
  let totalDistanceKm = 0;
  let totalLitres = 0;
  for (const list of byVehicle.values()) {
    const sorted = [...list].sort(
      (a, b) => a.event_date.localeCompare(b.event_date) || (a.odometer_km ?? 0) - (b.odometer_km ?? 0)
    );
    let prevOdo: number | null = null;
    for (const curr of sorted) {
      if (curr.odometer_km === null) continue;
      if (prevOdo !== null && curr.fuel_litres !== null && curr.fuel_litres > 0) {
        const delta = curr.odometer_km - prevOdo;
        if (delta > 0) {
          segments.push({
            eventDate: curr.event_date,
            distanceKm: delta,
            fuelLitres: curr.fuel_litres,
            kmPerLitre: delta / curr.fuel_litres,
          });
          totalDistanceKm += delta;
          totalLitres += curr.fuel_litres;
        }
      }
      prevOdo = curr.odometer_km;
    }
  }
  segments.sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  return {
    segments,
    totalDistanceKm,
    avgKmPerLitre: totalDistanceKm > 0 && totalLitres > 0 ? totalDistanceKm / totalLitres : null,
    avgLitresPer100Km: totalDistanceKm > 0 && totalLitres > 0 ? (totalLitres / totalDistanceKm) * 100 : null,
  };
}

function formatAmount(amountMinor: number): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(amountMinor / 100);
}

function formatDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function recordTitle(record: { kind: string; title: string }): string {
  const trimmed = record.title.trim();
  if (trimmed) return trimmed;
  return record.kind === "fuel" ? "Fuel fill-up" : "Record";
}

export type AnalyticalInsight = {
  id: string;
  severity: "info" | "warning" | "positive";
  title: string;
  detail: string;
};

export type FleetInsightsResult = {
  insights: AnalyticalInsight[];
  projectedAnnualSpendMinor: number | null;
  activeMonthsCount: number;
};

/**
 * Layer 2 Analytical Engine: computes spending trends, anomalies, and TCO projections
 * purely from verified database records without AI.
 */
export function computeFleetInsights(
  vehicles: FinanceVehicleInput[],
  records: FinanceRecordInput[]
): FleetInsightsResult {
  const insights: AnalyticalInsight[] = [];
  const monthTotals = new Map<string, number>();

  for (const r of records) {
    if (r.amount_minor !== null && r.amount_minor > 0) {
      const month = r.event_date.slice(0, 7);
      monthTotals.set(month, (monthTotals.get(month) ?? 0) + r.amount_minor);
    }
  }

  const sortedMonths = [...monthTotals.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const activeMonthsCount = sortedMonths.length;

  let projectedAnnualSpendMinor: number | null = null;
  if (activeMonthsCount >= 2) {
    const total = sortedMonths.reduce((sum, [, v]) => sum + v, 0);
    const avgMonthly = total / activeMonthsCount;
    projectedAnnualSpendMinor = Math.round(avgMonthly * 12);
  }

  if (activeMonthsCount >= 3) {
    const [, latestSpend] = sortedMonths[sortedMonths.length - 1];
    const prior = sortedMonths.slice(0, -1);
    const priorAvg = prior.reduce((sum, [, v]) => sum + v, 0) / prior.length;
    if (priorAvg > 0 && latestSpend > priorAvg * 1.75) {
      insights.push({
        id: "spend-spike",
        severity: "warning",
        title: "Elevated recent monthly spend",
        detail: `Latest month (${formatAmount(latestSpend)}) is ${(latestSpend / priorAvg).toFixed(1)}× your prior monthly average (${formatAmount(Math.round(priorAvg))}).`,
      });
    }
  }

  const econ = computeQuickFuelSegments(records);
  if (econ.segments.length >= 4) {
    const recentAvg =
      econ.segments.slice(0, 2).reduce((s, seg) => s + seg.kmPerLitre, 0) / 2;
    const earlier = econ.segments.slice(2);
    const earlierAvg =
      earlier.reduce((s, seg) => s + seg.kmPerLitre, 0) / earlier.length;
    const pctDelta = ((recentAvg - earlierAvg) / earlierAvg) * 100;
    if (Math.abs(pctDelta) >= 8) {
      insights.push({
        id: "fuel-trend",
        severity: pctDelta > 0 ? "positive" : "warning",
        title: pctDelta > 0 ? "Fuel economy improved" : "Fuel economy dipped",
        detail: `Recent fill-ups averaged ${recentAvg.toFixed(1)} km/L vs ${earlierAvg.toFixed(1)} km/L earlier (${pctDelta > 0 ? "+" : ""}${pctDelta.toFixed(0)}%).`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      id: "baseline",
      severity: "info",
      title: vehicles.length > 0 ? "Steady ownership baseline" : "Waiting for more logs",
      detail:
        activeMonthsCount >= 2
          ? "No unusual cost spikes or fuel efficiency drops detected across your recorded history."
          : "Log expenses or fuel across at least 2–3 months to unlock trend and anomaly detection.",
    });
  }

  return {
    insights,
    projectedAnnualSpendMinor,
    activeMonthsCount,
  };
}

export type SanitizedAiContext = {
  vehicleNames: string[];
  recordCount: number;
  recentFacts: string[];
};

/**
 * Layer 3 Privacy Filter: strips PII, VIN, plate numbers, and free-form notes before
 * any context is passed to an assistant.
 */
export function buildSanitizedAiContext(
  vehicles: FinanceVehicleInput[],
  records: FinanceRecordInput[]
): SanitizedAiContext {
  const vehicleNames = vehicles.map((v) => v.name);
  const vehicleById = new Map(vehicles.map((v) => [v.id, v.name]));
  const recentFacts = records.slice(0, 25).map((r) => {
    const vName = vehicleById.get(r.vehicle_id) ?? "Vehicle";
    const cost = r.amount_minor !== null ? ` · ${formatAmount(r.amount_minor)}` : "";
    const odo = r.odometer_km !== null ? ` · ${r.odometer_km} km` : "";
    return `[${r.event_date}] ${vName} (${r.kind}): ${recordTitle({ kind: r.kind, title: r.title })}${odo}${cost}`;
  });
  return {
    vehicleNames,
    recordCount: records.length,
    recentFacts,
  };
}

/**
 * Context-grounded deterministic Q&A over recorded vehicle logs.
 */
export function answerVehicleQuestion(
  question: string,
  vehicles: FinanceVehicleInput[],
  records: FinanceRecordInput[]
): string {
  const q = question.trim().toLowerCase();
  if (!q) return "Ask a question about your maintenance, fuel economy, spending, or documents.";
  if (records.length === 0) return "No records are logged yet. Add a record first to query your vehicle history.";

  const sorted = [...records].sort((a, b) => b.event_date.localeCompare(a.event_date));
  const vehicleById = new Map(vehicles.map((v) => [v.id, v.name]));

  if (/fuel|economy|km\/l|mileage|litre/.test(q)) {
    const econ = computeQuickFuelSegments(records);
    if (econ.avgKmPerLitre !== null) {
      return `Across ${econ.segments.length} measured fill-up segments (${econ.totalDistanceKm.toLocaleString("en-PH")} km), your average fuel economy is ${econ.avgKmPerLitre.toFixed(1)} km/L (${econ.avgLitresPer100Km?.toFixed(1)} L/100km).`;
    }
    return "At least two odometer-tagged fuel fill-ups are needed to calculate fuel economy.";
  }

  if (/spend|cost|total|much|expense/.test(q)) {
    const total = records.reduce((s, r) => s + (r.amount_minor ?? 0), 0);
    return `Your total recorded spend across ${vehicles.length} ${vehicles.length === 1 ? "vehicle" : "vehicles"} is ${formatAmount(total)}.`;
  }

  if (/document|or\/cr|insurance|file/.test(q)) {
    const docs = sorted.filter((r) => r.kind === "document");
    if (docs.length === 0) return "No document records are logged yet.";
    const latest = docs[0];
    return `You have ${docs.length} document ${docs.length === 1 ? "entry" : "entries"}. Latest: "${latest.title}" for ${vehicleById.get(latest.vehicle_id) ?? "your vehicle"} on ${formatDate(latest.event_date)}.`;
  }

  const maint = sorted.filter((r) => r.kind === "maintenance");
  if (maint.length > 0) {
    const latest = maint[0];
    return `Latest maintenance: "${latest.title}" for ${vehicleById.get(latest.vehicle_id) ?? "your vehicle"} on ${formatDate(latest.event_date)}${latest.odometer_km !== null ? ` at ${latest.odometer_km.toLocaleString("en-PH")} km` : ""}.`;
  }

  const latest = sorted[0];
  return `Latest log: "${recordTitle({ kind: latest.kind, title: latest.title })}" (${latest.kind}) on ${formatDate(latest.event_date)}.`;
}
