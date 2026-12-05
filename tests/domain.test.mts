import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAmount,
  formatBytes,
  formatDate,
  isDocumentCategory,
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
import { computeVehicleTelemetry, mapSqlTelemetrySummary } from "../src/lib/telemetry.ts";
import { resolveNextVehicleOdometer } from "../src/lib/odometer.ts";
import {
  buildFinancesCsv,
  computeFleetFinancialSummary,
  computeFuelEconomy,
  formatCsvCell,
} from "../src/lib/finances.ts";
import { buildFleetReminders, findMatchingScheduleIds } from "../src/lib/reminders.ts";
import {
  buildDeterministicBuyerSummary,
  buildSanitizedPassportPayload,
  computeVehicleTrustScore,
  hashPassportToken,
  isBuildHighlight,
} from "../src/lib/passport.ts";
import { isValidPixabayUrl } from "../src/lib/pixabay.ts";
import {
  buildWikimediaIntitleQuery,
  isValidStockMediaUrl,
  normalizeVehicleType,
  parseVehicleSearchQuery,
} from "../src/lib/vehicle-media.ts";
import { answerVehicleQuestion, buildSanitizedAiContext, computeFleetInsights } from "../src/lib/insights.ts";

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
  assert.equal(safeReturnPath("/finances?range=12m"), "/finances?range=12m");
  assert.equal(safeReturnPath("/reminders"), "/reminders");
  assert.equal(safeReturnPath("/documents"), "/documents");
  assert.equal(safeReturnPath("/insights"), "/insights");
  assert.equal(
    safeReturnPath("/vehicles/550e8400-e29b-41d4-a716-446655440000/passport"),
    "/vehicles/550e8400-e29b-41d4-a716-446655440000/passport"
  );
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

test("resolveNextVehicleOdometer advances only on higher readings and preserves current on backdated logs", () => {
  assert.equal(resolveNextVehicleOdometer(null, 12000), 12000);
  assert.equal(resolveNextVehicleOdometer(12000, 12500), 12500);
  assert.equal(resolveNextVehicleOdometer(12500, 11800), 12500);
  assert.equal(resolveNextVehicleOdometer(12500, null), 12500);
  assert.equal(resolveNextVehicleOdometer(12500, -5), 12500);
  assert.equal(resolveNextVehicleOdometer(12500, 12540.6), 12541);
});

test("mapSqlTelemetrySummary maps SQL RPC output to VehicleTelemetry accurately", () => {
  const mapped = mapSqlTelemetrySummary(
    {
      totalRecords: 310,
      totalSpendMinor: 1200000,
      maintenanceMinor: 600000,
      fuelMinor: 450000,
      expenseMinor: 150000,
      thirtyDaySpendMinor: 250000,
      thirtyDayCostCount: 4,
      documentCount: 12,
      months: [
        { monthKey: "2026-01", amountMinor: 100000 },
        { monthKey: "2026-02", amountMinor: 250000 },
      ],
      lastMaintenance: {
        kind: "maintenance",
        event_date: "2026-02-10",
        title: "Brake pad replacement",
        amount_minor: 200000,
        fuel_litres: null,
        odometer_km: 22100,
      },
      lastFuel: null,
    },
    "2026-02-15"
  );

  assert.equal(mapped.totalRecords, 310);
  assert.equal(mapped.totalSpendMinor, 1200000);
  assert.equal(mapped.sixMonthSpendMinor, 350000);
  assert.equal(mapped.monthlyBuckets[5].isPeak, true);
  assert.equal(mapped.monthlyBuckets[5].heightPct, 100);
  assert.equal(mapped.monthlyBuckets[4].heightPct, 40);
  assert.equal(mapped.documentCount, 12);
  assert.equal(mapped.lastMaintenance?.title, "Brake pad replacement");
  assert.deepEqual(
    mapped.categoryShares.map((c) => c.sharePct),
    [50, 38, 13]
  );
});

