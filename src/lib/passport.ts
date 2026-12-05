import { createHash, randomBytes } from "node:crypto";

export type PassportRecord = {
  kind: "maintenance" | "fuel" | "expense" | "document";
  event_date: string;
  title: string;
  odometer_km: number | null;
  amount_minor: number | null;
};

export type PassportOwnershipEvent = {
  event_type: "acquired" | "transferred" | "disposed";
  event_date: string;
  odometer_km: number | null;
};

export type PassportPayload = {
  label: string | null;
  includeFinancials: boolean;
  vehicle: {
    name: string;
    type: string | null;
    make: string | null;
    model: string | null;
    year: number | null;
    odometer_km: number | null;
    fuel_type: string | null;
    color: string | null;
  };
  records: Omit<PassportRecord, "kind"> & { kind: string }[] extends never ? never : PassportRecord[];
  ownershipEvents: PassportOwnershipEvent[];
};

/**
 * Generates a high-entropy URL-safe share token. Only its SHA-256 hash is stored in Postgres.
 */
export function generatePassportToken(): string {
  return randomBytes(24).toString("base64url");
}

/**
 * Hashes a passport share token deterministically for database lookup.
 */
export function hashPassportToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

/**
 * Strips private document records and optionally financial amounts from a passport payload.
 */
export function buildSanitizedPassportPayload(params: {
  label: string | null;
  includeFinancials: boolean;
  vehicle: PassportPayload["vehicle"];
  records: PassportRecord[];
  ownershipEvents: PassportOwnershipEvent[];
}): PassportPayload {
  return {
    label: params.label,
    includeFinancials: params.includeFinancials,
    vehicle: { ...params.vehicle },
    records: params.records
      .filter((r) => r.kind !== "document")
      .map((r) => ({
        ...r,
        amount_minor: params.includeFinancials ? r.amount_minor : null,
      })),
    ownershipEvents: [...params.ownershipEvents],
  };
}

export type VehicleTrustSummary = {
  score: number;
  label: "Verified" | "Strong" | "Building";
  odometerCoveragePct: number;
  maintenanceCount: number;
  buildHighlights: PassportRecord[];
};

/**
 * Checks whether a maintenance record is tagged as an enthusiast build/mod highlight.
 */
export function isBuildHighlight(title: string): boolean {
  return /^\[MOD\]\s*/i.test(title.trim());
}

/**
 * Computes a deterministic 0-100 buyer trust score from odometer continuity,
 * maintenance logging depth, and ownership provenance.
 */
export function computeVehicleTrustScore(
  records: PassportRecord[],
  ownershipEventsCount = 0
): VehicleTrustSummary {
  const operational = records.filter((r) => r.kind !== "document");
  const withOdometer = operational.filter((r) => r.odometer_km !== null).length;
  const odometerCoveragePct = operational.length > 0 ? Math.round((withOdometer / operational.length) * 100) : 0;
  const maintenanceCount = records.filter((r) => r.kind === "maintenance").length;
  const buildHighlights = records.filter((r) => r.kind === "maintenance" && isBuildHighlight(r.title));

  let score = 0;
  if (operational.length > 0) score += 20;
  score += Math.round((odometerCoveragePct / 100) * 40);
  score += Math.min(30, maintenanceCount * 10);
  if (ownershipEventsCount > 0) score += 10;

  const clamped = Math.max(0, Math.min(100, score));
  const label: VehicleTrustSummary["label"] =
    clamped >= 75 ? "Verified" : clamped >= 45 ? "Strong" : "Building";

  return {
    score: clamped,
    label,
    odometerCoveragePct,
    maintenanceCount,
    buildHighlights,
  };
}

/**
 * Builds a factual pre-sale buyer summary deterministically from a sanitized passport payload.
 */
export function buildDeterministicBuyerSummary(passport: PassportPayload): string {
  const specs = [
    passport.vehicle.year,
    passport.vehicle.make,
    passport.vehicle.model,
    passport.vehicle.type,
    passport.vehicle.fuel_type,
  ]
    .filter(Boolean)
    .join(" ");
  const maintCount = passport.records.filter((r) => r.kind === "maintenance").length;
  const fuelCount = passport.records.filter((r) => r.kind === "fuel").length;
  const odo =
    passport.vehicle.odometer_km !== null
      ? `${passport.vehicle.odometer_km.toLocaleString("en-PH")} km`
      : "unrecorded odometer";

  return `${passport.vehicle.name} (${specs || "Personal vehicle"}) currently shows ${odo}, with ${maintCount} logged maintenance ${maintCount === 1 ? "service" : "services"} and ${fuelCount} fuel ${fuelCount === 1 ? "entry" : "entries"} in its verified Sigamit timeline.`;
}
