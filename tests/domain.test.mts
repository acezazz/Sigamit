import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAmount,
  formatBytes,
  formatDate,
  isRecordKind,
  recordTitle,
} from "../src/features/records/types.ts";
import {
  isUuid,
  localDateIso,
  normalizeRecordTitle,
  safeReturnPath,
  sanitizeDownloadFilename,
  vehicleIconName,
  vehicleSilhouetteKind,
} from "../src/lib/validation.ts";
import { computeVehicleTelemetry } from "../src/lib/telemetry.ts";

test("isUuid accepts canonical UUIDs and rejects malformed strings", () => {
  assert.equal(isUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isUuid(" 550e8400-e29b-41d4-a716-446655440000 "), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid("550e8400-e29b-41d4-a716-44665544000z"), false);
});

test("safeReturnPath allows internal workspace routes and blocks open redirects", () => {
  assert.equal(safeReturnPath("/dashboard"), "/dashboard");
  assert.equal(safeReturnPath("/garage"), "/garage");
  assert.equal(safeReturnPath("/garage/archived"), "/garage/archived");
  assert.equal(safeReturnPath("/settings"), "/settings");
  assert.equal(
    safeReturnPath("/vehicles/550e8400-e29b-41d4-a716-446655440000?type=fuel"),
    "/vehicles/550e8400-e29b-41d4-a716-446655440000?type=fuel"
  );
  assert.equal(safeReturnPath("//evil.com"), "/dashboard");
  assert.equal(safeReturnPath("https://evil.com/dashboard"), "/dashboard");
  assert.equal(safeReturnPath("/vehicles/../settings"), "/dashboard");
  assert.equal(safeReturnPath("/unknown-route"), "/dashboard");
});

test("sanitizeDownloadFilename produces clean filenames with safe extensions", () => {
  assert.equal(sanitizeDownloadFilename("LTO OR/CR Renewal 2026!", "application/pdf"), "lto-or-cr-renewal-2026.pdf");
  assert.equal(sanitizeDownloadFilename("Receipt #1", "image/jpeg"), "receipt-1.jpg");
  assert.equal(sanitizeDownloadFilename("   ", "image/png"), "vehicle-document.png");
  assert.equal(sanitizeDownloadFilename("Scan", "application/octet-stream"), "scan.bin");
});

test("localDateIso formats date cleanly in Asia/Manila timezone", () => {
  // 2026-12-03 18:30:00 UTC is 2026-12-04 02:30:00 in Asia/Manila (UTC+8)
  const sample = new Date("2026-12-03T18:30:00Z");
  assert.equal(localDateIso(sample), "2026-12-04");
});

test("normalizeRecordTitle and recordTitle preserve custom fuel titles and provide fallback", () => {
  assert.equal(normalizeRecordTitle("fuel", ""), "Fuel fill-up");
  assert.equal(normalizeRecordTitle("fuel", "  Shell V-Power  "), "Shell V-Power");
  assert.equal(normalizeRecordTitle("maintenance", "  "), "");
  assert.equal(recordTitle({ kind: "fuel", title: "Petron XCS" }), "Petron XCS");
  assert.equal(recordTitle({ kind: "fuel", title: "" }), "Fuel fill-up");
  assert.equal(recordTitle({ kind: "maintenance", title: "Oil change" }), "Oil change");
});

test("vehicleIconName maps common vehicle types accurately", () => {
  assert.equal(vehicleIconName("Motorcycle"), "motorcycle");
  assert.equal(vehicleIconName("Daily Scooter"), "motorcycle");
  assert.equal(vehicleIconName("Pickup Truck"), "truck");
  assert.equal(vehicleIconName("SUV / Van"), "truck");
  assert.equal(vehicleIconName("Sedan"), "car");
  assert.equal(vehicleIconName(null), "car");
});

test("record formatting helpers format currency, dates, bytes, and kinds", () => {
  assert.equal(isRecordKind("maintenance"), true);
  assert.equal(isRecordKind("expenses"), false);
  assert.match(formatAmount(285050), /2,850\.50/);
  assert.equal(formatDate("2026-12-04"), "Dec 4, 2026");
  assert.equal(formatDate("invalid"), "invalid");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2 KB");
  assert.equal(formatBytes(1_572_864), "1.5 MB");
});

test("vehicleSilhouetteKind separates cars, motorcycles, SUVs, and trucks", () => {
  assert.equal(vehicleSilhouetteKind("Car"), "car");
  assert.equal(vehicleSilhouetteKind("Daily Scooter"), "motorcycle");
  assert.equal(vehicleSilhouetteKind("SUV / Van"), "suv");
  assert.equal(vehicleSilhouetteKind("Pickup Truck"), "truck");
  assert.equal(vehicleSilhouetteKind(null), "car");
});

test("computeVehicleTelemetry handles year rollovers, category shares, and empty records", () => {
  const empty = computeVehicleTelemetry([], "2026-02-15");
  assert.equal(empty.hasSpend, false);
  assert.equal(empty.monthlyBuckets.length, 6);
  assert.deepEqual(
    empty.monthlyBuckets.map((b) => b.monthKey),
    ["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]
  );
  assert.equal(empty.monthlyBuckets[5].isCurrent, true);
  assert.equal(empty.monthlyBuckets.every((b) => b.heightPct === 0 && !b.isPeak), true);

  const sample = computeVehicleTelemetry(
    [
      {
        kind: "maintenance",
        event_date: "2026-02-10",
        title: "Oil change",
        amount_minor: 300000,
        fuel_litres: null,
        odometer_km: 14500,
      },
      {
        kind: "fuel",
        event_date: "2026-01-20",
        title: "Shell V-Power",
        amount_minor: 150000,
        fuel_litres: 24.5,
        odometer_km: 14100,
      },
      {
        kind: "expense",
        event_date: "2025-10-05",
        title: "Toll RFID",
        amount_minor: 50000,
        fuel_litres: null,
        odometer_km: null,
      },
      {
        kind: "document",
        event_date: "2025-08-01",
        title: "OR/CR",
        amount_minor: null,
        fuel_litres: null,
        odometer_km: null,
      },
    ],
    "2026-02-15"
  );

  assert.equal(sample.hasSpend, true);
  assert.equal(sample.totalSpendMinor, 500000);
  assert.equal(sample.sixMonthSpendMinor, 500000);
  assert.equal(sample.thirtyDaySpendMinor, 450000);
  assert.equal(sample.thirtyDayCostCount, 2);
  assert.equal(sample.documentCount, 1);
  assert.equal(sample.lastMaintenance?.title, "Oil change");
  assert.equal(sample.lastFuel?.title, "Shell V-Power");
  assert.equal(sample.monthlyBuckets[5].isPeak, true);
  assert.equal(sample.monthlyBuckets[5].heightPct, 100);
  assert.equal(sample.monthlyBuckets[1].heightPct, 17);
  assert.deepEqual(
    sample.categoryShares.map((c) => [c.kind, c.sharePct]),
    [
      ["maintenance", 60],
      ["fuel", 30],
      ["expense", 10],
    ]
  );
});