test("computeFuelEconomy calculates km/L and cost per km while skipping incomplete segments", () => {
  const econ = computeFuelEconomy([
    {
      id: "f1",
      vehicle_id: "v1",
      kind: "fuel",
      event_date: "2026-01-01",
      title: "Shell",
      amount_minor: 150000,
      fuel_litres: 25,
      odometer_km: 10000,
    },
    {
      id: "f2",
      vehicle_id: "v1",
      kind: "fuel",
      event_date: "2026-01-10",
      title: "Petron",
      amount_minor: 180000,
      fuel_litres: 30,
      odometer_km: 10360,
    },
    {
      id: "f3",
      vehicle_id: "v1",
      kind: "fuel",
      event_date: "2026-01-15",
      title: "No odometer",
      amount_minor: 100000,
      fuel_litres: 15,
      odometer_km: null,
    },
  ]);

  assert.equal(econ.segments.length, 1);
  assert.equal(econ.totalDistanceKm, 360);
  assert.equal(econ.totalLitres, 30);
  assert.equal(econ.avgKmPerLitre, 12);
  assert.equal(econ.segments[0].costPerKmMinor, 500);
});

test("computeFleetFinancialSummary aggregates multi-vehicle comparisons and CSV escapes formulas", () => {
  const summary = computeFleetFinancialSummary(
    [
      { id: "v1", name: "Daily Vios", type: "Car", archived_at: null },
      { id: "v2", name: "Scooter", type: "Motorcycle", archived_at: null },
    ],
    [
      {
        id: "r1",
        vehicle_id: "v1",
        kind: "maintenance",
        event_date: "2026-02-01",
        title: "PMS",
        amount_minor: 450000,
        fuel_litres: null,
        odometer_km: 20500,
      },
      {
        id: "r2",
        vehicle_id: "v1",
        kind: "fuel",
        event_date: "2026-01-15",
        title: "Fuel",
        amount_minor: 150000,
        fuel_litres: 25,
        odometer_km: 20000,
      },
      {
        id: "r3",
        vehicle_id: "v2",
        kind: "expense",
        event_date: "2026-02-05",
        title: "RFID",
        amount_minor: 50000,
        fuel_litres: null,
        odometer_km: null,
      },
    ],
    "6m",
    "2026-02-15"
  );

  assert.equal(summary.totalSpendMinor, 650000);
  assert.equal(summary.trackedDistanceKm, 500);
  assert.equal(summary.vehicleRows[0].name, "Daily Vios");
  assert.equal(summary.vehicleRows[0].totalSpendMinor, 600000);
  assert.equal(summary.vehicleRows[1].totalSpendMinor, 50000);

  assert.equal(formatCsvCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
  const csv = buildFinancesCsv([
    {
      eventDate: "2026-02-01",
      vehicleName: "Daily Vios",
      kind: "maintenance",
      title: "Oil, Filter",
      odometerKm: 20500,
      fuelLitres: null,
      amountPhp: "4500.00",
      notes: "=cmd",
    },
  ]);
  assert.match(csv, /"Oil, Filter"/);
  assert.match(csv, /'=cmd/);
});

test("buildFleetReminders evaluates overdue, due_soon, and suppresses archived vehicles", () => {
  const reminders = buildFleetReminders({
    vehicles: [
      { id: "v1", name: "Daily Vios", odometer_km: 19800, archived_at: null },
      { id: "v2", name: "Sold Car", odometer_km: 50000, archived_at: "2026-01-01T00:00:00Z" },
    ],
    schedules: [
      {
        id: "s1",
        vehicle_id: "v1",
        title: "Oil change",
        interval_km: 5000,
        interval_months: 6,
        last_completed_date: "2025-08-01",
        last_completed_km: 15000,
        is_active: true,
      },
      {
        id: "s2",
        vehicle_id: "v2",
        title: "Archived service",
        interval_km: 5000,
        interval_months: 6,
        last_completed_date: "2025-01-01",
        last_completed_km: 40000,
        is_active: true,
      },
    ],
    documents: [
      {
        record_id: "d1",
        vehicle_id: "v1",
        title: "LTO OR/CR",
        doc_category: "registration",
        expires_at: "2026-01-10",
      },
    ],
    referenceDateIso: "2026-01-15",
  });

  assert.equal(reminders.length, 2);
  assert.equal(reminders[0].urgency, "overdue");
  assert.equal(reminders[1].urgency, "due_soon");
  assert.equal(reminders.some((r) => r.vehicleId === "v2"), false);

  const matched = findMatchingScheduleIds(
    [
      { id: "s1", title: "Engine oil & filter change", is_active: true },
      { id: "s2", title: "Tire rotation", is_active: true },
      { id: "s3", title: "Engine oil", is_active: false },
    ],
    "Engine oil & filter change (Motul)"
  );
  assert.deepEqual(matched, ["s1"]);
});

test("passport token hashing and sanitization strip private documents and optional financials", () => {
  const h1 = hashPassportToken("secret-token-123");
  const h2 = hashPassportToken("secret-token-123");
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);

  const payload = buildSanitizedPassportPayload({
    label: "Buyer view",
    includeFinancials: false,
    vehicle: {
      name: "Daily Vios",
      type: "Car",
      make: "Toyota",
      model: "Vios",
      year: 2019,
      odometer_km: 18400,
      fuel_type: "Gasoline",
      color: "Silver",
    },
    records: [
      { kind: "maintenance", event_date: "2026-01-10", title: "Oil change", odometer_km: 18000, amount_minor: 280000 },
      { kind: "document", event_date: "2026-01-05", title: "Private OR/CR", odometer_km: null, amount_minor: null },
    ],
    ownershipEvents: [{ event_type: "acquired", event_date: "2020-03-01", odometer_km: 0 }],
  });

  assert.equal(payload.records.length, 1);
  assert.equal(payload.records[0].amount_minor, null);
  assert.equal(payload.ownershipEvents.length, 1);
});

test("computeFleetInsights detects spend spikes and answers grounded questions without PII", () => {
  const vehicles = [{ id: "v1", name: "Daily Vios", type: "Car", archived_at: null }];
  const records = [
    {
      id: "r1",
      vehicle_id: "v1",
      kind: "fuel" as const,
      event_date: "2025-11-10",
      title: "Shell",
      amount_minor: 100000,
      fuel_litres: 20,
      odometer_km: 10000,
    },
    {
      id: "r2",
      vehicle_id: "v1",
      kind: "fuel" as const,
      event_date: "2025-12-10",
      title: "Petron",
      amount_minor: 100000,
      fuel_litres: 20,
      odometer_km: 10240,
    },
    {
      id: "r3",
      vehicle_id: "v1",
      kind: "maintenance" as const,
      event_date: "2026-01-10",
      title: "Major PMS",
      amount_minor: 500000,
      fuel_litres: null,
      odometer_km: 10500,
    },
  ];

  const insights = computeFleetInsights(vehicles, records);
  assert.equal(insights.activeMonthsCount, 3);
  assert.equal(insights.insights[0].id, "spend-spike");
  assert.ok(insights.projectedAnnualSpendMinor && insights.projectedAnnualSpendMinor > 0);

  const ctx = buildSanitizedAiContext(vehicles, records);
  assert.equal(ctx.recordCount, 3);
  assert.match(answerVehicleQuestion("What is my fuel economy?", vehicles, records), /12\.0 km\/L/);
  assert.match(answerVehicleQuestion("How much did I spend?", vehicles, records), /7,000\.00/);
});

test("isDocumentCategory validates supported document categories and rejects unknown values", () => {
  assert.equal(isDocumentCategory("registration"), true);
  assert.equal(isDocumentCategory("insurance"), true);
  assert.equal(isDocumentCategory("warranty"), true);
  assert.equal(isDocumentCategory("receipt"), true);
  assert.equal(isDocumentCategory("other"), true);
  assert.equal(isDocumentCategory("tax"), false);
  assert.equal(isDocumentCategory(""), false);
});

test("computeVehicleTrustScore, isBuildHighlight, and buildDeterministicBuyerSummary compute buyer trust metrics", () => {
  assert.equal(isBuildHighlight("[MOD] Brembo brake upgrade"), true);
  assert.equal(isBuildHighlight("Engine oil change"), false);

  const records = [
    { kind: "maintenance" as const, event_date: "2026-01-10", title: "[MOD] Bilstein shocks", odometer_km: 18500, amount_minor: 1500000 },
    { kind: "maintenance" as const, event_date: "2026-01-05", title: "Oil change", odometer_km: 18000, amount_minor: 250000 },
    { kind: "fuel" as const, event_date: "2026-01-02", title: "Shell", odometer_km: 17800, amount_minor: 200000 },
  ];

  const trust = computeVehicleTrustScore(records, 1);
  assert.equal(trust.score, 90);
  assert.equal(trust.label, "Verified");
  assert.equal(trust.odometerCoveragePct, 100);
  assert.equal(trust.buildHighlights.length, 1);

  const summary = buildDeterministicBuyerSummary({
    label: null,
    includeFinancials: false,
    vehicle: {
      name: "Daily Vios",
      type: "Car",
      make: "Toyota",
      model: "Vios",
      year: 2019,
      odometer_km: 18500,
      fuel_type: "Gasoline",
      color: "Silver",
    },
    records,
    ownershipEvents: [],
  });
  assert.match(summary, /Daily Vios/);
  assert.match(summary, /18,500 km/);
  assert.match(summary, /2 logged maintenance services/);
});

test("isValidPixabayUrl allows only HTTPS Pixabay image hosts", () => {
  assert.equal(isValidPixabayUrl("https://cdn.pixabay.com/photo/2020/01/01/car.jpg"), true);
  assert.equal(isValidPixabayUrl("https://pixabay.com/get/123.jpg"), true);
  assert.equal(isValidPixabayUrl("http://cdn.pixabay.com/photo/car.jpg"), false);
  assert.equal(isValidPixabayUrl("https://evil.com/car.jpg"), false);
});

test("parseVehicleSearchQuery and isValidStockMediaUrl parse car/moto queries and allow Wikimedia + Pixabay", () => {
  const vios = parseVehicleSearchQuery("2019 Toyota Vios");
  assert.equal(vios.year, "2019");
  assert.equal(vios.make, "Toyota");
  assert.equal(vios.model, "Vios");
  assert.equal(vios.type, "Car");

  const click = parseVehicleSearchQuery("Honda Click 125i");
  assert.equal(click.make, "Honda");
  assert.equal(click.model, "Click 125i");
  assert.equal(click.type, "Motorcycle");

  const clickGray = parseVehicleSearchQuery("Honda Click Gray");
  assert.equal(clickGray.make, "Honda");
  assert.equal(clickGray.model, "Click");
  assert.equal(clickGray.type, "Motorcycle");
  assert.equal(clickGray.photoQuery, "Honda Click Gray");

  const sobida = parseVehicleSearchQuery("Sobida Trucks From PH");
  assert.equal(sobida.make, "Sobida");
  assert.equal(sobida.model, "Trucks");
  assert.equal(sobida.type, "Truck");
  assert.equal(sobida.photoQuery, "Sobida Trucks");

  assert.equal(isValidStockMediaUrl("https://upload.wikimedia.org/wikipedia/commons/vios.jpg"), true);
  assert.equal(isValidStockMediaUrl("https://cdn.pixabay.com/photo/2020/01/01/car.jpg"), true);
  assert.equal(isValidStockMediaUrl("https://images.example.com/toyota-vios.jpg"), true);
  assert.equal(isValidStockMediaUrl("http://images.example.com/car.jpg"), false);
  assert.equal(isValidStockMediaUrl("https://localhost/car.jpg"), false);
  assert.equal(isValidStockMediaUrl("https://127.0.0.1/car.jpg"), false);

  assert.equal(normalizeVehicleType("Scooter / Motorcycle"), "Motorcycle");
  assert.equal(normalizeVehicleType("Light Duty Truck"), "Truck");
  assert.equal(normalizeVehicleType("Compact SUV"), "SUV / Van");
  assert.equal(normalizeVehicleType("Sedan"), "Car");

  assert.equal(
    buildWikimediaIntitleQuery("Honda Click Gray"),
    "intitle:Honda intitle:Click filetype:bitmap"
  );
  assert.equal(
    buildWikimediaIntitleQuery("Sobida Trucks From PH"),
    "intitle:Sobida intitle:Trucks filetype:bitmap"
  );
});
