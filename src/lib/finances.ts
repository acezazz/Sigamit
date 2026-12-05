import type { CategorySpendShare, MonthlySpendBucket } from "./telemetry";

export type FinanceRange = "3m" | "6m" | "12m" | "all";

export type FinanceVehicleInput = {
  id: string;
  name: string;
  type: string | null;
  archived_at: string | null;
};

export type FinanceRecordInput = {
  id: string;
  vehicle_id: string;
  kind: "maintenance" | "fuel" | "expense" | "document";
  event_date: string;
  title: string;
  amount_minor: number | null;
  fuel_litres: number | null;
  odometer_km: number | null;
};

export type FuelEfficiencySegment = {
  recordId: string;
  vehicleId: string;
  eventDate: string;
  title: string;
  distanceKm: number;
  fuelLitres: number;
  kmPerLitre: number;
  litresPer100Km: number;
  amountMinor: number | null;
  costPerKmMinor: number | null;
};

export type FuelEconomySummary = {
  segments: FuelEfficiencySegment[];
  totalDistanceKm: number;
  totalLitres: number;
  avgKmPerLitre: number | null;
  avgLitresPer100Km: number | null;
  avgFuelCostPerKmMinor: number | null;
};

export type VehicleFinancialRow = {
  vehicleId: string;
  name: string;
  type: string | null;
  archived: boolean;
  totalSpendMinor: number;
  maintenanceMinor: number;
  fuelMinor: number;
  expenseMinor: number;
  recordCount: number;
  trackedDistanceKm: number;
  costPerKmMinor: number | null;
  avgKmPerLitre: number | null;
};

export type FleetFinancialSummary = {
  range: FinanceRange;
  totalSpendMinor: number;
  maintenanceMinor: number;
  fuelMinor: number;
  expenseMinor: number;
  costEntryCount: number;
  trackedDistanceKm: number;
  costPerKmMinor: number | null;
  categoryShares: CategorySpendShare[];
  monthlyBuckets: MonthlySpendBucket[];
  fuelEconomy: FuelEconomySummary;
  vehicleRows: VehicleFinancialRow[];
};

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function normalizeFinanceRange(raw?: string): FinanceRange {
  if (raw === "3m" || raw === "6m" || raw === "12m" || raw === "all") return raw;
  return "6m";
}

