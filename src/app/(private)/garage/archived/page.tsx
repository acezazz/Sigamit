import Link from "next/link";
import { VehicleSilhouette } from "@/components/vehicle-silhouette";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatAmount, formatDate } from "@/features/records/types";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { vehicleSilhouetteKind } from "@/lib/validation";
import { ArchivedVehicleActions } from "../garage-client";

export const metadata = { title: "Archived vehicles" };
export const dynamic = "force-dynamic";

export default async function ArchivedVehiclesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; restored?: string; deleted?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/garage/archived");
  const [vehiclesRes, statsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,created_at,archived_at")
      .eq("owner_id", user.id)
      .order("archived_at", { ascending: false }),
    supabase.rpc("get_garage_vehicle_stats"),
  ]);

  if (vehiclesRes.error) throw new Error("Could not load archived vehicles.");

  const params = await searchParams;
  const allVehicles = vehiclesRes.data;
  const archivedVehicles = allVehicles.filter((item) => Boolean(item.archived_at));
  const activeCount = allVehicles.length - archivedVehicles.length;

  const recordCounts = new Map<string, number>();
  const spendTotals = new Map<string, number>();
  if (!statsRes.error && Array.isArray(statsRes.data)) {
    for (const row of statsRes.data as {
      vehicle_id: string;
      record_count: number;
      total_spend_minor: number;
    }[]) {
      recordCounts.set(row.vehicle_id, Number(row.record_count) || 0);
      spendTotals.set(row.vehicle_id, Number(row.total_spend_minor) || 0);
    }
  } else {
    const recordsRes = await supabase.from("records").select("vehicle_id,amount_minor").eq("owner_id", user.id);
    for (const row of recordsRes.data ?? []) {
      recordCounts.set(row.vehicle_id, (recordCounts.get(row.vehicle_id) ?? 0) + 1);
      if (row.amount_minor != null && row.amount_minor > 0) {
        spendTotals.set(row.vehicle_id, (spendTotals.get(row.vehicle_id) ?? 0) + row.amount_minor);
      }
    }
  }

  const archivedRecordsTotal = archivedVehicles.reduce((sum, v) => sum + (recordCounts.get(v.id) ?? 0), 0);
  const archivedSpendTotal = archivedVehicles.reduce((sum, v) => sum + (spendTotals.get(v.id) ?? 0), 0);

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">
            <Link href="/garage">My Garage</Link> / Archived
          </p>
          <h1>Archived vehicles</h1>
          <p className="page-subtitle">
            Retired vehicles preserve every maintenance record, cost, and private document in read-only storage.
          </p>
        </div>
      </div>

      {params.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>
              {params.error === "confirm"
                ? "Type DELETE exactly to confirm permanent deletion."
                : "Could not complete that action. Check the vehicle and try again."}
            </span>
          </div>
        </div>
      )}

      {params.restored && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Vehicle restored to My Garage.</span>
          </div>
          <Link className="btn btn-secondary btn-sm" href="/garage">
            Open My Garage
          </Link>
        </div>
      )}

      {params.deleted && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Vehicle, records, and attached files were permanently deleted.</span>
          </div>
        </div>
      )}

      <nav aria-label="Garage views" className="tab-bar">
        <Link href="/garage" className="tab-link">
          <span>Active vehicles</span>
          <span className="badge badge-neutral tabular">{activeCount}</span>
        </Link>
        <Link href="/garage/archived" className="tab-link" aria-current="page">
          <span>Archived</span>
          <span className="badge badge-neutral tabular">{archivedVehicles.length}</span>
        </Link>
      </nav>

      {archivedVehicles.length > 0 && (
        <section className="fleet-strip" aria-label="Archived vault summary">
          <div className="card fleet-stat">
            <span className="kpi-label">Archived vault</span>
            <span className="kpi-value tabular">
              {archivedVehicles.length} {archivedVehicles.length === 1 ? "vehicle" : "vehicles"}
            </span>
          </div>
          <div className="card fleet-stat">
            <span className="kpi-label">Preserved records</span>
            <span className="kpi-value tabular">
              {archivedRecordsTotal} {archivedRecordsTotal === 1 ? "entry" : "entries"}
            </span>
          </div>
          <div className="card fleet-stat">
            <span className="kpi-label">Historical spend</span>
            <span className="kpi-value tabular">{formatAmount(archivedSpendTotal)}</span>
          </div>
        </section>
      )}

      {archivedVehicles.length === 0 ? (
        <section className="card vehicle-bay-card">
          <div className="vehicle-bay vehicle-bay-archived" style={{ height: "10rem" }}>
            <div className="vehicle-bay-badges">
              <span className="badge badge-neutral">Read-only vault</span>
              <span className="badge badge-neutral">0 archived</span>
            </div>
            <VehicleSilhouette kind="car" variant="archived" />
          </div>
          <div className="empty-state">
            <h2>No archived vehicles</h2>
            <p>
              When you retire or sell a vehicle from My Garage, its timeline, service logs, and documents remain safely
              archived here.
            </p>
            <Link className="btn btn-secondary" href="/garage">
              Back to My Garage
            </Link>
          </div>
        </section>
      ) : (
        <ul className="vehicle-grid">
          {archivedVehicles.map((vehicle) => {
            const count = recordCounts.get(vehicle.id) ?? 0;
            const spendMinor = spendTotals.get(vehicle.id) ?? 0;
            const subtitle = [vehicle.year, vehicle.make, vehicle.model, vehicle.type].filter(Boolean).join(" · ");
            const archivedDay = vehicle.archived_at ? vehicle.archived_at.slice(0, 10) : "";
            const createdYear = vehicle.created_at ? vehicle.created_at.slice(0, 4) : "";
            const archivedYear = vehicle.archived_at ? vehicle.archived_at.slice(0, 4) : "";
            const spanLabel =
              createdYear && archivedYear
                ? createdYear === archivedYear
                  ? createdYear
                  : `${createdYear}–${archivedYear}`
                : "—";
            const silhouetteKind = vehicleSilhouetteKind(vehicle.type);

            return (
              <li key={vehicle.id} className="card vehicle-bay-card">
                <div className="vehicle-bay vehicle-bay-archived">
                  <div className="vehicle-bay-badges">
                    <span className="badge badge-neutral">Preserved history</span>
                    {archivedDay && <span className="badge badge-neutral tabular">Archived {formatDate(archivedDay)}</span>}
                  </div>
                  <VehicleSilhouette kind={silhouetteKind} variant="archived" />
                </div>

                <div className="vehicle-bay-body">
                  <div>
                    <h2 className="vehicle-card-title" style={{ marginTop: 0 }}>
                      <Link href={`/vehicles/${vehicle.id}`}>{vehicle.name}</Link>
                    </h2>
                    <p className="page-subtitle">{subtitle || "Archived vehicle"}</p>
                  </div>

                  <div className="vehicle-stats vehicle-stats-3">
                    <div>
                      <span className="vehicle-stat-label">Span</span>
                      <span className="vehicle-stat-value tabular">{spanLabel}</span>
                    </div>
                    <div>
                      <span className="vehicle-stat-label">Saved entries</span>
                      <span className="vehicle-stat-value tabular">{count}</span>
                    </div>
                    <div>
                      <span className="vehicle-stat-label">Recorded spend</span>
                      <span className="vehicle-stat-value tabular">{formatAmount(spendMinor)}</span>
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "0.6rem" }}>
                    <Link className="btn btn-secondary btn-sm" href={`/vehicles/${vehicle.id}`}>
                      Read vehicle history
                    </Link>
                    <ArchivedVehicleActions
                      key={`${vehicle.id}-${params.error ?? ""}-${params.restored ?? ""}`}
                      vehicleId={vehicle.id}
                      vehicleName={vehicle.name}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
