import { randomUUID } from "node:crypto";
import Image from "next/image";
import Link from "next/link";
import { VehicleSilhouette } from "@/components/vehicle-silhouette";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatDate } from "@/features/records/types";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { vehicleSilhouetteKind } from "@/lib/validation";
import { AddVehicleButton, ArchiveVehicleTrigger, EmptyGarageAddButton } from "./garage-client";

export const metadata = { title: "My Garage" };
export const dynamic = "force-dynamic";

export default async function GaragePage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string; created?: string; error?: string; new?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/garage");
  const params = await searchParams;

  const [vehiclesWithPhotoRes, statsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,odometer_km,photo_key,stock_photo_url,archived_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
    supabase.rpc("get_garage_vehicle_stats"),
  ]);

  let vehiclesRes = vehiclesWithPhotoRes;
  if (vehiclesWithPhotoRes.error) {
    const fallback = await supabase
      .from("vehicles")
      .select("id,name,type,make,model,year,odometer_km,archived_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    vehiclesRes = {
      ...fallback,
      data: fallback.data ? fallback.data.map((v) => ({ ...v, photo_key: null, stock_photo_url: null })) : null,
    } as typeof vehiclesWithPhotoRes;
  }

  if (vehiclesRes.error || !vehiclesRes.data) throw new Error("Could not load your garage.");

  const recordCounts = new Map<string, number>();
  const latestDates = new Map<string, string>();
  if (!statsRes.error && Array.isArray(statsRes.data)) {
    for (const row of statsRes.data as {
      vehicle_id: string;
      record_count: number;
      latest_event_date: string | null;
    }[]) {
      recordCounts.set(row.vehicle_id, Number(row.record_count) || 0);
      if (row.latest_event_date) {
        latestDates.set(row.vehicle_id, row.latest_event_date);
      }
    }
  } else {
    const recordsRes = await supabase.from("records").select("vehicle_id,event_date").eq("owner_id", user.id);
    for (const row of recordsRes.data ?? []) {
      recordCounts.set(row.vehicle_id, (recordCounts.get(row.vehicle_id) ?? 0) + 1);
      const prev = latestDates.get(row.vehicle_id);
      if (!prev || row.event_date > prev) {
        latestDates.set(row.vehicle_id, row.event_date);
      }
    }
  }

  const allVehicles = vehiclesRes.data;
  const activeVehicles = allVehicles.filter((vehicle) => !vehicle.archived_at);
  const archivedCount = allVehicles.length - activeVehicles.length;
  const createId = randomUUID();

  const totalOdometer = activeVehicles.reduce((sum, item) => sum + (item.odometer_km ?? 0), 0);
  const activeRecordsTotal = activeVehicles.reduce((sum, item) => sum + (recordCounts.get(item.id) ?? 0), 0);

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / My Garage</p>
          <h1>My Garage</h1>
          <p className="page-subtitle">Manage your active vehicle bays and jump into any timeline.</p>
        </div>
        <AddVehicleButton
          key={createId}
          createId={createId}
          initialOpen={params.new === "1"}
          label={activeVehicles.length > 0 ? "Add vehicle" : "Add first vehicle"}
        />
      </div>

      {params.created && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Vehicle added to your garage.</span>
          </div>
        </div>
      )}

      {params.archived && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="archive" size={16} />
            <span>Vehicle moved to Archived. Its history remains readable.</span>
          </div>
          <Link className="btn btn-secondary btn-sm" href="/garage/archived">
            View archived
          </Link>
        </div>
      )}

      {params.error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>
              {params.error === "archive"
                ? "Could not archive that vehicle. Refresh and try again."
                : "That vehicle is unavailable or archived."}
            </span>
          </div>
        </div>
      )}

      <nav aria-label="Garage views" className="tab-bar">
        <Link href="/garage" className="tab-link" aria-current="page">
          <span>Active vehicles</span>
          <span className="badge badge-neutral tabular">{activeVehicles.length}</span>
        </Link>
        <Link href="/garage/archived" className="tab-link">
          <span>Archived</span>
          <span className="badge badge-neutral tabular">{archivedCount}</span>
        </Link>
      </nav>

      {activeVehicles.length > 0 && (
        <section className="fleet-strip" aria-label="Active fleet summary">
          <div className="card fleet-stat">
            <span className="kpi-label">Active fleet</span>
            <span className="kpi-value tabular">
              {activeVehicles.length} {activeVehicles.length === 1 ? "vehicle" : "vehicles"}
            </span>
          </div>
          <div className="card fleet-stat">
            <span className="kpi-label">Combined odometer</span>
            <span className="kpi-value tabular">
              {totalOdometer > 0 ? `${totalOdometer.toLocaleString("en-PH")} km` : "—"}
            </span>
          </div>
          <div className="card fleet-stat">
            <span className="kpi-label">Logged history</span>
            <span className="kpi-value tabular">
              {activeRecordsTotal} {activeRecordsTotal === 1 ? "entry" : "entries"}
            </span>
          </div>
        </section>
      )}

      {activeVehicles.length === 0 ? (
        <section className="card empty-hero-card">
          <div className="empty-hero-media">
            <Image src="/media/garage.webp" width={703} height={286} alt="Private garage bay" />
            <div className="empty-hero-scrim">
              <span className="badge badge-emerald">
                <WorkspaceIcon name="garage" size={14} />
                <span>{archivedCount > 0 ? "Empty active bay" : "Garage ready"}</span>
              </span>
            </div>
          </div>
          <div className="empty-hero-body">
            <h2>{archivedCount > 0 ? "No active vehicles" : "Your garage starts here"}</h2>
            <p>
              {archivedCount > 0
                ? "Your archived vehicles still have their full timeline history and files."
                : "Add your car or motorcycle to keep its service records, fuel stops, and documents organized."}
            </p>
            <div className="page-actions">
              <EmptyGarageAddButton label="Add a vehicle" />
              {archivedCount > 0 && (
                <Link className="btn btn-secondary" href="/garage/archived">
                  View archived ({archivedCount})
                </Link>
              )}
            </div>
          </div>
        </section>
      ) : (
        <ul className="vehicle-grid">
          {activeVehicles.map((vehicle) => {
            const count = recordCounts.get(vehicle.id) ?? 0;
            const latestEvent = latestDates.get(vehicle.id);
            const subtitle = [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" · ");
            const silhouetteKind = vehicleSilhouetteKind(vehicle.type);
            return (
              <li key={vehicle.id} className="card vehicle-bay-card">
                <div
                  className="vehicle-bay"
                  style={vehicle.photo_key || vehicle.stock_photo_url ? { padding: 0 } : undefined}
                >
                  <div className="vehicle-bay-badges">
                    <span className="badge badge-neutral">{vehicle.type || silhouetteKind.toUpperCase()}</span>
                    <span className="badge badge-emerald">Active</span>
                  </div>
                  {vehicle.photo_key || vehicle.stock_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vehicle.photo_key ? `/vehicles/${vehicle.id}/photo` : (vehicle.stock_photo_url as string)}
                      alt={vehicle.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  ) : (
                    <VehicleSilhouette kind={silhouetteKind} variant="active" />
                  )}
                </div>

                <div className="vehicle-bay-body">
                  <div>
                    <h2 className="vehicle-card-title" style={{ marginTop: 0 }}>
                      <Link href={`/vehicles/${vehicle.id}`}>{vehicle.name}</Link>
                    </h2>
                    <p className="page-subtitle">{subtitle || "Personal vehicle"}</p>
                  </div>

                  <div className="vehicle-stats vehicle-stats-3">
                    <div>
                      <span className="vehicle-stat-label">Odometer</span>
                      <span className="vehicle-stat-value tabular">
                        {vehicle.odometer_km != null ? `${vehicle.odometer_km.toLocaleString("en-PH")} km` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="vehicle-stat-label">Records</span>
                      <span className="vehicle-stat-value tabular">{count}</span>
                    </div>
                    <div>
                      <span className="vehicle-stat-label">Last log</span>
                      <span className="vehicle-stat-value tabular">
                        {latestEvent ? formatDate(latestEvent) : "None"}
                      </span>
                    </div>
                  </div>

                  <div className="vehicle-card-actions">
                    <Link className="btn btn-secondary btn-sm" href={`/vehicles/${vehicle.id}`}>
                      Open timeline
                    </Link>
                    <Link className="btn btn-ghost btn-sm" href={`/vehicles/${vehicle.id}?add=maintenance`}>
                      <WorkspaceIcon name="plus" size={14} />
                      <span>Log</span>
                    </Link>
                    <Link className="btn btn-ghost btn-sm" href={`/vehicles/${vehicle.id}?editVehicle=1`}>
                      Edit
                    </Link>
                    <ArchiveVehicleTrigger vehicleId={vehicle.id} vehicleName={vehicle.name} />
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
