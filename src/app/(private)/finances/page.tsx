import Link from "next/link";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatAmount, formatDate, recordTitle } from "@/features/records/types";
import {
  computeFleetFinancialSummary,
  normalizeFinanceRange,
  type FinanceRecordInput,
  type FinanceRange,
  type FinanceVehicleInput,
} from "@/lib/finances";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { isUuid, localDateIso } from "@/lib/validation";

export const metadata = { title: "Finances" };
export const dynamic = "force-dynamic";

const RANGE_OPTIONS: readonly { key: FinanceRange; label: string }[] = [
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "12m", label: "1Y" },
  { key: "all", label: "All time" },
];

export default async function FinancesPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; range?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/finances");
  const query = await searchParams;
  const range = normalizeFinanceRange(query.range);
  const requestedVehicle = query.vehicle && isUuid(query.vehicle) ? query.vehicle : null;

  const [vehiclesRes, recordsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id,name,type,archived_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("records")
      .select("id,vehicle_id,kind,event_date,title,amount_minor,fuel_litres,odometer_km")
      .eq("owner_id", user.id)
      .order("event_date", { ascending: false })
      .order("id", { ascending: false }),
  ]);

  if (vehiclesRes.error || recordsRes.error) {
    throw new Error("Could not load financial records.");
  }

  const allVehicles = (vehiclesRes.data ?? []) as FinanceVehicleInput[];
  const selectedVehicle = requestedVehicle
    ? allVehicles.find((v) => v.id === requestedVehicle) ?? null
    : null;
  const scopedVehicles = selectedVehicle ? [selectedVehicle] : allVehicles;
  const scopedRecords = ((recordsRes.data ?? []) as FinanceRecordInput[]).filter((r) =>
    selectedVehicle ? r.vehicle_id === selectedVehicle.id : true
  );

  const todayIso = localDateIso();
  const summary = computeFleetFinancialSummary(scopedVehicles, scopedRecords, range, todayIso);
  const vehicleNameById = new Map(allVehicles.map((v) => [v.id, v.name]));

  const exportParams = new URLSearchParams({ range });
  if (selectedVehicle) exportParams.set("vehicle", selectedVehicle.id);

  const buildHref = (nextVehicle: string | null, nextRange: FinanceRange) => {
    const p = new URLSearchParams({ range: nextRange });
    if (nextVehicle) p.set("vehicle", nextVehicle);
    return `/finances?${p.toString()}`;
  };

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Finances</p>
          <h1>Finances</h1>
          <p className="page-subtitle">
            Ownership spend, fuel economy, cost per kilometre, and CSV exports across your garage.
          </p>
        </div>
        {allVehicles.length > 0 && (
          <div className="page-actions">
            <a className="btn btn-secondary" href={`/finances/export?${exportParams.toString()}`}>
              <WorkspaceIcon name="download" size={16} />
              <span>Export CSV</span>
            </a>
          </div>
        )}
      </div>

      {allVehicles.length === 0 ? (
        <section className="card empty-state">
          <div className="vehicle-icon-box">
            <WorkspaceIcon name="expense" size={22} />
          </div>
          <h2>No vehicles to analyze yet</h2>
          <p>Add your first vehicle and log fuel, maintenance, or expenses to see cost trends and fuel economy.</p>
          <Link className="btn btn-primary" href="/onboarding">
            <WorkspaceIcon name="plus" size={16} />
            <span>Add your first vehicle</span>
          </Link>
        </section>
      ) : (
        <>
          <div className="filter-bar">
            <nav aria-label="Filter by vehicle" className="filter-pills">
              <Link
                href={buildHref(null, range)}
                className="filter-pill"
                aria-current={!selectedVehicle ? "page" : undefined}
              >
                All vehicles
              </Link>
              {allVehicles.map((v) => (
                <Link
                  key={v.id}
                  href={buildHref(v.id, range)}
                  className="filter-pill"
                  aria-current={selectedVehicle?.id === v.id ? "page" : undefined}
                >
                  {v.name}
                  {v.archived_at ? " (Archived)" : ""}
                </Link>
              ))}
            </nav>

            <nav aria-label="Filter by date range" className="filter-pills">
              {RANGE_OPTIONS.map((opt) => (
                <Link
                  key={opt.key}
                  href={buildHref(selectedVehicle?.id ?? null, opt.key)}
                  className="filter-pill"
                  aria-current={range === opt.key ? "page" : undefined}
                >
                  {opt.label}
                </Link>
              ))}
            </nav>
          </div>

          <section className="kpi-grid" aria-label="Financial summary metrics">
            <article className="card fleet-stat">
              <span className="kpi-label">Total spend</span>
              <span className="kpi-value tabular">{formatAmount(summary.totalSpendMinor)}</span>
              <span className="kpi-sub tabular">
                {summary.costEntryCount} {summary.costEntryCount === 1 ? "cost entry" : "cost entries"}
              </span>
            </article>

            <article className="card fleet-stat">
              <span className="kpi-label">Fuel economy</span>
              <span className="kpi-value tabular">
                {summary.fuelEconomy.avgKmPerLitre !== null
                  ? `${summary.fuelEconomy.avgKmPerLitre.toFixed(1)} km/L`
                  : "—"}
              </span>
              <span className="kpi-sub tabular">
                {summary.fuelEconomy.avgLitresPer100Km !== null
                  ? `${summary.fuelEconomy.avgLitresPer100Km.toFixed(1)} L/100km`
                  : "Log 2+ odometer fill-ups"}
              </span>
            </article>

            <article className="card fleet-stat">
              <span className="kpi-label">Cost per km</span>
              <span className="kpi-value tabular">
                {summary.costPerKmMinor !== null ? `${formatAmount(summary.costPerKmMinor)}/km` : "—"}
              </span>
              <span className="kpi-sub tabular">
                {summary.trackedDistanceKm > 0
                  ? `Across ${summary.trackedDistanceKm.toLocaleString("en-PH")} km`
                  : "Add odometer readings"}
              </span>
            </article>
          </section>

          <section className="telemetry-grid" aria-label="Spending breakdown and monthly trend">
            <article className="card telemetry-card telemetry-card-wide">
              <div className="section-header" style={{ marginBottom: "0.25rem" }}>
                <p className="kpi-label">Monthly spend trend</p>
                <span className="badge badge-neutral tabular">{range.toUpperCase()}</span>
              </div>
              <div
                className="month-bars"
                data-count={summary.monthlyBuckets.length}
                role="img"
                aria-label={`Monthly spend: ${summary.monthlyBuckets
                  .map((b) => `${b.label} ${formatAmount(b.amountMinor)}`)
                  .join(", ")}`}
              >
                {summary.monthlyBuckets.map((bucket) => (
                  <div
                    key={bucket.monthKey}
                    className="month-col"
                    title={`${bucket.label}: ${formatAmount(bucket.amountMinor)}`}
                  >
                    <div className="month-track">
                      {bucket.heightPct > 0 && (
                        <div
                          className="month-fill"
                          data-peak={bucket.isPeak}
                          style={{ height: `${bucket.heightPct}%` }}
                        />
                      )}
                    </div>
                    <span className="month-label" data-current={bucket.isCurrent}>
                      {bucket.label}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className="card telemetry-card">
              <div className="section-header" style={{ marginBottom: "0.25rem" }}>
                <p className="kpi-label">Category breakdown</p>
                <span className="badge badge-neutral tabular">{formatAmount(summary.totalSpendMinor)}</span>
              </div>
              <div style={{ display: "grid", gap: "var(--space-3)" }}>
                <div className="split-bar" aria-hidden="true">
                  {summary.totalSpendMinor > 0 &&
                    summary.categoryShares
                      .filter((s) => s.sharePct > 0)
                      .map((s) => (
                        <div key={s.kind} className={`split-seg-${s.kind}`} style={{ width: `${s.sharePct}%` }} />
                      ))}
                </div>
                <div className="split-legend">
                  {summary.categoryShares.map((s) => (
                    <div key={s.kind} className="split-legend-row">
                      <span className="split-legend-left">
                        <span className={`split-dot split-seg-${s.kind}`} />
                        <span>{s.label}</span>
                      </span>
                      <span className="tabular" style={{ fontWeight: 600 }}>
                        {formatAmount(s.amountMinor)} ({s.sharePct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </section>

          {!selectedVehicle && summary.vehicleRows.length > 1 && (
            <section className="card timeline-card" aria-labelledby="comparison-heading">
              <div className="section-header" style={{ padding: "var(--space-5) var(--space-5) 0", marginBottom: "var(--space-3)" }}>
                <h2 id="comparison-heading">Vehicle comparison</h2>
              </div>
              <ol className="timeline-list">
                {summary.vehicleRows.map((row) => (
                  <li key={row.vehicleId} className="timeline-row">
                    <div className="timeline-main">
                      <div className="timeline-title-line">
                        <Link href={`/vehicles/${row.vehicleId}`} className="timeline-title" style={{ textDecoration: "none" }}>
                          {row.name}
                        </Link>
                        {row.archived && <span className="badge badge-neutral">Archived</span>}
                      </div>
                      <div className="timeline-meta tabular">
                        <span>Maint: {formatAmount(row.maintenanceMinor)}</span>
                        <span>Fuel: {formatAmount(row.fuelMinor)}</span>
                        <span>Other: {formatAmount(row.expenseMinor)}</span>
                        {row.avgKmPerLitre !== null && <span>{row.avgKmPerLitre.toFixed(1)} km/L</span>}
                      </div>
                    </div>
                    <div className="timeline-side">
                      <span className="timeline-amount tabular">{formatAmount(row.totalSpendMinor)}</span>
                      {row.costPerKmMinor !== null && (
                        <span className="kpi-sub tabular">{formatAmount(row.costPerKmMinor)}/km</span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="card timeline-card" aria-labelledby="fuel-segments-heading">
            <div className="section-header" style={{ padding: "var(--space-5) var(--space-5) 0", marginBottom: "var(--space-3)" }}>
              <h2 id="fuel-segments-heading">Recent fuel efficiency segments</h2>
              <span className="badge badge-neutral tabular">{summary.fuelEconomy.segments.length}</span>
            </div>

            {summary.fuelEconomy.segments.length === 0 ? (
              <div className="empty-state">
                <p>Log at least two fuel fill-ups with odometer readings and litres to calculate km/L.</p>
              </div>
            ) : (
              <ol className="timeline-list">
                {summary.fuelEconomy.segments.slice(0, 12).map((seg) => (
                  <li key={seg.recordId} className="timeline-row">
                    <div className="timeline-icon" style={{ background: "var(--bg-raised)", color: "var(--badge-fuel)" }}>
                      <WorkspaceIcon name="fuel" size={17} />
                    </div>
                    <div className="timeline-main">
                      <div className="timeline-title-line">
                        <Link
                          href={`/vehicles/${seg.vehicleId}#record-${seg.recordId}`}
                          className="timeline-title"
                          style={{ textDecoration: "none" }}
                        >
                          {recordTitle({ kind: "fuel", title: seg.title })}
                        </Link>
                        {!selectedVehicle && (
                          <span className="badge badge-neutral">{vehicleNameById.get(seg.vehicleId) ?? "Vehicle"}</span>
                        )}
                      </div>
                      <div className="timeline-meta tabular">
                        <time dateTime={seg.eventDate}>{formatDate(seg.eventDate)}</time>
                        <span>+{seg.distanceKm.toLocaleString("en-PH")} km</span>
                        <span>{seg.fuelLitres} L</span>
                      </div>
                    </div>
                    <div className="timeline-side">
                      <span className="timeline-amount tabular">{seg.kmPerLitre.toFixed(1)} km/L</span>
                      {seg.costPerKmMinor !== null && (
                        <span className="kpi-sub tabular">{formatAmount(seg.costPerKmMinor)}/km</span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </main>
  );
}
