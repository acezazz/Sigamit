import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VehicleSilhouette } from "@/components/vehicle-silhouette";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace-icon";
import { formatAmount, formatDate, recordTitle } from "@/features/records/types";
import { computeVehicleTrustScore, type PassportRecord } from "@/lib/passport";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import {
  computeVehicleTelemetry,
  mapSqlTelemetrySummary,
  type SqlTelemetrySummary,
  type TelemetryRecordInput,
} from "@/lib/telemetry";
import { localDateIso, vehicleIconName, vehicleSilhouetteKind } from "@/lib/validation";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const EMPTY_FEATURES: readonly { icon: WorkspaceIconName; badge: string; title: string; detail: string }[] = [
  { icon: "maintenance", badge: "badge-maintenance", title: "Maintenance", detail: "Track oil changes, repairs, and shop costs." },
  { icon: "fuel", badge: "badge-fuel", title: "Fuel & mileage", detail: "Record fill-ups, litres, and odometer readings." },
  { icon: "expense", badge: "badge-expense", title: "Unified expenses", detail: "Maintenance and fuel costs sync here automatically." },
  { icon: "document", badge: "badge-document", title: "Private documents", detail: "Store OR/CR, insurance PDFs, or copy notes." },
];

const QUICK_KINDS = [
  { kind: "fuel", label: "Log fuel", sub: "Litres & pump total", icon: "fuel" as const, badge: "badge-fuel" },
  { kind: "maintenance", label: "Log service", sub: "Shop or DIY work", icon: "maintenance" as const, badge: "badge-maintenance" },
  { kind: "expense", label: "Log expense", sub: "Toll, parking, fees", icon: "expense" as const, badge: "badge-expense" },
  { kind: "document", label: "Add document", sub: "PDF, photo, or note", icon: "document" as const, badge: "badge-document" },
];

const KIND_BADGE: Record<string, { label: string; badgeClass: string }> = {
  maintenance: { label: "Maintenance", badgeClass: "badge badge-maintenance" },
  fuel: { label: "Fuel", badgeClass: "badge badge-fuel" },
  expense: { label: "Expense", badgeClass: "badge badge-expense" },
  document: { label: "Document", badgeClass: "badge badge-document" },
};

