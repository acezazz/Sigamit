import Link from "next/link";
import { SubmitButton } from "@/components/form-controls";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { formatDate } from "@/features/records/types";
import { deleteScheduleAction } from "@/features/schedules/actions";
import { buildFleetReminders, type DocumentExpiryInput, type ScheduleInput } from "@/lib/reminders";
import { requireVerifiedUser } from "@/lib/supabase/require-verified-user";
import { localDateIso } from "@/lib/validation";
import { ScheduleForm } from "./schedule-form";

export const metadata = { title: "Reminders" };
export const dynamic = "force-dynamic";

const URGENCY_BADGE: Record<string, { label: string; className: string }> = {
  overdue: { label: "Overdue", className: "badge badge-danger" },
  due_soon: { label: "Due soon", className: "badge badge-warning" },
  upcoming: { label: "Upcoming", className: "badge badge-neutral" },
};

export default async function RemindersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  const { supabase, user } = await requireVerifiedUser("/reminders");
  const params = await searchParams;

  const [vehiclesRes, schedulesRes, docsRes] = await Promise.all([
    supabase
      .from("vehicles")
      .select("id,name,odometer_km,archived_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("maintenance_schedules")
      .select("id,vehicle_id,title,interval_km,interval_months,last_completed_date,last_completed_km,is_active")
      .eq("owner_id", user.id),
    supabase
      .from("document_metadata")
      .select("record_id,doc_category,expires_at,records!inner(vehicle_id,title)")
      .eq("owner_id", user.id)
      .not("expires_at", "is", null),
  ]);

  if (vehiclesRes.error) throw new Error("Could not load vehicles.");

  const allVehicles = vehiclesRes.data ?? [];
  const activeVehicles = allVehicles.filter((v) => !v.archived_at);
  const schedules = (schedulesRes.error ? [] : schedulesRes.data ?? []) as ScheduleInput[];

  const docInputs: DocumentExpiryInput[] = [];
  if (!docsRes.error && docsRes.data) {
    for (const row of docsRes.data) {
      const rec = row.records as unknown as { vehicle_id?: string; title?: string } | null;
      if (rec?.vehicle_id && rec?.title) {
        docInputs.push({
          record_id: row.record_id,
          vehicle_id: rec.vehicle_id,
          title: rec.title,
          doc_category: row.doc_category,
          expires_at: row.expires_at,
        });
      }
    }
  }

  const reminders = buildFleetReminders({
    vehicles: allVehicles,
    schedules,
    documents: docInputs,
    referenceDateIso: localDateIso(),
  });

  const overdueCount = reminders.filter((r) => r.urgency === "overdue").length;
  const dueSoonCount = reminders.filter((r) => r.urgency === "due_soon").length;

  return (
    <main id="content" tabIndex={-1} className="workspace-page">
      <div className="page-header">
        <div className="page-header-title">
          <p className="crumb">Workspace / Reminders</p>
          <h1>Reminders &amp; Schedules</h1>
          <p className="page-subtitle">
            Deterministic maintenance intervals and document expiration countdowns across active vehicles.
          </p>
        </div>
      </div>

      {params.saved && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Maintenance schedule saved.</span>
          </div>
        </div>
      )}

      {params.deleted && (
        <div className="banner banner-status" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="check" size={16} />
            <span>Maintenance schedule removed.</span>
          </div>
        </div>
      )}

      {(schedulesRes.error || docsRes.error) && (
        <div className="banner banner-warning" role="status">
          <div className="banner-inner">
            <WorkspaceIcon name="alert" size={16} />
            <span>
              Schedule and expiration tables require applying migration <code>202612050005_phases3_to_5.sql</code> to
              Supabase.
            </span>
          </div>
        </div>
      )}

      {activeVehicles.length === 0 ? (
        <section className="card empty-state">
          <h2>No active vehicles</h2>
          <p>Add or restore a vehicle in My Garage to configure maintenance schedules and reminders.</p>
          <Link className="btn btn-primary" href="/garage">
            Open My Garage
          </Link>
        </section>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Reminder summary">
            <article className="card fleet-stat">
              <span className="kpi-label">Overdue</span>
              <span className="kpi-value tabular">{overdueCount}</span>
            </article>
            <article className="card fleet-stat">
              <span className="kpi-label">Due soon</span>
              <span className="kpi-value tabular">{dueSoonCount}</span>
            </article>
            <article className="card fleet-stat">
              <span className="kpi-label">Active schedules</span>
              <span className="kpi-value tabular">{schedules.filter((s) => s.is_active).length}</span>
            </article>
          </section>

          <section className="card timeline-card" aria-labelledby="reminders-list-heading">
            <div className="section-header" style={{ padding: "var(--space-5) var(--space-5) 0", marginBottom: "var(--space-3)" }}>
              <h2 id="reminders-list-heading">Action items</h2>
              <span className="badge badge-neutral tabular">{reminders.length}</span>
            </div>

            {reminders.length === 0 ? (
              <div className="empty-state">
                <p>No active reminders yet. Add a maintenance schedule below or set an expiration date on a document.</p>
              </div>
            ) : (
              <ol className="timeline-list">
                {reminders.map((item) => {
                  const badge = URGENCY_BADGE[item.urgency] ?? URGENCY_BADGE.upcoming;
                  return (
                    <li key={`${item.sourceType}-${item.id}`} className="timeline-row">
                      <div className="timeline-icon" style={{ background: "var(--bg-raised)", color: "var(--accent-text)" }}>
                        <WorkspaceIcon name={item.sourceType === "document" ? "document" : "maintenance"} size={17} />
                      </div>
                      <div className="timeline-main">
                        <div className="timeline-title-line">
                          <span className="timeline-title">{item.title}</span>
                          <span className={badge.className}>{badge.label}</span>
                          <span className="badge badge-neutral">{item.vehicleName}</span>
                        </div>
                        <div className="timeline-meta tabular">
                          <span>{item.reason}</span>
                          {item.dueDate && <span>Due {formatDate(item.dueDate)}</span>}
                          {item.dueKm !== null && <span>Target {item.dueKm.toLocaleString("en-PH")} km</span>}
                        </div>
                      </div>
                      <div className="timeline-side">
                        <div className="timeline-actions">
                          <Link
                            className="btn btn-primary btn-sm"
                            href={`/vehicles/${item.vehicleId}?add=${item.sourceType === "document" ? "document" : "maintenance"}`}
                          >
                            Log &amp; complete
                          </Link>
                          {item.sourceType === "schedule" && (
                            <form action={deleteScheduleAction}>
                              <input type="hidden" name="scheduleId" value={item.id} />
                              <SubmitButton busy="Removing…" variant="ghost" size="sm">
                                Remove
                              </SubmitButton>
                            </form>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="card stack-form" aria-labelledby="add-schedule-heading">
            <h2 id="add-schedule-heading">New maintenance schedule</h2>
            <ScheduleForm vehicles={activeVehicles.map((v) => ({ id: v.id, name: v.name }))} />
          </section>
        </>
      )}
    </main>
  );
}
