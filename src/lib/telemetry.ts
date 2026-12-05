export type TelemetryRecordInput = {
  kind: "maintenance" | "fuel" | "expense" | "document";
  event_date: string;
  title: string;
  amount_minor: number | null;
  fuel_litres: number | null;
  odometer_km: number | null;
};

export type MonthlySpendBucket = {
  monthKey: string;
  label: string;
  amountMinor: number;
  heightPct: number;
  isCurrent: boolean;
  isPeak: boolean;
};

export type CategorySpendShare = {
  kind: "maintenance" | "fuel" | "expense";
  label: string;
  amountMinor: number;
  sharePct: number;
};

export type VehicleTelemetry = {
  totalRecords: number;
  monthlyBuckets: MonthlySpendBucket[];
  sixMonthSpendMinor: number;
  thirtyDaySpendMinor: number;
  thirtyDayCostCount: number;
  totalSpendMinor: number;
  hasSpend: boolean;
  categoryShares: CategorySpendShare[];
  lastMaintenance: TelemetryRecordInput | null;
  lastFuel: TelemetryRecordInput | null;
  documentCount: number;
};

export type SqlTelemetrySummary = {
  totalRecords: number;
  totalSpendMinor: number;
  maintenanceMinor: number;
  fuelMinor: number;
  expenseMinor: number;
  thirtyDaySpendMinor: number;
  thirtyDayCostCount: number;
  documentCount: number;
  months: { monthKey: string; amountMinor: number }[];
  lastMaintenance: TelemetryRecordInput | null;
  lastFuel: TelemetryRecordInput | null;
};

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function buildLastSixMonthKeys(referenceDateIso: string): { monthKey: string; label: string; isCurrent: boolean }[] {
  const match = /^(\d{4})-(\d{2})/.exec(referenceDateIso);
  const baseYear = match ? Number(match[1]) : 2026;
  const baseMonth = match ? Number(match[2]) - 1 : 0;

  const result: { monthKey: string; label: string; isCurrent: boolean }[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const totalMonths = baseYear * 12 + baseMonth - offset;
    const year = Math.floor(totalMonths / 12);
    const monthIndex = ((totalMonths % 12) + 12) % 12;
    const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    result.push({
      monthKey,
      label: SHORT_MONTHS[monthIndex],
      isCurrent: offset === 0,
    });
  }
  return result;
}