function EmptyGarageWelcome({ archivedCount, greeting }: { archivedCount: number; greeting: string }) {
  return (
    <>
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Overview</p>
          <h1>{greeting ? `Welcome, ${greeting}` : "Welcome to Sigamit"}</h1>
          <p className="page-subtitle">Keep every vehicle’s maintenance, fuel, costs, and paperwork in one place.</p>
        </div>
      </div>

      <section className="card empty-hero-card">
        <div className="empty-hero-media">
          <Image src="/media/garage.webp" width={703} height={286} priority alt="Private garage bay" />
          <div className="empty-hero-scrim">
            <span className="badge badge-emerald">
              <WorkspaceIcon name="garage" size={14} />
              <span>{archivedCount > 0 ? "No active vehicles" : "Step 1 of 2 · Add a vehicle"}</span>
            </span>
          </div>
        </div>
        <div className="empty-hero-body">
          <h2>{archivedCount > 0 ? "Your garage has no active vehicles" : "Start your vehicle log"}</h2>
          <p>
            {archivedCount > 0
              ? "Restore an archived vehicle to add new entries, or register another vehicle."
              : "Start with a recognizable vehicle name — add make, model, and mileage whenever you’re ready."}
          </p>
          <div className="page-actions">
            <Link className="btn btn-primary" href="/onboarding">
              <WorkspaceIcon name="plus" size={16} />
              <span>{archivedCount > 0 ? "Add a vehicle" : "Add your first vehicle"}</span>
            </Link>
            {archivedCount > 0 && (
              <Link className="btn btn-secondary" href="/garage/archived">
                View archived ({archivedCount})
              </Link>
            )}
          </div>
        </div>
      </section>

      {archivedCount === 0 && (
        <section className="card">
          <div className="section-header">
            <h2>Getting started</h2>
            <span className="badge badge-neutral tabular">0 / 2 complete</span>
          </div>
          <div className="progress-track" aria-label="Onboarding progress: 0 of 2 complete">
            <div className="progress-fill" style={{ width: "8%" }} />
          </div>
          <ol style={{ margin: "var(--space-4) 0 0", paddingInlineStart: "1.25rem", color: "var(--text-secondary)" }}>
            <li>Add your first vehicle with a name you recognize</li>
            <li>Save your first maintenance, fuel, expense, or document entry</li>
          </ol>
        </section>
      )}

      <section>
        <h2 style={{ fontSize: "var(--text-h2)", margin: "0 0 var(--space-3)" }}>What you can track</h2>
        <div className="vehicle-grid">
          {EMPTY_FEATURES.map((item) => (
            <div className="card" key={item.title} style={{ display: "grid", gap: "0.55rem" }}>
              <span className={`badge ${item.badge}`} style={{ width: "fit-content" }}>
                <WorkspaceIcon name={item.icon} size={15} />
                <span>{item.title}</span>
              </span>
              <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicle?: string; log?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/dashboard");
  const { vehicle: requested, log } = await searchParams;

  const preferredName =
    typeof user.user_metadata?.preferred_name === "string" ? user.user_metadata.preferred_name.trim() : "";
  const firstName = typeof user.user_metadata?.first_name === "string" ? user.user_metadata.first_name.trim() : "";
  const greetingName = preferredName || firstName;

  let vehiclesRes = await supabase
    .from("vehicles")
    .select("id,name,type,make,model,year,odometer_km,photo_key,stock_photo_url,archived_at")
    .eq("owner_id", user.id)
    .order("created_at")
    .order("id");

  if (vehiclesRes.error) {
    const fallback = await supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,odometer_km,archived_at")
      .eq("owner_id", user.id)
      .order("created_at")
      .order("id");
    vehiclesRes = {
      ...fallback,
      data: fallback.data ? fallback.data.map((v) => ({ ...v, photo_key: null, stock_photo_url: null })) : null,
    } as typeof vehiclesRes;
  }

  const { data, error } = vehiclesRes;

  if (error || !data) throw new Error("Could not load your garage.");

  const vehicles = data.filter((item) => !item.archived_at);
  const archivedCount = data.length - vehicles.length;
  const vehicle = vehicles.find((item) => item.id === requested) ?? vehicles[0];

  if (log === "1") {
    if (vehicle) {
      redirect(`/vehicles/${vehicle.id}?add=maintenance`);
    }
    redirect(archivedCount > 0 ? "/garage?new=1" : "/onboarding");
  }

  if (!vehicle) {
    return (
      <main id="content" tabIndex={-1} className="workspace-page">
        <EmptyGarageWelcome archivedCount={archivedCount} greeting={greetingName} />
      </main>
    );
  }

  const todayIso = localDateIso();
  const [recentRes, rpcRes] = await Promise.all([
    supabase
      .from("records")
      .select("id,title,event_date,kind,amount_minor,fuel_litres,odometer_km")
      .eq("owner_id", user.id)
      .eq("vehicle_id", vehicle.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(8),
    supabase.rpc("get_vehicle_telemetry_summary", {
      p_vehicle_id: vehicle.id,
      p_reference_date: todayIso,
    }),
  ]);

  const vehicleUrl = `/vehicles/${vehicle.id}`;
  const recentRecords = recentRes.data ?? [];

  let telemetry = null;
  let usedSqlTelemetry = false;
  let summaryQueryError = false;

  if (!rpcRes.error && rpcRes.data) {
    telemetry = mapSqlTelemetrySummary(rpcRes.data as SqlTelemetrySummary, todayIso);
    usedSqlTelemetry = true;
  } else {
    const fallbackRes = await supabase
      .from("records")
      .select("kind,event_date,title,amount_minor,fuel_litres,odometer_km")
      .eq("owner_id", user.id)
      .eq("vehicle_id", vehicle.id)
      .order("event_date", { ascending: false })
      .order("id", { ascending: false })
      .limit(250);
    summaryQueryError = Boolean(fallbackRes.error);
    telemetry = computeVehicleTelemetry((fallbackRes.data ?? []) as TelemetryRecordInput[], todayIso);
  }

  const hasRecords = telemetry.totalRecords > 0;
  const trust = computeVehicleTrustScore(
    recentRecords.map((r) => ({
      kind: r.kind as PassportRecord["kind"],
      event_date: r.event_date,
      title: r.title,
      odometer_km: r.odometer_km,
      amount_minor: r.amount_minor,
    }))
  );
  const subtitleParts = [vehicle.year, vehicle.make, vehicle.model, vehicle.type].filter(Boolean);
  const silhouetteKind = vehicleSilhouetteKind(vehicle.type);

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Overview</p>
          <h1>Overview</h1>
          <p className="page-subtitle">
            {greetingName ? `Welcome back, ${greetingName}.` : "Your active vehicle summary and telemetry."}
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-secondary" href="/garage?new=1">
            <WorkspaceIcon name="plus" size={16} />
            <span>Add vehicle</span>
          </Link>
          <Link className="btn btn-primary" href={`${vehicleUrl}?add=maintenance`}>
            <WorkspaceIcon name="plus" size={16} />
            <span>Log record</span>
          </Link>
        </div>
      </div>

      {vehicles.length > 1 && (
        <nav aria-label="Switch active vehicle" className="switcher-row">
          {vehicles.map((item) => (
            <Link
              key={item.id}
              href={`/dashboard?vehicle=${item.id}`}
              className="switcher-pill"
              aria-current={item.id === vehicle.id ? "true" : undefined}
            >
              <WorkspaceIcon name={vehicleIconName(item.type)} size={15} />
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>
      )}

      {!hasRecords && !summaryQueryError && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>
              <strong>Step 2 of 2:</strong> {vehicle.name} is ready. Log your first oil change, fill-up, expense, or
              document.
            </span>
          </div>
          <Link className="btn btn-primary btn-sm" href={`${vehicleUrl}?setup=1&add=maintenance`}>
            Add first record
          </Link>
        </div>
      )}

      <section className="card vehicle-showcase" aria-label="Selected vehicle showcase">
        <div className="vehicle-showcase-info">
          <div style={{ display: "grid", gap: "0.55rem" }}>
            <div className="vehicle-showcase-head">
              <span className="badge badge-emerald">Active bay</span>
              {vehicle.type && <span className="badge badge-neutral">{vehicle.type}</span>}
              {hasRecords && (
                <span className="badge badge-neutral tabular">
                  Trust {trust.score}/100 · {trust.label}
                </span>
              )}
            </div>
            <div className="vehicle-showcase-head">
              <h2>{vehicle.name}</h2>
            </div>
            <p className="page-subtitle">
              {subtitleParts.length > 0 ? subtitleParts.join(" · ") : "Add make, model, or year from Edit details."}
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
            <div className="odometer-cluster">
              {vehicle.odometer_km != null ? (
                <>
                  <span className="odometer-value tabular">{vehicle.odometer_km.toLocaleString("en-PH")}</span>
                  <span className="odometer-unit">km</span>
                </>
              ) : (
                <Link className="page-subtitle" href={`${vehicleUrl}?editVehicle=1`}>
                  + Add odometer reading
                </Link>
              )}
            </div>

            <div className="page-actions">
              <Link className="btn btn-secondary btn-sm" href={`${vehicleUrl}?editVehicle=1`}>
                <WorkspaceIcon name="edit" size={14} />
                <span>Edit details</span>
              </Link>
              <Link className="btn btn-primary btn-sm" href={vehicleUrl}>
                <span>Open timeline</span>
                <WorkspaceIcon name="chevronRight" size={15} />
              </Link>
            </div>
          </div>
        </div>

        <div
          className="vehicle-showcase-visual"
          style={vehicle.photo_key || vehicle.stock_photo_url ? { padding: 0 } : undefined}
        >
          {vehicle.photo_key || vehicle.stock_photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vehicle.photo_key ? `/vehicles/${vehicle.id}/photo` : (vehicle.stock_photo_url as string)}
              alt={vehicle.name}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <VehicleSilhouette kind={silhouetteKind} variant="hero" />
          )}
        </div>
      </section>

      <section className="telemetry-grid" aria-label="Vehicle spend and readiness visuals">
        <article className="card telemetry-card">
          <div>
            <div className="section-header" style={{ marginBottom: "0.25rem" }}>
              <p className="kpi-label">6-month spend trend</p>
              <span className="badge badge-neutral tabular">{formatAmount(telemetry.sixMonthSpendMinor)}</span>
            </div>
            <p className="kpi-value tabular">{formatAmount(telemetry.thirtyDaySpendMinor)}</p>
            <p className="kpi-sub">
              Last 30 days · {telemetry.thirtyDayCostCount} {telemetry.thirtyDayCostCount === 1 ? "cost entry" : "cost entries"}
            </p>
          </div>

          <div
            className="month-bars"
            role="img"
            aria-label={`Monthly spend over last 6 months: ${telemetry.monthlyBuckets
              .map((b) => `${b.label} ${formatAmount(b.amountMinor)}`)
              .join(", ")}`}
          >
            {telemetry.monthlyBuckets.map((bucket) => (
              <div key={bucket.monthKey} className="month-col" title={`${bucket.label}: ${formatAmount(bucket.amountMinor)}`}>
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
          <div>
            <div className="section-header" style={{ marginBottom: "0.25rem" }}>
              <p className="kpi-label">Category spend split</p>
              <span className="badge badge-neutral tabular">{telemetry.totalRecords} logs</span>
            </div>
            <p className="kpi-value tabular">{formatAmount(telemetry.totalSpendMinor)}</p>
            <p className="kpi-sub">
              {usedSqlTelemetry ? "Lifetime tracked across all entries" : "Total tracked across up to 250 recent entries"}
            </p>
          </div>

          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <div className="split-bar" aria-hidden="true">
              {telemetry.hasSpend &&
                telemetry.categoryShares
                  .filter((share) => share.sharePct > 0)
                  .map((share) => (
                    <div
                      key={share.kind}
                      className={`split-seg-${share.kind}`}
                      style={{ width: `${share.sharePct}%` }}
                    />
                  ))}
            </div>
            <div className="split-legend">
              {telemetry.categoryShares.map((share) => (
                <div key={share.kind} className="split-legend-row">
                  <span className="split-legend-left">
                    <span className={`split-dot split-seg-${share.kind}`} />
                    <span>{share.label}</span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 600 }}>
                    {formatAmount(share.amountMinor)} ({share.sharePct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="card telemetry-card">
          <div className="section-header" style={{ marginBottom: "0.25rem" }}>
            <p className="kpi-label">Service &amp; vault status</p>
            <Link className="btn btn-ghost btn-sm" href={`${vehicleUrl}?type=document`}>
              Docs
            </Link>
          </div>

          <div className="readiness-list">
            <div className="readiness-row">
              <div className="readiness-row-left">
                <span className="badge badge-maintenance">
                  <WorkspaceIcon name="maintenance" size={13} />
                </span>
                <span className="readiness-row-title">
                  {telemetry.lastMaintenance ? recordTitle(telemetry.lastMaintenance) : "No maintenance yet"}
                </span>
              </div>
              <span className="tabular" style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                {telemetry.lastMaintenance ? formatDate(telemetry.lastMaintenance.event_date) : "—"}
              </span>
            </div>

            <div className="readiness-row">
              <div className="readiness-row-left">
                <span className="badge badge-fuel">
                  <WorkspaceIcon name="fuel" size={13} />
                </span>
                <span className="readiness-row-title">
                  {telemetry.lastFuel
                    ? telemetry.lastFuel.fuel_litres != null
                      ? `${telemetry.lastFuel.fuel_litres} L fill-up`
                      : recordTitle(telemetry.lastFuel)
                    : "No fuel logged yet"}
                </span>
              </div>
              <span className="tabular" style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                {telemetry.lastFuel ? formatDate(telemetry.lastFuel.event_date) : "—"}
              </span>
            </div>

            <div className="readiness-row">
              <div className="readiness-row-left">
                <span className="badge badge-document">
                  <WorkspaceIcon name="document" size={13} />
                </span>
                <span className="readiness-row-title">Document vault</span>
              </div>
              <span className="tabular" style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                {telemetry.documentCount} {telemetry.documentCount === 1 ? "file/note" : "files/notes"}
              </span>
            </div>
          </div>
        </article>
      </section>

      <div className="dashboard-split">
        <section className="card timeline-card" aria-labelledby="recent-heading">
          <div className="section-header" style={{ padding: "var(--space-5) var(--space-5) 0", marginBottom: "var(--space-3)" }}>
            <h2 id="recent-heading">Recently logged</h2>
            <Link className="btn btn-ghost btn-sm" href={vehicleUrl}>
              View all
            </Link>
          </div>

          {recentRes.error ? (
            <div className="empty-state">
              <p role="alert">Could not load recent activity.</p>
              <Link className="btn btn-secondary btn-sm" href={`/dashboard?vehicle=${vehicle.id}`}>
                Try again
              </Link>
            </div>
          ) : recentRecords.length > 0 ? (
            <ol className="timeline-list">
              {recentRecords.map((record) => {
                const badge = KIND_BADGE[record.kind] ?? { label: "Record", badgeClass: "badge badge-neutral" };
                const iconName =
                  record.kind === "maintenance" ||
                  record.kind === "fuel" ||
                  record.kind === "expense" ||
                  record.kind === "document"
                    ? record.kind
                    : "document";
                return (
                  <li key={record.id} className="timeline-row">
                    <div className="timeline-icon" style={{ background: "var(--bg-raised)", color: "var(--accent-text)" }}>
                      <WorkspaceIcon name={iconName} size={17} />
                    </div>
                    <div className="timeline-main">
                      <div className="timeline-title-line">
                        <Link href={`${vehicleUrl}#record-${record.id}`} className="timeline-title" style={{ textDecoration: "none" }}>
                          {recordTitle({ kind: record.kind, title: record.title })}
                        </Link>
                        <span className={badge.badgeClass}>{badge.label}</span>
                      </div>
                      <div className="timeline-meta tabular">
                        <time dateTime={record.event_date}>{formatDate(record.event_date)}</time>
                        {record.odometer_km != null && <span>{record.odometer_km.toLocaleString("en-PH")} km</span>}
                        {record.fuel_litres != null && <span>{record.fuel_litres} L</span>}
                      </div>
                    </div>
                    <div className="timeline-side">
                      {record.amount_minor != null && (
                        <span className="timeline-amount tabular">{formatAmount(record.amount_minor)}</span>
                      )}
                      <Link className="btn btn-ghost btn-sm" href={`${vehicleUrl}#record-${record.id}`}>
                        Open
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="empty-state">
              <p>No records logged for {vehicle.name} yet.</p>
              <Link className="btn btn-primary btn-sm" href={`${vehicleUrl}?add=maintenance`}>
                Add your first record
              </Link>
            </div>
          )}
        </section>

        <section id="quick-log" className="card dashboard-quick" aria-labelledby="quick-log-heading">
          <div className="section-header">
            <h2 id="quick-log-heading">Quick log</h2>
            <span className="field-optional">{vehicle.name}</span>
          </div>
          <div className="quick-grid">
            {QUICK_KINDS.map((item) => (
              <Link
                key={item.kind}
                href={`${vehicleUrl}?add=${item.kind}`}
                className="quick-tile"
                aria-label={`${item.label} for ${vehicle.name}`}
              >
                <span className={`badge ${item.badge}`}>
                  <WorkspaceIcon name={item.icon} size={16} />
                </span>
                <span>{item.label}</span>
                <span style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)", fontWeight: 500 }}>
                  {item.sub}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
