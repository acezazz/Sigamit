export type RecordKind = "maintenance" | "fuel" | "expense" | "document";

export type VehicleRecord = {
  id: string;
  kind: RecordKind;
  event_date: string;
  title: string;
  notes: string | null;
  odometer_km: number | null;
  amount_minor: number | null;
  fuel_litres: number | null;
};

export type AttachmentInfo = {
  record_id: string;
  object_key: string;
  mime_type: string;
  byte_count: number;
  upload_state: "pending" | "ready";
};

export const recordKinds: RecordKind[] = ["maintenance", "fuel", "expense", "document"];

export function isRecordKind(value: string): value is RecordKind {
  return recordKinds.includes(value as RecordKind);
}

export type DocumentCategory = "registration" | "insurance" | "warranty" | "receipt" | "other";

export type DocumentMetadataInfo = {
  record_id: string;
  doc_category: DocumentCategory;
  expires_at: string | null;
};

export const documentCategories: DocumentCategory[] = [
  "registration",
  "insurance",
  "warranty",
  "receipt",
  "other",
];

export function isDocumentCategory(value: string): value is DocumentCategory {
  return documentCategories.includes(value as DocumentCategory);
}

/**
 * Resolves the display title for a vehicle record without hiding custom fuel labels.
 */
export function recordTitle(record: Pick<VehicleRecord, "kind" | "title">): string {
  const trimmed = record.title.trim();
  if (trimmed) return trimmed;
  return record.kind === "fuel" ? "Fuel fill-up" : "Record";
}

/**
 * Formats integer centavos as currency (defaults to PHP).
 */
export function formatAmount(amountMinor: number, currencyCode = "PHP"): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: currencyCode }).format(amountMinor / 100);
}

/**
 * Formats a YYYY-MM-DD date string in human-readable form without local timezone drift.
 */
export function formatDate(isoDate: string): string {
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

/**
 * Formats attachment byte counts cleanly for display on document pills.
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