function thirtyDaysBeforeIso(referenceDateIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(referenceDateIso);
  if (!match) return referenceDateIso;
  const utcMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(utcMs - 30 * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Computes 6-month spend bars, category cost splits, and latest service/fuel snapshots.
 */
export function computeVehicleTelemetry(
  records: TelemetryRecordInput[],
  referenceDateIso: string
): VehicleTelemetry {
  const monthDefs = buildLastSixMonthKeys(referenceDateIso);
  const monthTotals = new Map<string, number>(monthDefs.map((m) => [m.monthKey, 0]));
  const cutoffIso = thirtyDaysBeforeIso(referenceDateIso);

  let thirtyDaySpendMinor = 0;
  let thirtyDayCostCount = 0;
  let totalSpendMinor = 0;
  let maintenanceMinor = 0;
  let fuelMinor = 0;
  let expenseMinor = 0;
  let documentCount = 0;
  let lastMaintenance: TelemetryRecordInput | null = null;
  let lastFuel: TelemetryRecordInput | null = null;

  for (const row of records) {
    if (row.kind === "document") {
      documentCount += 1;
    }
    if (!lastMaintenance && row.kind === "maintenance") {
      lastMaintenance = row;
    }
    if (!lastFuel && row.kind === "fuel") {
      lastFuel = row;
    }

    if (row.amount_minor != null && row.amount_minor >= 0) {
      totalSpendMinor += row.amount_minor;
      if (row.event_date >= cutoffIso) {
        thirtyDaySpendMinor += row.amount_minor;
        thirtyDayCostCount += 1;
      }

      const monthKey = row.event_date.slice(0, 7);
      if (monthTotals.has(monthKey)) {
        monthTotals.set(monthKey, (monthTotals.get(monthKey) ?? 0) + row.amount_minor);
      }

      if (row.kind === "maintenance") {
        maintenanceMinor += row.amount_minor;
      } else if (row.kind === "fuel") {
        fuelMinor += row.amount_minor;
      } else if (row.kind === "expense") {
        expenseMinor += row.amount_minor;
      }
    }
  }

  let maxMonthMinor = 0;
  let sixMonthSpendMinor = 0;
  for (const def of monthDefs) {
    const val = monthTotals.get(def.monthKey) ?? 0;
    sixMonthSpendMinor += val;
    if (val > maxMonthMinor) maxMonthMinor = val;
  }

  const monthlyBuckets: MonthlySpendBucket[] = monthDefs.map((def) => {
    const amountMinor = monthTotals.get(def.monthKey) ?? 0;
    const heightPct =
      amountMinor === 0 || maxMonthMinor === 0 ? 0 : Math.max(12, Math.round((amountMinor / maxMonthMinor) * 100));
    return {
      ...def,
      amountMinor,
      heightPct,
      isPeak: maxMonthMinor > 0 && amountMinor === maxMonthMinor,
    };
  });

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

  return {
    totalRecords: records.length,
    monthlyBuckets,
    sixMonthSpendMinor,
    thirtyDaySpendMinor,
    thirtyDayCostCount,
    totalSpendMinor,
    hasSpend,
    categoryShares,
    lastMaintenance,
    lastFuel,
    documentCount,
  };
}

/**
 * Maps lifetime SQL telemetry RPC output into the UI-ready VehicleTelemetry structure.
 */
export function mapSqlTelemetrySummary(
  summary: SqlTelemetrySummary,
  referenceDateIso: string
): VehicleTelemetry {
  const monthDefs = buildLastSixMonthKeys(referenceDateIso);
  const monthMap = new Map<string, number>((summary.months ?? []).map((m) => [m.monthKey, Number(m.amountMinor) || 0]));

  let maxMonthMinor = 0;
  let sixMonthSpendMinor = 0;
  for (const def of monthDefs) {
    const val = monthMap.get(def.monthKey) ?? 0;
    sixMonthSpendMinor += val;
    if (val > maxMonthMinor) maxMonthMinor = val;
  }

  const monthlyBuckets: MonthlySpendBucket[] = monthDefs.map((def) => {
    const amountMinor = monthMap.get(def.monthKey) ?? 0;
    const heightPct =
      amountMinor === 0 || maxMonthMinor === 0 ? 0 : Math.max(12, Math.round((amountMinor / maxMonthMinor) * 100));
    return {
      ...def,
      amountMinor,
      heightPct,
      isPeak: maxMonthMinor > 0 && amountMinor === maxMonthMinor,
    };
  });

  const maintenanceMinor = Number(summary.maintenanceMinor) || 0;
  const fuelMinor = Number(summary.fuelMinor) || 0;
  const expenseMinor = Number(summary.expenseMinor) || 0;
  const categoryTotal = maintenanceMinor + fuelMinor + expenseMinor;
  const hasSpend = categoryTotal > 0;

  return {
    totalRecords: Number(summary.totalRecords) || 0,
    monthlyBuckets,
    sixMonthSpendMinor,
    thirtyDaySpendMinor: Number(summary.thirtyDaySpendMinor) || 0,
    thirtyDayCostCount: Number(summary.thirtyDayCostCount) || 0,
    totalSpendMinor: Number(summary.totalSpendMinor) || 0,
    hasSpend,
    categoryShares: [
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
    ],
    lastMaintenance: summary.lastMaintenance ?? null,
    lastFuel: summary.lastFuel ?? null,
    documentCount: Number(summary.documentCount) || 0,
  };
}
