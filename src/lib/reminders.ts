export type ReminderUrgency = "overdue" | "due_soon" | "upcoming";

export type ScheduleInput = {
  id: string;
  vehicle_id: string;
  title: string;
  interval_km: number | null;
  interval_months: number | null;
  last_completed_date: string | null;
  last_completed_km: number | null;
  is_active: boolean;
};

export type DocumentExpiryInput = {
  record_id: string;
  vehicle_id: string;
  title: string;
  doc_category: string;
  expires_at: string | null;
};

export type ComputedReminder = {
  id: string;
  sourceType: "schedule" | "document";
  vehicleId: string;
  vehicleName: string;
  title: string;
  urgency: ReminderUrgency;
  dueDate: string | null;
  dueKm: number | null;
  remainingKm: number | null;
  remainingDays: number | null;
  reason: string;
};

function addMonthsIso(isoDate: string, months: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1 + months, Number(match[3])));
  return date.toISOString().slice(0, 10);
}

function diffDaysIso(targetIso: string, referenceIso: string): number | null {
  const t = Date.parse(`${targetIso}T00:00:00Z`);
  const r = Date.parse(`${referenceIso}T00:00:00Z`);
  if (Number.isNaN(t) || Number.isNaN(r)) return null;
  return Math.round((t - r) / 86_400_000);
}

/**
 * Deterministically evaluates due dates, due odometer, and urgency for active schedules
 * and expiring documents across active (non-archived) vehicles.
 */
export function buildFleetReminders(params: {
  vehicles: { id: string; name: string; odometer_km: number | null; archived_at: string | null }[];
  schedules: ScheduleInput[];
  documents: DocumentExpiryInput[];
  referenceDateIso: string;
  leadDays?: number;
  leadKm?: number;
}): ComputedReminder[] {
  const leadDays = params.leadDays ?? 14;
  const leadKm = params.leadKm ?? 500;
  const activeVehicles = new Map(
    params.vehicles.filter((v) => !v.archived_at).map((v) => [v.id, v])
  );

  const reminders: ComputedReminder[] = [];

  for (const sched of params.schedules) {
    if (!sched.is_active) continue;
    const vehicle = activeVehicles.get(sched.vehicle_id);
    if (!vehicle) continue;

    const dueDate =
      sched.interval_months && sched.last_completed_date
        ? addMonthsIso(sched.last_completed_date, sched.interval_months)
        : null;
    const dueKm =
      sched.interval_km && sched.last_completed_km !== null
        ? sched.last_completed_km + sched.interval_km
        : null;

    const remainingDays = dueDate ? diffDaysIso(dueDate, params.referenceDateIso) : null;
    const remainingKm =
      dueKm !== null && vehicle.odometer_km !== null ? dueKm - vehicle.odometer_km : null;

    let urgency: ReminderUrgency = "upcoming";
    if ((remainingDays !== null && remainingDays < 0) || (remainingKm !== null && remainingKm <= 0)) {
      urgency = "overdue";
    } else if (
      (remainingDays !== null && remainingDays <= leadDays) ||
      (remainingKm !== null && remainingKm <= leadKm)
    ) {
      urgency = "due_soon";
    }

    const parts: string[] = [];
    if (remainingKm !== null) {
      parts.push(remainingKm <= 0 ? `${Math.abs(remainingKm).toLocaleString("en-PH")} km overdue` : `in ${remainingKm.toLocaleString("en-PH")} km`);
    }
    if (remainingDays !== null) {
      parts.push(
        remainingDays < 0
          ? `${Math.abs(remainingDays)}d overdue`
          : remainingDays === 0
            ? "due today"
            : `in ${remainingDays}d`
      );
    }
    if (parts.length === 0) {
      parts.push("Log baseline service to start countdown");
    }

    reminders.push({
      id: sched.id,
      sourceType: "schedule",
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      title: sched.title,
      urgency,
      dueDate,
      dueKm,
      remainingKm,
      remainingDays,
      reason: parts.join(" · "),
    });
  }

  for (const doc of params.documents) {
    if (!doc.expires_at) continue;
    const vehicle = activeVehicles.get(doc.vehicle_id);
    if (!vehicle) continue;

    const remainingDays = diffDaysIso(doc.expires_at, params.referenceDateIso);
    if (remainingDays === null) continue;

    let urgency: ReminderUrgency = "upcoming";
    if (remainingDays < 0) urgency = "overdue";
    else if (remainingDays <= leadDays) urgency = "due_soon";

    reminders.push({
      id: doc.record_id,
      sourceType: "document",
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      title: doc.title,
      urgency,
      dueDate: doc.expires_at,
      dueKm: null,
      remainingKm: null,
      remainingDays,
      reason:
        remainingDays < 0
          ? `Expired ${Math.abs(remainingDays)}d ago`
          : remainingDays === 0
            ? "Expires today"
            : `Expires in ${remainingDays}d`,
    });
  }

  const rank: Record<ReminderUrgency, number> = { overdue: 0, due_soon: 1, upcoming: 2 };
  return reminders.sort((a, b) => rank[a.urgency] - rank[b.urgency] || a.title.localeCompare(b.title));
}

/**
 * Matches a saved maintenance record title against active schedules (case-insensitive containment).
 */
export function findMatchingScheduleIds(
  schedules: Pick<ScheduleInput, "id" | "title" | "is_active">[],
  maintenanceTitle: string
): string[] {
  const needle = maintenanceTitle.trim().toLowerCase();
  if (!needle) return [];
  return schedules
    .filter((s) => {
      if (!s.is_active) return false;
      const hay = s.title.trim().toLowerCase();
      return hay === needle || needle.includes(hay) || hay.includes(needle);
    })
    .map((s) => s.id);
}