export function rangeCutoffIso(range: FinanceRange, referenceDateIso: string): string | null {
  if (range === "all") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(referenceDateIso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthsBack = range === "3m" ? 3 : range === "6m" ? 6 : 12;
  const target = new Date(Date.UTC(year, month - monthsBack, day));
  return target.toISOString().slice(0, 10);
}

/**
 * Computes per-fill-up fuel economy and averages from odometer-tagged fuel entries.
 * Groups by vehicle_id and requires strictly increasing odometer_km and positive fuel_litres.
 */
export function computeFuelEconomy(records: FinanceRecordInput[]): FuelEconomySummary {
  const byVehicle = new Map<string, FinanceRecordInput[]>();
  for (const rec of records) {
    if (rec.kind !== "fuel" || rec.odometer_km === null) continue;
    const list = byVehicle.get(rec.vehicle_id) ?? [];
    list.push(rec);
    byVehicle.set(rec.vehicle_id, list);
  }

  const segments: FuelEfficiencySegment[] = [];
  let totalDistanceKm = 0;
  let totalLitres = 0;
  let totalFuelCostMinorWithDistance = 0;
  let totalDistanceWithCostKm = 0;

  for (const [, list] of byVehicle) {
    const sorted = [...list].sort((a, b) =>
      a.event_date !== b.event_date
        ? a.event_date.localeCompare(b.event_date)
        : (a.odometer_km ?? 0) - (b.odometer_km ?? 0) || a.id.localeCompare(b.id)
    );

    let prevOdometer: number | null = null;
    for (const curr of sorted) {
      if (curr.odometer_km === null) continue;
      if (prevOdometer !== null && curr.fuel_litres !== null && curr.fuel_litres > 0) {
        const deltaKm = curr.odometer_km - prevOdometer;
        if (deltaKm > 0) {
          const kmPerLitre = deltaKm / curr.fuel_litres;
          const litresPer100Km = (curr.fuel_litres / deltaKm) * 100;
          const costPerKmMinor =
            curr.amount_minor !== null && curr.amount_minor >= 0
              ? Math.round(curr.amount_minor / deltaKm)
              : null;

          segments.push({
            recordId: curr.id,
            vehicleId: curr.vehicle_id,
            eventDate: curr.event_date,
            title: curr.title,
            distanceKm: deltaKm,
            fuelLitres: curr.fuel_litres,
            kmPerLitre,
            litresPer100Km,
            amountMinor: curr.amount_minor,
            costPerKmMinor,
          });

          totalDistanceKm += deltaKm;
          totalLitres += curr.fuel_litres;
          if (curr.amount_minor !== null && curr.amount_minor >= 0) {
            totalFuelCostMinorWithDistance += curr.amount_minor;
            totalDistanceWithCostKm += deltaKm;
          }
        }
      }
      prevOdometer = curr.odometer_km;
    }
  }

  segments.sort((a, b) =>
    a.eventDate !== b.eventDate ? b.eventDate.localeCompare(a.eventDate) : b.recordId.localeCompare(a.recordId)
  );

  const avgKmPerLitre = totalDistanceKm > 0 && totalLitres > 0 ? totalDistanceKm / totalLitres : null;
  const avgLitresPer100Km = totalDistanceKm > 0 && totalLitres > 0 ? (totalLitres / totalDistanceKm) * 100 : null;
  const avgFuelCostPerKmMinor =
    totalDistanceWithCostKm > 0 ? Math.round(totalFuelCostMinorWithDistance / totalDistanceWithCostKm) : null;

  return {
    segments,
    totalDistanceKm,
    totalLitres,
    avgKmPerLitre,
    avgLitresPer100Km,
    avgFuelCostPerKmMinor,
  };
}

function computeTrackedDistanceKm(records: FinanceRecordInput[]): number {
  const minMaxByVehicle = new Map<string, { min: number; max: number }>();
  for (const rec of records) {
    if (rec.odometer_km === null || rec.odometer_km < 0) continue;
    const current = minMaxByVehicle.get(rec.vehicle_id);
    if (!current) {
      minMaxByVehicle.set(rec.vehicle_id, { min: rec.odometer_km, max: rec.odometer_km });
    } else {
      if (rec.odometer_km < current.min) current.min = rec.odometer_km;
      if (rec.odometer_km > current.max) current.max = rec.odometer_km;
    }
  }
  let total = 0;
  for (const { min, max } of minMaxByVehicle.values()) {
    if (max > min) total += max - min;
  }
  return total;
}

function buildMonthBuckets(
  records: FinanceRecordInput[],
  range: FinanceRange,
  referenceDateIso: string
): MonthlySpendBucket[] {
  const count = range === "3m" ? 3 : range === "12m" ? 12 : 6;
  const match = /^(\d{4})-(\d{2})/.exec(referenceDateIso);
  const baseYear = match ? Number(match[1]) : 2026;
  const baseMonth = match ? Number(match[2]) - 1 : 0;

  const defs: { monthKey: string; label: string; isCurrent: boolean }[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const totalMonths = baseYear * 12 + baseMonth - offset;
    const year = Math.floor(totalMonths / 12);
    const monthIndex = ((totalMonths % 12) + 12) % 12;
    defs.push({
      monthKey: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
      label: SHORT_MONTHS[monthIndex],
      isCurrent: offset === 0,
    });
  }

  const totals = new Map<string, number>(defs.map((d) => [d.monthKey, 0]));
  for (const row of records) {
    if (row.amount_minor === null || row.amount_minor < 0) continue;
    const key = row.event_date.slice(0, 7);
    if (totals.has(key)) {
      totals.set(key, (totals.get(key) ?? 0) + row.amount_minor);
    }
  }

  let maxMonthMinor = 0;
  for (const d of defs) {
    const val = totals.get(d.monthKey) ?? 0;
    if (val > maxMonthMinor) maxMonthMinor = val;
  }

  return defs.map((d) => {
    const amountMinor = totals.get(d.monthKey) ?? 0;
    const heightPct =
      amountMinor === 0 || maxMonthMinor === 0 ? 0 : Math.max(12, Math.round((amountMinor / maxMonthMinor) * 100));
    return {
      ...d,
      amountMinor,
      heightPct,
      isPeak: maxMonthMinor > 0 && amountMinor === maxMonthMinor,
    };
  });
}

/**
 * Computes fleet-wide and per-vehicle financial intelligence over the selected date range.
 */
export function computeFleetFinancialSummary(
  vehicles: FinanceVehicleInput[],
  allRecords: FinanceRecordInput[],
  range: FinanceRange,
  referenceDateIso: string
): FleetFinancialSummary {
  const cutoff = rangeCutoffIso(range, referenceDateIso);
  const filtered = cutoff ? allRecords.filter((r) => r.event_date >= cutoff) : allRecords;

  let totalSpendMinor = 0;
  let maintenanceMinor = 0;
  let fuelMinor = 0;
  let expenseMinor = 0;
  let costEntryCount = 0;

  const byVehicleRecords = new Map<string, FinanceRecordInput[]>();
  for (const row of filtered) {
    const list = byVehicleRecords.get(row.vehicle_id) ?? [];
    list.push(row);
    byVehicleRecords.set(row.vehicle_id, list);

    if (row.amount_minor !== null && row.amount_minor >= 0) {
      totalSpendMinor += row.amount_minor;
      costEntryCount += 1;
      if (row.kind === "maintenance") maintenanceMinor += row.amount_minor;
      else if (row.kind === "fuel") fuelMinor += row.amount_minor;
      else if (row.kind === "expense") expenseMinor += row.amount_minor;
    }
  }

  const categoryTotal = maintenanceMinor + fuelMinor + expenseMinor;
  const hasSpend = categoryTotal > 0;
  const categoryShares: CategorySpendShare[] = [
    {
      kind: "maintenance",
      label: "Maintenance",
      amountMinor: maintenanceMinor,
      sharePct: hasSpend ? Math.round((maintenanceMinor / categoryTotal) * 100) : 0,
    },
    {
      kind: "fuel",
      label: "Fuel",
      amountMinor: fuelMinor,
      sharePct: hasSpend ? Math.round((fuelMinor / categoryTotal) * 100) : 0,
    },
    {
      kind: "expense",
      label: "Expenses",
      amountMinor: expenseMinor,
      sharePct: hasSpend ? Math.round((expenseMinor / categoryTotal) * 100) : 0,
    },
  ];

  const fuelEconomy = computeFuelEconomy(filtered);
  const trackedDistanceKm = computeTrackedDistanceKm(filtered);
  const costPerKmMinor = trackedDistanceKm > 0 ? Math.round(totalSpendMinor / trackedDistanceKm) : null;

  const vehicleRows: VehicleFinancialRow[] = vehicles
    .map((v) => {
      const vRecords = byVehicleRecords.get(v.id) ?? [];
      let vTotal = 0;
      let vMaint = 0;
      let vFuel = 0;
      let vExp = 0;
      for (const r of vRecords) {
        if (r.amount_minor !== null && r.amount_minor >= 0) {
          vTotal += r.amount_minor;
          if (r.kind === "maintenance") vMaint += r.amount_minor;
          else if (r.kind === "fuel") vFuel += r.amount_minor;
          else if (r.kind === "expense") vExp += r.amount_minor;
        }
      }
      const vDist = computeTrackedDistanceKm(vRecords);
      const vFuelEcon = computeFuelEconomy(vRecords);
      return {
        vehicleId: v.id,
        name: v.name,
        type: v.type,
        archived: Boolean(v.archived_at),
        totalSpendMinor: vTotal,
        maintenanceMinor: vMaint,
        fuelMinor: vFuel,
        expenseMinor: vExp,
        recordCount: vRecords.length,
        trackedDistanceKm: vDist,
        costPerKmMinor: vDist > 0 ? Math.round(vTotal / vDist) : null,
        avgKmPerLitre: vFuelEcon.avgKmPerLitre,
      };
    })
    .sort((a, b) => b.totalSpendMinor - a.totalSpendMinor || a.name.localeCompare(b.name));

  return {
    range,
    totalSpendMinor,
    maintenanceMinor,
    fuelMinor,
    expenseMinor,
    costEntryCount,
    trackedDistanceKm,
    costPerKmMinor,
    categoryShares,
    monthlyBuckets: buildMonthBuckets(filtered, range, referenceDateIso),
    fuelEconomy,
    vehicleRows,
  };
}

/**
 * Escapes a CSV cell per RFC-4180 and neutralizes spreadsheet formula injection.
 */
export function formatCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

export function buildFinancesCsv(
  rows: {
    eventDate: string;
    vehicleName: string;
    kind: string;
    title: string;
    odometerKm: number | null;
    fuelLitres: number | null;
    amountPhp: string;
    notes: string | null;
  }[]
): string {
  const header = ["Date", "Vehicle", "Category", "Title", "Odometer (km)", "Fuel (L)", "Amount (PHP)", "Notes"];
  const lines = [header.map(formatCsvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.eventDate,
        row.vehicleName,
        row.kind,
        row.title,
        row.odometerKm,
        row.fuelLitres,
        row.amountPhp,
        row.notes,
      ]
        .map(formatCsvCell)
        .join(",")
    );
  }
  return lines.join("\r\n");
}
