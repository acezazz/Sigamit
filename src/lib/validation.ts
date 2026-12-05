const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_RETURN_PATH_PATTERN =
  /^\/(dashboard|finances|reminders|documents|insights|garage(\/archived)?|settings|onboarding|vehicles\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\/passport)?)(\?[a-zA-Z0-9=&_-]*)?$/i;

const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/**
 * Validates whether a string is a canonical UUID (v1-v8 hex format).
 */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

/**
 * Restricts post-authentication redirects to vetted internal private workspace paths.
 */
export function safeReturnPath(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\") || trimmed.includes("..")) {
    return "/dashboard";
  }
  return ALLOWED_RETURN_PATH_PATTERN.test(trimmed) ? trimmed : "/dashboard";
}

/**
 * Produces a safe, slugified attachment download filename with matching extension.
 */
export function sanitizeDownloadFilename(title: string, mimeType: string): string {
  const ext = MIME_EXTENSIONS[mimeType] ?? "bin";
  const normalized = title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  const slug = normalized || "vehicle-document";
  return `${slug}.${ext}`;
}

/**
 * Formats YYYY-MM-DD in Asia/Manila timezone to avoid UTC off-by-one dates.
 */
export function localDateIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Computes an Asia/Manila YYYY-MM-DD date string N days in the past.
 */
export function daysAgoIso(days: number): string {
  return localDateIso(new Date(Date.now() - days * 86_400_000));
}

/**
 * Normalizes a record title, applying a sensible default only for optional fuel labels.
 */
export function normalizeRecordTitle(kind: string, rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (kind === "fuel" && !trimmed) {
    return "Fuel fill-up";
  }
  return trimmed;
}

/**
 * Maps a free-form vehicle type string to a representative workspace icon key.
 */
export function vehicleIconName(type?: string | null): "motorcycle" | "truck" | "car" {
  const value = type ?? "";
  if (/moto|scooter|bike|underbone|vespa/i.test(value)) {
    return "motorcycle";
  }
  if (/truck|pickup|van|suv|lorry/i.test(value)) {
    return "truck";
  }
  return "car";
}

export type SilhouetteKind = "car" | "motorcycle" | "suv" | "truck";

/**
 * Maps a free-form vehicle type string to a side-profile silhouette key.
 */
export function vehicleSilhouetteKind(type?: string | null): SilhouetteKind {
  const value = type ?? "";
  if (/moto|scooter|bike|underbone|vespa/i.test(value)) {
    return "motorcycle";
  }
  if (/suv|van|crossover|mpv|wagon/i.test(value)) {
    return "suv";
  }
  if (/truck|pickup|lorry|ute/i.test(value)) {
    return "truck";
  }
  return "car";
}
